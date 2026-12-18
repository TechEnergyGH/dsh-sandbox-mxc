import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { Context } from '@deepseek-ai/cordis';
import { HarnessError as HostHarnessError } from '@deepseek-ai/dsh-llm';
import { HarnessError as RunnerHarnessError } from '@deepseek-ai/dsh-error';
import { SandboxProvider, classifyRunnerFailure, matchesSignature } from '@deepseek-ai/dsh-sandbox';
import { composeEntries, loadOverlayPatches, evaluatePluginCompatibility } from '@deepseek-ai/dsh-app-boot';
import { SUBPROCESS_CONTROL_FD, SUBPROCESS_CONTROL_ENV, openInheritedControlChannel } from '@deepseek-ai/dsh-subprocess/control';
import * as win32 from '@deepseek-ai/dsh-win32-process';
import Provider, { MxcUnsupportedPolicyError } from '../lib/index.js';
import { confinedArgv, FAILURE_EXIT, FAILURE_SIGNATURE } from '../lib/policy.js';
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const supported = ['0.3.0-alpha.1', '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.3', '0.3.0-rc.4'];
const hostRequire = createRequire(import.meta.resolve('@deepseek-ai/dsh-app-boot/package.json'));
function packageVersion(name, throughHost = false) {
  const target = throughHost ? hostRequire.resolve(`@deepseek-ai/${name}/package.json`)
    : new URL(import.meta.resolve(`@deepseek-ai/${name}/package.json`));
  return JSON.parse(readFileSync(target, 'utf8')).version;
}
const hostVersion = packageVersion('dsh-sandbox');
const alpha = hostVersion === '0.3.0-alpha.1';
const rc3 = ['0.3.0-rc.3', '0.3.0-rc.4'].includes(hostVersion);

test('verified Host uses its actual published dependency family, not a stable substitute', () => {
  assert.ok(supported.includes(hostVersion), hostVersion);
  assert.equal(packageVersion('dsh-app-boot'), hostVersion);
  for (const name of ['dsh-llm', 'dsh-error', 'dsh-session', 'dsh-home-paths', 'dsh-launch-environment']) {
    assert.equal(packageVersion(name, true), hostVersion, `Host ${name}`);
  }
  for (const [name, version] of Object.entries({
    cordis: alpha ? '4.2.0-alpha.4' : rc3 ? '4.2.1' : '4.2.0',
    'cordis-plugin-loader': alpha ? '1.2.0-alpha.4' : rc3 ? '1.2.1' : '1.2.0',
    'cordis-plugin-include': alpha ? '1.2.0-alpha.4' : rc3 ? '1.2.1' : '1.2.0',
    'cordis-plugin-group': alpha ? '1.2.0-alpha.4' : rc3 ? '1.2.1' : '1.2.0',
  })) assert.equal(packageVersion(name, name.startsWith('cordis-plugin-')), version, name);
  for (const name of ['dsh-error', 'dsh-subprocess', 'dsh-win32-process']) {
    assert.equal(manifest.dependencies['@deepseek-ai/' + name], '0.3.0-rc.4');
    assert.equal(packageVersion(name), '0.3.0-rc.4', `independent runner ${name}`);
  }
});

test('unsupported policy keeps actual Host llm error identity rather than the independent runner error', async () => {
  const error = new MxcUnsupportedPolicyError();
  assert.ok(error instanceof HostHarnessError);
  // Identical version strings do not guarantee one module instance in two installs.
  assert.equal(error instanceof RunnerHarnessError, HostHarnessError === RunnerHarnessError);
  assert.deepEqual(error instanceof HostHarnessError ? { name: error.name, code: error.code } : undefined,
    { name: error.name, code: 'SANDBOX_UNSUPPORTED_POLICY' });
  const provider = new Provider(new Context());
  await assert.rejects(provider.confine(['node.exe'], { mode: 'danger-full-access', workspaceRoot: process.cwd() }),
    rejected => rejected instanceof HostHarnessError && rejected.code === 'SANDBOX_UNSUPPORTED_POLICY');
});

test('real Host Cordis validates, mounts and disposes the stable-schema MXC service', async () => {
  assert.ok(Provider.prototype instanceof SandboxProvider);
  const ctx = new Context();
  const fiber = ctx.plugin(Provider, { probeTimeoutMs: 15000 });
  try {
    await fiber;
    const provider = ctx.get('sandbox');
    assert.ok(provider instanceof Provider);
    assert.equal(provider.probeTimeoutMs, 15000);
    provider.internals.probe = () => { throw new Error('must not probe'); };
    assert.equal(await provider.describe(), undefined);
    const controller = new AbortController(); controller.abort();
    await assert.rejects(provider.describe(controller.signal), error => error.name === 'AbortError');
  } finally { await fiber.dispose(); }
  assert.equal(ctx.get('sandbox'), undefined);
});

