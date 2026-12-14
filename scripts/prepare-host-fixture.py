"""Prepare an isolated exact Host dependency fixture without touching a profile."""
import argparse
from importlib.util import spec_from_file_location, module_from_spec
import json
from pathlib import Path
import shutil

HOSTS = {
    '0.3.0-alpha.1': {'cordis': '4.2.0-alpha.4', 'loader': '1.2.0-alpha.4'},
    '0.3.0-rc.1': {'cordis': '4.2.0', 'loader': '1.2.0'},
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
    for source in files:
        relative = source.relative_to(root)
        if relative.as_posix() in ['package.json', 'pnpm-lock.yaml']:
            continue
        destination = target / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
    family = HOSTS[args.host_version]
    # Only dev-time Host peers change; independent runner dependencies remain pinned.
    manifest['devDependencies'] = {
        '@deepseek-ai/dsh-app-boot': args.host_version,
        '@deepseek-ai/dsh-sandbox': args.host_version,
        '@deepseek-ai/cordis': family['cordis'],
        '@deepseek-ai/cordis-plugin-loader': family['loader'],
        '@deepseek-ai/cordis-plugin-include': family['loader'],
        '@deepseek-ai/cordis-plugin-group': family['loader'],
        '@deepseek-ai/dsh-home-paths': args.host_version,
        '@deepseek-ai/dsh-launch-environment': args.host_version,
    }
    (target / 'package.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'fixture': str(target), 'hostVersion': args.host_version,
                      'next': ['pnpm install --ignore-scripts', 'pnpm run test:host-compatibility'],
                      'nativeTest': False, 'profileChanged': False}, indent=2))


if __name__ == '__main__':
    main()
