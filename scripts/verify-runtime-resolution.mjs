#!/usr/bin/env node
/**
 * Read-only Host/profile identity verification using DSH's public resolver APIs.
 * Run once in a fresh process for each exact Host version. No SDK probe occurs.
 *
 * node scripts/verify-runtime-resolution.mjs --install-anchor <Host/package.json>
 *   --profile-dir <profile> --home-dir <home> [--plugin-dir <packed plugin>]
 *   [--runner-node <standalone node.exe>]
 * Three positional arguments (installAnchor profileDir homeDir) also work.
 * The profile must already contain the candidate and its runner dependencies.
 * This script installs nothing and does not create or edit profile files.
 * A successful run emits a runner-child JSON record followed by a Host JSON record.
 */
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, join, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const PACKAGE = 'dsh-sandbox-mxc';
const RUNNER_PACKAGES = ['dsh-error', 'dsh-subprocess', 'dsh-win32-process'];
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const canonical = path => realpathSync(path);
const moduleUrl = path => pathToFileURL(path).href;
const manifestAnchor = path => statSync(path).isDirectory() ? join(path, 'package.json') : path;
function packageFact(manifestPath) {
  const manifest = json(manifestPath);
  return { name: manifest.name, version: manifest.version, dir: canonical(dirname(manifestPath)), manifestPath };
}
function inside(root, path) {
  const suffix = relative(canonical(root), canonical(path));
  return suffix === '' || (!isAbsolute(suffix) && suffix !== '..' && !suffix.startsWith('..\\') && !suffix.startsWith('../'));
}
function argsOf(argv) {
  const result = {}; const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) { positional.push(arg); continue; }
    assert.ok(['--install-anchor', '--profile-dir', '--home-dir', '--plugin-dir', '--runner-node'].includes(arg), `Unknown option ${arg}`);
    assert.ok(argv[i + 1] && !argv[i + 1].startsWith('--'), `Missing value for ${arg}`);
    result[arg.slice(2)] = argv[++i];
  }
  for (const [i, key] of ['install-anchor', 'profile-dir', 'home-dir'].entries()) result[key] ??= positional[i];
  assert.ok(positional.length <= 3, 'Expected at most three positional arguments');
  for (const key of ['install-anchor', 'profile-dir', 'home-dir']) assert.ok(result[key], `Required --${key}`);
  return result;
}

async function runnerChild(pluginDir) {
  assert.equal(process.versions.electron, undefined, 'Runner verification requires standalone Node, not Electron');
  const anchor = join(canonical(pluginDir), 'package.json');
  const manifest = json(anchor); const require = createRequire(anchor);
  const dependencies = {};
  for (const short of RUNNER_PACKAGES) {
    const name = `@deepseek-ai/${short}`;
    const fact = packageFact(require.resolve(`${name}/package.json`));
    assert.equal(fact.version, manifest.dependencies?.[name], `${name} must resolve its exact direct runner pin`);
    dependencies[name] = fact;
  }
  const runner = join(dirname(anchor), 'lib', 'runner.js');
  assert.equal(typeof (await import(moduleUrl(runner))).runMxc, 'function', 'Independent runner must import without Host interception');
  console.log(JSON.stringify({ kind: 'runner-child', ok: true, node: process.version, pluginDir: dirname(anchor), dependencies, runnerImported: true, nativeProbe: false }));
}