test('Host composer applies the real MXC patch without modifying policy or consumers', () => {
  const patches = loadOverlayPatches('dsh', fileURLToPath(new URL('../cordis.patch.yml', import.meta.url)));
  const base = [{insert:[
    {id:'sandbox', name:'@deepseek-ai/dsh-sandbox-local'},
    {id:'pwsh-sandbox', name:'@deepseek-ai/dsh-pwsh-sandbox'},
    {id:'sandbox-policy', name:'@deepseek-ai/dsh-sandbox-policy', config:{mode:'workspace-write'}},
    {id:'approval', name:'@deepseek-ai/dsh-user-approval', config:{policy:'ask'}},
  ]}];
  const warnings = [];
  const entries = composeEntries([base, patches], warning => warnings.push(warning));
  assert.deepEqual(warnings, []);
  assert.equal(entries.find(e => e.id === 'sandbox').disabled, true);
  assert.equal(entries.filter(e => e.name === 'dsh-sandbox-mxc').length, 1);
  for (const id of ['pwsh-sandbox', 'sandbox-policy', 'approval']) {
    assert.deepEqual(entries.find(e => e.id === id), base[0].insert.find(e => e.id === id));
  }
});

test('actual Host version gate accepts only explicitly verified DSH identities', () => {
  assert.equal(manifest.engines.dsh, supported.join(' || '));
  assert.equal(manifest.peerDependencies['@deepseek-ai/dsh-sandbox'], manifest.engines.dsh);
  assert.equal(manifest.peerDependencies['@deepseek-ai/dsh-llm'], manifest.engines.dsh);
  for (const version of supported) {
    assert.equal(evaluatePluginCompatibility(manifest, {}, version), undefined, version);
  }
  for (const version of ['0.2.2-rc.5', '0.3.0-alpha.2', '0.3.0-rc.0', '0.3.0-rc.5', '0.3.0', '0.3.1', '0.4.0']) {
    assert.equal(evaluatePluginCompatibility(manifest, {}, version)?.exempted, false, version);
  }
});

test('Host classifier consumes unchanged MXC runner failure evidence', () => {
  const result = confinedArgv(['node.exe', 'runner.js'], ['node.exe'], {mode:'read-only', roots:[process.cwd()]});
  assert.equal(result.enforcement, 'partial');
  assert.equal(classifyRunnerFailure(FAILURE_EXIT, 'target failed', result.runnerFailureRules), undefined);
  const fatal = FAILURE_SIGNATURE + 'native startup failed';
  assert.deepEqual(classifyRunnerFailure(FAILURE_EXIT, fatal, result.runnerFailureRules), {detail:fatal});
  assert.equal(matchesSignature(FAILURE_EXIT, 'permission denied', result.denialSignatures), true);
});

test('runner direct dependency control and Win32 exports retain their reviewed contracts', () => {
  assert.equal(SUBPROCESS_CONTROL_FD, 7);
  assert.equal(SUBPROCESS_CONTROL_ENV, 'DSH_SUBPROCESS_CONTROL');
  assert.equal(typeof openInheritedControlChannel, 'function');
  for (const name of ['closeHandleChecked','isJobEmpty','loadWin32ProcessBindings','pollProcessExit','spawnCurrentTokenJobProcess','terminateJob']) {
    assert.equal(typeof win32[name], 'function', name);
  }
});

test('Cordis peer accepts only the explicitly reviewed Host family', () => {
  const semver = hostRequire('semver');
  assert.equal(manifest.peerDependencies['@deepseek-ai/cordis'], '4.2.0-alpha.4 || 4.2.0 || 4.2.1');
  for (const version of ['4.2.0-alpha.4', '4.2.0', '4.2.1']) {
    assert.equal(semver.satisfies(version, manifest.peerDependencies['@deepseek-ai/cordis']), true, version);
  }
  for (const version of ['4.2.0-alpha.5', '4.2.2', '4.3.0']) {
    assert.equal(semver.satisfies(version, manifest.peerDependencies['@deepseek-ai/cordis']), false, version);
  }
});

// Supply a published base patch for an additional integration check. Ordinary
// source tests must not silently read another checkout or require network access.
test('published exact Host base patch composes MXC without altering its policy consumers', {
  skip: !process.env.DSH_MXC_HOST_BASE_PATCH ? 'set DSH_MXC_HOST_BASE_PATCH to the verified exact Host base patch' : false,
}, () => {
  assert.ok(supported.includes(hostVersion));
  const base = loadOverlayPatches('dsh', process.env.DSH_MXC_HOST_BASE_PATCH);
  const patches = loadOverlayPatches('dsh', fileURLToPath(new URL('../cordis.patch.yml', import.meta.url)));
  const before = composeEntries([base]);
  const warnings = [];
  const entries = composeEntries([base, patches], warning => warnings.push(warning));
  assert.deepEqual(warnings, []);
  assert.equal(entries.find(entry => entry.id === 'sandbox').disabled, true);
  assert.equal(entries.filter(entry => entry.name === 'dsh-sandbox-mxc').length, 1);
  for (const id of ['pwsh-sandbox', 'sandbox-policy', 'approval']) {
    assert.deepEqual(entries.find(entry => entry.id === id), before.find(entry => entry.id === id), id);
  }
});
