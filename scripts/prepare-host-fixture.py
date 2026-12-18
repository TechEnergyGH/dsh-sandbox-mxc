"""Prepare separate exact Host and independent runner installs; never touch a profile."""
import argparse
from importlib.util import spec_from_file_location, module_from_spec
import json
from pathlib import Path
import shutil

HOSTS = {
    '0.3.0-alpha.1': {'cordis': '4.2.0-alpha.4', 'loader': '1.2.0-alpha.4'},
    '0.3.0-rc.1': {'cordis': '4.2.0', 'loader': '1.2.0'},
    '0.3.0-rc.2': {'cordis': '4.2.0', 'loader': '1.2.0'},
    '0.3.0-rc.3': {'cordis': '4.2.1', 'loader': '1.2.1'},
    '0.3.0-rc.4': {'cordis': '4.2.1', 'loader': '1.2.1'},
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host-version', choices=HOSTS, required=True)
    parser.add_argument('--output-dir', required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    target = Path(args.output_dir)
    if not target.is_absolute():
        target = root / target
    target = target.resolve()
    if target == root or target in root.parents:
        raise ValueError('Fixture must not replace the source or its ancestors')
    if target.exists():
        raise ValueError(f'Refusing to overwrite existing fixture: {target}')
    spec = spec_from_file_location('pack_source', root / 'scripts' / 'pack-source.py')
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    files = list(module.source_files(root))
    manifest = json.loads((root / 'package.json').read_text(encoding='utf-8'))
    if args.host_version not in manifest['engines']['dsh'].split(' || '):
        raise ValueError('Requested Host is not in the verified compatibility declaration')
    target.mkdir(parents=True)
    plugin = target / 'plugin'
    plugin.mkdir()
    for source in files:
        relative = source.relative_to(root)
        if relative.as_posix() in ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', '.npmrc']:
            continue
        destination = plugin / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
    # pnpm treats root peers as install requirements even with autoInstallPeers=false.
    # Save the true source declaration, install only production pins, then let the
    # linker restore peers for gate tests after validating the isolated dependency trees.
    with (plugin / '.mxc-source-package.json').open('x', encoding='utf-8') as saved:
        saved.write(json.dumps(manifest, indent=2) + '\n')
    install_manifest = dict(manifest)
    install_manifest.pop('devDependencies', None)
    install_manifest.pop('peerDependencies', None)
    (plugin / 'package.json').write_text(json.dumps(install_manifest, indent=2) + '\n', encoding='utf-8')
    (plugin / '.npmrc').write_text('auto-install-peers=false\nstrict-peer-dependencies=false\n', encoding='utf-8')
    family = HOSTS[args.host_version]
    host_dependencies = {
        '@deepseek-ai/' + name: args.host_version
        for name in ['dsh-app-boot', 'dsh-sandbox', 'dsh-llm', 'dsh-error',
                     'dsh-session', 'dsh-home-paths', 'dsh-launch-environment']
    }
    host_dependencies['@deepseek-ai/cordis'] = family['cordis']
    for name in ['cordis-plugin-loader', 'cordis-plugin-include', 'cordis-plugin-group']:
        host_dependencies['@deepseek-ai/' + name] = family['loader']
    host_manifest = {
        'name': 'dsh-mxc-exact-host-fixture', 'version': '0.0.0', 'private': True,
        'type': 'module', 'packageManager': manifest['packageManager'],
        'dependencies': host_dependencies,
    }
    (target / 'package.json').write_text(json.dumps(host_manifest, indent=2) + '\n', encoding='utf-8')
    (target / '.npmrc').write_text('auto-install-peers=true\nstrict-peer-dependencies=true\n', encoding='utf-8')
    # Isolate fixtures even when nested under the source's pnpm workspace.
    for directory in [target, plugin]:
        (directory / 'pnpm-workspace.yaml').write_text('packages: []\nminimumReleaseAge: 0\n', encoding='utf-8')
    marker = {'hostVersion': args.host_version, 'pluginDirectory': 'plugin',
              'sourceManifest': 'plugin/.mxc-source-package.json',
              'linkedHostPackages': [name for name in host_dependencies if name != '@deepseek-ai/dsh-error']}
    (target / '.mxc-host-fixture.json').write_text(json.dumps(marker, indent=2) + '\n', encoding='utf-8')
    quoted = '"' + str(target) + '"'
    plugin_quoted = '"' + str(plugin) + '"'
    linker = '"' + str(plugin / 'scripts' / 'link-host-fixture.mjs') + '"'
    print(json.dumps({'fixture': str(target), 'plugin': str(plugin), 'hostVersion': args.host_version,
                      'next': [f'pnpm --dir {quoted} install --ignore-scripts --ignore-workspace',
                               f'pnpm --dir {plugin_quoted} install --ignore-scripts --ignore-workspace',
                               f'node {linker} {quoted}',
                               f'pnpm --dir {plugin_quoted} run test:host-compatibility'],
                      'installationManifestTemporary': True,
                      'restorePeersStep': 'link-host-fixture.mjs restores original peers after both installs',
                      'nativeTest': False, 'profileChanged': False}, indent=2))


if __name__ == '__main__':
    main()