async function verify(options) {
  const installAnchor = canonical(manifestAnchor(resolve(options['install-anchor'])));
  const profileDir = canonical(resolve(options['profile-dir']));
  const homeDir = resolve(options['home-dir']);
  const profileAnchor = join(profileDir, 'package.json');
  json(profileAnchor); // Reject a nonexistent or malformed fixture before loading anything.
  const hostRequire = createRequire(installAnchor);
  const bootPath = hostRequire.resolve('@deepseek-ai/dsh-app-boot');
  const boot = await import(moduleUrl(bootPath));
  for (const name of ['createRuntimeResolution', 'PluginPackages', 'bundlePatchPaths', 'loadOverlayPatches', 'evaluatePluginCompatibility']) {
    assert.equal(typeof boot[name], 'function', `Host app-boot must publicly export ${name}`);
  }
  const { Context } = await import(moduleUrl(hostRequire.resolve('@deepseek-ai/cordis')));
  assert.equal(typeof Context, 'function');
  const bootFact = packageFact(hostRequire.resolve('@deepseek-ai/dsh-app-boot/package.json'));
  const installation = packageFact(installAnchor);
  if (installation.name === '@deepseek-ai/dsh') assert.equal(bootFact.version, installation.version, 'CLI and app-boot fixture identities must agree');
  const hostVersion = bootFact.version;
  const pluginDir = canonical(options['plugin-dir'] ? resolve(options['plugin-dir'])
    : dirname(createRequire(profileAnchor).resolve(`${PACKAGE}/package.json`)));
  const pluginAnchor = join(pluginDir, 'package.json'); const manifest = json(pluginAnchor);
  assert.equal(manifest.name, PACKAGE);
  assert.ok(manifest.dsh?.bundle, 'Candidate must declare its actual bundle patch');
  assert.equal(boot.evaluatePluginCompatibility(manifest, {}, hostVersion), undefined, 'Candidate must pass this exact Host gate without an exemption');
  const patchPaths = boot.bundlePatchPaths(pluginDir, manifest.dsh.bundle);
  const layer = { packageName: PACKAGE, packageDir: pluginDir, patchPaths,
    patches: patchPaths.flatMap(path => boot.loadOverlayPatches('dsh', path)) };
  // A real bundle layer without loadProfileDirectory's migration/write side effects.
  const profile = { name: basename(profileDir), dir: profileDir, layers: [layer],
    patchPath: join(profileDir, 'cordis.patch.yml'), patches: [], skippedBundles: [] };
  const resolution = await boot.createRuntimeResolution({ installAnchor, profile, home: homeDir });
  const ctx = new Context(); let packagesFiber; let providerFiber;
  const evidence = { kind: 'host-runtime-resolution', ok: false, hostVersion, installation, plugin: packageFact(pluginAnchor),
    publicApis: true, hostPackages: {}, nativeProbe: false, profileWritten: false };
  try {
    packagesFiber = ctx.plugin(boot.PluginPackages, { resolution }); await packagesFiber;
    const packages = ctx.get('pluginPackages'); assert.ok(packages, 'Real PluginPackages service must mount');
    const entry = canonical(join(pluginDir, manifest.main ?? 'lib/index.js'));
    assert.ok(inside(pluginDir, entry), 'Candidate main must stay within its package');
    const entryUrl = moduleUrl(entry);
    for (const name of ['@deepseek-ai/dsh-llm', '@deepseek-ai/dsh-sandbox', '@deepseek-ai/cordis']) {
      const actual = packages.packageOf(name, entryUrl); assert.ok(actual, `Candidate ${name} must resolve`);
      const expected = packageFact(hostRequire.resolve(`${name}/package.json`));
      evidence.hostPackages[name] = { actual: { name: actual.name, version: actual.version, dir: canonical(actual.dir) }, expected };
      assert.equal(canonical(actual.dir), expected.dir, `Candidate ${name} must use the actual Host package, not a profile/dev substitute`);
      assert.equal(actual.version, expected.version, `${name} identity must match Host`);
    }
    const hostLlm = await import(moduleUrl(hostRequire.resolve('@deepseek-ai/dsh-llm')));
    const hostSandbox = await import(moduleUrl(hostRequire.resolve('@deepseek-ai/dsh-sandbox')));
    const candidate = await import(entryUrl); const Provider = candidate.default;
    assert.equal(typeof hostLlm.HarnessError, 'function');
    assert.equal(typeof candidate.MxcUnsupportedPolicyError, 'function');
    assert.ok(Provider.prototype instanceof hostSandbox.SandboxProvider, 'Candidate must inherit the actual Host provider');
    const unsupported = new candidate.MxcUnsupportedPolicyError();
    const recognized = unsupported instanceof hostLlm.HarnessError;
    evidence.unsupportedError = { instanceofHostHarnessError: recognized, code: unsupported.code,
      structuredInfo: recognized ? { name: unsupported.name, code: unsupported.code } : null };
    assert.ok(recognized, 'Candidate unsupported error must retain actual Host structured identity');
    assert.equal(unsupported.code, 'SANDBOX_UNSUPPORTED_POLICY');
    const unavailable = new hostSandbox.SandboxUnavailableError('read-only', 'identity verification only');
    evidence.sandboxUnavailableIsHostHarnessError = unavailable instanceof hostLlm.HarnessError;
    assert.ok(evidence.sandboxUnavailableIsHostHarnessError);
    providerFiber = ctx.plugin(Provider, { probeTimeoutMs: 15000 }); await providerFiber;
    const provider = ctx.get('sandbox'); assert.ok(provider instanceof Provider);
    provider.internals.probe = () => { throw new Error('Verification must never probe native MXC'); };
    assert.equal(await provider.describe(), undefined); evidence.providerMountedWithoutProbe = true;
    await providerFiber.dispose(); providerFiber = undefined;
    const node = options['runner-node'] ? resolve(options['runner-node']) : process.execPath;
    assert.ok(options['runner-node'] || !process.versions.electron, 'Pass --runner-node with standalone Node when verifying from Electron');
    const env = Object.fromEntries(Object.entries(process.env).filter(([key, value]) => value !== undefined
      && !['NODE_OPTIONS', 'NODE_PATH', 'ELECTRON_RUN_AS_NODE'].includes(key.toUpperCase()) && !key.toUpperCase().startsWith('DSH_')));
    // No captured pipes: a fresh process prints its own version record on inherited stdout.
    const child = spawnSync(node, [fileURLToPath(import.meta.url), '--runner-child', pluginDir],
      { cwd: pluginDir, env, stdio: 'inherit', windowsHide: true, timeout: 15000 });
    evidence.independentRunner = { status: child.status, signal: child.signal, separateJsonRecord: true };
    assert.equal(child.error, undefined, child.error?.message); assert.equal(child.signal, null); assert.equal(child.status, 0);
    evidence.ok = true; return evidence;
  } catch (error) {
    error.verificationEvidence = evidence; throw error;
  } finally {
    if (providerFiber) await providerFiber.dispose();
    if (packagesFiber) await packagesFiber.dispose();
  }
}

try {
  if (process.argv[2] === '--runner-child') {
    assert.equal(process.argv.length, 4); await runnerChild(process.argv[3]);
  } else {
    console.log(JSON.stringify(await verify(argsOf(process.argv.slice(2)))));
  }
} catch (error) {
  console.error(JSON.stringify({ kind: process.argv[2] === '--runner-child' ? 'runner-child' : 'host-runtime-resolution',
    ok: false, error: String(error?.stack ?? error), evidence: error?.verificationEvidence }));
  process.exitCode = 1;
}
