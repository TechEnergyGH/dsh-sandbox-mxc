import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Context } from '@deepseek-ai/cordis';
import { HarnessError } from '@deepseek-ai/dsh-llm';
import { SandboxProvider, classifyRunnerFailure, matchesSignature } from '@deepseek-ai/dsh-sandbox';
import { evaluatePluginCompatibility } from '@deepseek-ai/dsh-app-boot';
import { SUBPROCESS_CONTROL_FD, SUBPROCESS_CONTROL_ENV, openInheritedControlChannel } from '@deepseek-ai/dsh-subprocess/control';
import * as win32 from '@deepseek-ai/dsh-win32-process';
import Provider, { MxcSandboxProvider, MxcUnsupportedPolicyError } from '../lib/index.js';
import { confinedArgv, FAILURE_EXIT, FAILURE_SIGNATURE } from '../lib/policy.js';

const DSH_VERSION = '0.3.0-rc.4';
const SUPPORTED_DSH = ['0.3.0-alpha.1', '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.3', DSH_VERSION];
const DSH_RANGE = SUPPORTED_DSH.join(' || ');
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// These are seam regressions, not native PSEC capability tests. They neither
// probe MXC nor start processes, open fd7, write scratch trees, or load Win32 FFI.
function mxcMetadata() {
  return confinedArgv(['node.exe', 'runner.js'], ['node.exe', '--version'], {
    mode: 'read-only', roots: [process.cwd()],
  });
}

test('0.3.0-rc.4 imports the real MXC provider and preserves SandboxProvider inheritance', () => {
  assert.equal(Provider, MxcSandboxProvider);
  assert.ok(Provider.prototype instanceof SandboxProvider);
  assert.ok(new Provider(new Context()) instanceof SandboxProvider);
});

test('Cordis 4.2 mounts and disposes the real MXC service without probing', async () => {
  const ctx = new Context();
  const fiber = ctx.plugin(Provider, { probeTimeoutMs: 12345 });
  try {
    await fiber;
    const provider = ctx.get('sandbox');
    assert.ok(provider instanceof Provider);
    assert.equal(provider.probeTimeoutMs, 12345);
    assert.equal(provider.available, false);
    assert.equal(await provider.describe(), undefined);
  } finally {
    await fiber.dispose();
  }
  assert.equal(ctx.get('sandbox'), undefined);
});

test('unsupported modes preserve Host llm HarnessError identity without the removed sandbox export', async () => {
  const error = new MxcUnsupportedPolicyError('unsupported test policy');
  assert.ok(error instanceof HarnessError);
  assert.equal(error.code, 'SANDBOX_UNSUPPORTED_POLICY');

  const provider = new Provider(new Context());
  // This must reject before any platform check, filesystem preparation, or probe.
  await assert.rejects(provider.confine(['node.exe'], {
    mode: 'danger-full-access', workspaceRoot: process.cwd(),
  }), rejected => rejected instanceof MxcUnsupportedPolicyError
    && rejected instanceof HarnessError
    && rejected.code === 'SANDBOX_UNSUPPORTED_POLICY');
});

test('the real DSH version gate accepts only the verified Host versions', () => {
  assert.equal(manifest.engines.dsh, DSH_RANGE);
  assert.equal(manifest.version, DSH_VERSION);
  for (const runtimeVersion of SUPPORTED_DSH) {
    assert.equal(evaluatePluginCompatibility(manifest, {}, runtimeVersion), undefined, runtimeVersion);
  }

  for (const runtimeVersion of ['0.2.2-rc.1', '0.2.2-rc.3', '0.2.2-rc.4', '0.2.2-rc.5', '0.2.2', '0.3.0-alpha.2', '0.3.0-rc.0', '0.3.0-rc.5', '0.3.0', '0.3.1', '0.4.0']) {
    const issue = evaluatePluginCompatibility(manifest, {}, runtimeVersion);
    assert.ok(issue, `unverified ${runtimeVersion} must be rejected without an exemption`);
    assert.equal(issue.name, manifest.name);
    assert.equal(issue.version, manifest.version);
    assert.equal(issue.runtimeVersion, runtimeVersion);
    assert.deepEqual(issue.requirements, { 'engines.dsh': DSH_RANGE });
    assert.equal(issue.exempted, false);
  }
});

test('previous rc.3 declaration rejects rc.4 without silently granting an exemption', () => {
  const previousRange = SUPPORTED_DSH.filter(version => version !== DSH_VERSION).join(' || ');
  const previous = { ...manifest, version: '0.3.0-rc.3', engines: { ...manifest.engines, dsh: previousRange } };
  const issue = evaluatePluginCompatibility(previous, {}, DSH_VERSION);
  assert.equal(issue.runtimeVersion, DSH_VERSION);
  assert.equal(issue.version, '0.3.0-rc.3');
  assert.deepEqual(issue.requirements, { 'engines.dsh': previousRange });
  assert.equal(issue.exempted, false);
});

test('0.3.0-rc.4 rejects the previous rc.5 manifest rather than silently granting an exemption', () => {
  const previous = {
    ...manifest, version: '0.2.2-rc.5',
    engines: { ...manifest.engines, dsh: '0.2.2-rc.5' },
  };
  const issue = evaluatePluginCompatibility(previous, {}, DSH_VERSION);
  assert.equal(issue.name, manifest.name);
  assert.equal(issue.version, previous.version);
  assert.equal(issue.runtimeVersion, DSH_VERSION);
  assert.deepEqual(issue.requirements, { 'engines.dsh': '0.2.2-rc.5' });
  assert.equal(issue.exempted, false);
});

