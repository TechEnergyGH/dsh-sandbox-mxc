/** Link only selected Host packages after two isolated --ignore-scripts installs. */
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? '.');
const marker = JSON.parse(readFileSync(join(root, '.mxc-host-fixture.json'), 'utf8'));
assert.ok(['0.3.0-alpha.1', '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.3', '0.3.0-rc.4'].includes(marker.hostVersion));
assert.equal(marker.pluginDirectory, 'plugin');
assert.equal(marker.sourceManifest, 'plugin/.mxc-source-package.json');
const plugin = join(root, 'plugin');
const hostRequire = createRequire(join(root, 'package.json'));
const names = ['dsh-app-boot', 'dsh-sandbox', 'dsh-llm', 'dsh-session',
  'dsh-home-paths', 'dsh-launch-environment', 'cordis',
  'cordis-plugin-loader', 'cordis-plugin-include', 'cordis-plugin-group'];
assert.deepEqual([...marker.linkedHostPackages].sort(), names.map(name => '@deepseek-ai/' + name).sort());
function inside(path, base) {
  const part = relative(realpathSync(base), realpathSync(path));
  return part !== '..' && !part.startsWith('..' + sep) && !isAbsolute(part);
}
assert.ok(inside(plugin, root));
const sourcePath = join(plugin, '.mxc-source-package.json');
const installPath = join(plugin, 'package.json');
for (const path of [sourcePath, installPath]) {
  assert.ok(lstatSync(path).isFile(), 'Fixture manifests must be regular files');
  assert.ok(inside(path, plugin));
}
const sourceManifest = JSON.parse(readFileSync(sourcePath, 'utf8'));
assert.equal(sourceManifest.name, 'dsh-sandbox-mxc');
assert.equal(sourceManifest.version, '0.3.0-rc.4');
assert.equal(sourceManifest.engines.dsh, '0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4');
assert.equal(sourceManifest.peerDependencies['@deepseek-ai/cordis'], '4.2.0-alpha.4 || 4.2.0 || 4.2.1');
for (const name of ['dsh-sandbox', 'dsh-llm']) {
  assert.equal(sourceManifest.peerDependencies['@deepseek-ai/' + name], sourceManifest.engines.dsh);
}
const restoredManifest = structuredClone(sourceManifest);
delete restoredManifest.devDependencies;
const temporaryManifest = structuredClone(restoredManifest);
delete temporaryManifest.peerDependencies;
const currentManifest = JSON.parse(readFileSync(installPath, 'utf8'));
// Permit a safe idempotent re-run after restoration, but never an unrelated manifest.
if (currentManifest.peerDependencies === undefined) assert.deepEqual(currentManifest, temporaryManifest);
else assert.deepEqual(currentManifest, restoredManifest);
// Resolve and validate every target before writing any junction.
const links = names.map(name => {
  const packageName = '@deepseek-ai/' + name;
  const destination = join(plugin, 'node_modules', '@deepseek-ai', name);
  const target = dirname(hostRequire.resolve(packageName + '/package.json'));
  assert.ok(inside(target, root), 'Host package must resolve inside the exact fixture: ' + packageName);
  const manifest = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'));
  if (name.startsWith('dsh-')) assert.equal(manifest.version, marker.hostVersion, packageName);
  const alpha = marker.hostVersion === '0.3.0-alpha.1';
  const rc3 = ['0.3.0-rc.3', '0.3.0-rc.4'].includes(marker.hostVersion);
  if (name === 'cordis') assert.equal(manifest.version, alpha ? '4.2.0-alpha.4' : rc3 ? '4.2.1' : '4.2.0');
  if (name.startsWith('cordis-plugin-')) assert.equal(manifest.version, alpha ? '1.2.0-alpha.4' : rc3 ? '1.2.1' : '1.2.0');
  if (existsSync(destination)) {
    assert.ok(lstatSync(destination).isSymbolicLink(), 'Refusing to replace existing directory: ' + destination);
    assert.equal(realpathSync(destination), realpathSync(target), 'Refusing to replace mismatched link: ' + destination);
  }
  return { packageName, destination, target, version: manifest.version };
});
// Never link dsh-error/subprocess/win32-process: the runner owns those direct pins.
const runnerRequire = createRequire(join(plugin, 'package.json'));
for (const name of ['dsh-error', 'dsh-subprocess', 'dsh-win32-process']) {
  const manifestPath = runnerRequire.resolve('@deepseek-ai/' + name + '/package.json');
  assert.ok(inside(manifestPath, plugin), 'Runner dependency must resolve inside its own install');
  assert.equal(sourceManifest.dependencies['@deepseek-ai/' + name], '0.3.0-rc.4');
  assert.equal(JSON.parse(readFileSync(manifestPath, 'utf8')).version, '0.3.0-rc.4');
}
for (const link of links) {
  if (!existsSync(link.destination)) {
    mkdirSync(dirname(link.destination), { recursive: true });
    symlinkSync(link.target, link.destination, process.platform === 'win32' ? 'junction' : 'dir');
  }
}
writeFileSync(installPath, JSON.stringify(restoredManifest, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ hostVersion: marker.hostVersion, linked: links.map(({ packageName, version }) => ({ packageName, version })),
  runnerVersion: '0.3.0-rc.4', installationManifestTemporary: true, restoredSourcePeers: true,
  nativeTest: false, profileChanged: false }, null, 2));