test('runner and development dependencies stay pinned while Host peers use the verified list', () => {
  assert.equal(manifest.peerDependencies['@deepseek-ai/dsh-sandbox'], DSH_RANGE);
  assert.equal(manifest.peerDependencies['@deepseek-ai/dsh-llm'], DSH_RANGE);
  for (const group of ['dependencies', 'devDependencies']) {
    for (const [name, version] of Object.entries(manifest[group] ?? {})) {
      if (name === '@deepseek-ai/dsh' || name.startsWith('@deepseek-ai/dsh-')) {
        assert.equal(version, DSH_VERSION, `${group}.${name}`);
      }
    }
  }
  assert.equal(manifest.dependencies['@deepseek-ai/dsh-error'], DSH_VERSION);

  // Bare package resolution verifies pnpm's actual dependencies, not an audit
  // download or a sibling checkout. This also checks the runner's own packages.
  for (const name of ['dsh-sandbox', 'dsh-llm', 'dsh-error', 'dsh-subprocess', 'dsh-win32-process', 'dsh-app-boot']) {
    const installed = JSON.parse(readFileSync(new URL(import.meta.resolve(`@deepseek-ai/${name}/package.json`)), 'utf8'));
    assert.equal(installed.version, DSH_VERSION, `installed @deepseek-ai/${name}`);
  }
});

test('the regenerated lockfile contains only reviewed 0.3.0-rc.4 DSH package identities', () => {
  const lockfile = readFileSync(new URL('../pnpm-lock.yaml', import.meta.url), 'utf8');
  const identities = [...lockfile.matchAll(/@deepseek-ai\/dsh-[\w-]+@(\d+\.\d+\.\d+(?:-[\w.]+)?)/g)];
  assert.ok(identities.length > 0, 'lockfile must resolve real DSH package identities');
  for (const [identity, version] of identities) {
    assert.equal(version, DSH_VERSION, identity);
  }
  for (const name of ['dsh-sandbox', 'dsh-llm', 'dsh-error', 'dsh-subprocess', 'dsh-win32-process', 'dsh-app-boot']) {
    assert.ok(lockfile.includes(`@deepseek-ai/${name}@${DSH_VERSION}`), name);
  }
});

test('0.3.0-rc.4 retains the six native runner exports and inherited fd7 contract', () => {
  for (const name of [
    'closeHandleChecked', 'isJobEmpty', 'loadWin32ProcessBindings',
    'pollProcessExit', 'spawnCurrentTokenJobProcess', 'terminateJob',
  ]) {
    assert.equal(typeof win32[name], 'function', name);
  }
  assert.equal(SUBPROCESS_CONTROL_FD, 7);
  assert.equal(SUBPROCESS_CONTROL_ENV, 'DSH_SUBPROCESS_CONTROL');
  assert.equal(typeof openInheritedControlChannel, 'function');
});

test('0.3.0-rc.4 classifier does not conflate target exit 127 with MXC runner failure', () => {
  const { runnerFailureRules, denialSignatures } = mxcMetadata();
  for (const stderr of ['', 'target failed', 'permission denied']) {
    assert.equal(classifyRunnerFailure(FAILURE_EXIT, stderr, runnerFailureRules), undefined);
  }
  assert.equal(matchesSignature(FAILURE_EXIT, 'permission denied', denialSignatures), true);

  const fatalLine = `${FAILURE_SIGNATURE}native capability unavailable`;
  assert.deepEqual(classifyRunnerFailure(FAILURE_EXIT, `diagnostic\n${fatalLine}\n`, runnerFailureRules), {
    detail: fatalLine,
  });
  for (const exitCode of [0, 42, null]) {
    assert.equal(classifyRunnerFailure(exitCode, fatalLine, runnerFailureRules), undefined);
  }
});

test('MXC metadata permits runner-failure precedence over denial-like stderr', () => {
  const { runnerFailureRules, denialSignatures } = mxcMetadata();
  const fatalLine = `${FAILURE_SIGNATURE}access is denied during native startup`;
  const stderr = `permission denied\r\n${fatalLine}\r\n`;
  const failure = classifyRunnerFailure(FAILURE_EXIT, stderr, runnerFailureRules);
  assert.deepEqual(failure, { detail: fatalLine });
  assert.equal(matchesSignature(FAILURE_EXIT, stderr, denialSignatures), true);

  // DSH consumers classify runner failure first: a matching denial phrase must
  // not override infrastructure failure. This tests the shared classifiers and
  // metadata composition, not the pwsh executor's complete execution lifecycle.
  const denied = failure === undefined && matchesSignature(FAILURE_EXIT, stderr, denialSignatures);
  assert.equal(denied, false);
});

test('target Cordis and schema versions match the host dependency family', () => {
  assert.equal(manifest.peerDependencies['@deepseek-ai/cordis'], '4.2.0-alpha.4 || 4.2.0 || 4.2.1');
  assert.equal(manifest.dependencies['@deepseek-ai/schemastery'], '~3.20.0');
  assert.equal(manifest.engines.node, '^24.22.3 || >=26.13.1');
  for (const [name, major, minor] of [['cordis', 4, 2], ['schemastery', 3, 20]]) {
    const installed = JSON.parse(readFileSync(new URL(import.meta.resolve(`@deepseek-ai/${name}/package.json`)), 'utf8'));
    const version = installed.version.split('.').map(Number);
    assert.equal(version[0], major, name);
    assert.equal(version[1], minor, name);
  }
});

test('describe reports no invented built-in backend and does not probe MXC', async () => {
  const provider = new Provider(new Context());
  provider.internals.probe = () => { throw new Error('describe must not probe'); };
  assert.equal(await provider.describe(), undefined);
  assert.equal(provider.available, false);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(provider.describe(controller.signal), error => error.name === 'AbortError');
});

// Extra-root authorization and read-only write grants are covered by the
// provider/policy tests; actual native fd7 and Job cleanup belong to integration.
