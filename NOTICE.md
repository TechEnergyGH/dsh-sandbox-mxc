# Attribution and provenance

The runner and fd-7 control bridge are adapted from the MIT-licensed DeepSeek Harness fork by ornithologist-love:

- Repository: https://github.com/ornithologist-love/deepseek-harness
- Reviewed commit: `5db3dc66455fe2c301d2c7baad817ae0d8772d8d`
- Source: `packages/sandbox/sandbox-windows-acl/src/mxc-runner.ts`
- Source: `packages/sandbox/sandbox-windows-acl/src/mxc-control.ts`
- Original DeepSeek copyright: Copyright (c) 2026 DeepSeek.

This independent package changes the provider integration, carries explicit additional writable roots, has no legacy ACL fallback, and hardens control-channel authentication/startup/cleanup. It is not an official DeepSeek or Microsoft plugin and is not the existing registry package from bitsmug or the scoped package from omdsh-dev.

Microsoft's `@microsoft/mxc-sdk` is a separate dependency, pinned to 1.0.1. It and DSH dependencies retain their own licenses. They are downloaded by the package manager, not copied into this package.

The original local.2 checkpoint targeted DSH `0.2.2-rc.1`. The local.3 migration targeted DSH `0.2.2-rc.3`; local.4 fixes its independent runner's missing error-module dependency in the actual Desktop profile. These remain historical checkpoints.

The historical local.5 migration targeted DSH `0.2.2-rc.5` with updated exact DSH dependency pins and the unchanged MXC SDK `1.0.1`. Its compatibility review found 39 byte-identical implementation source files across the sandbox, error, subprocess, win32-process and app-boot packages between rc.3 and rc.5. That comparison is not native execution or Desktop activation evidence.

The historical `0.2.2-rc.5` release aligned the former `0.2.0-local.5` package identity with its exact DSH target. Its commits and validation records are retained, not rewritten or relabeled as current acceptance.

The original `0.3.0-rc.1` adaptation used an exact single-Host requirement; its later two-Host candidate and the rc.2 adaptation remain historical. The current adaptation uses package baseline `0.3.0-rc.3` while declaring only `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3` for DSH engines and the sandbox/dsh-llm Host peers, and only `4.2.0-alpha.4 || 4.2.0 || 4.2.1` for the Cordis peer. The baseline must be one of those supported DSH versions; it is not string-equal to the entire engines expression. Independent runner error/subprocess/win32-process dependencies and development dependencies are pinned to rc.3. The actual rc.3 Host family uses Cordis 4.2.1 and Loader/Include/Group 1.2.1. The Host provider imports HarnessError from the actual Host dsh-llm peer so its structured error identity does not come from the independent runner's error-module copy. Schemastery is `~3.20.0`, Node.js requires `^24.22.3 || >=26.13.1`, and MXC SDK remains `1.0.1`. See [COMPATIBILITY.md](./docs/COMPATIBILITY.md) and [TEST-RESULTS.md](./TEST-RESULTS.md) for the exact matrix and evidence boundaries.

The current rc.2-to-rc.3 review compared the official released sandbox, subprocess, win32-process, error, app-boot, base, pwsh-sandbox, subprocess-local and llm packages: their source, compiled JavaScript and exports match, and the actual base patch matches. The four adjacent Chat/CUA guide items do not affect MXC. This adaptation updates declarations and dependency closure without rewriting runtime code or relaxing safety boundaries. The historical rc.1-to-rc.2 review found unchanged sandbox/subprocess/win32-process/error sources and an unrelated app-boot CUA migration; the older alpha.1-to-rc.1 review found a Win32 Job flag difference. None of these comparisons constitutes native acceptance. New two-layer Host/plugin fixtures keep each real Host family separate from the fixed rc.3 runner dependencies. Historical regression, Desktop and pre-adaptation rc.3 review results are not promoted to new-plugin acceptance. No untested alpha.2, other prerelease, stable or future patch release is admitted.

The added `describe()` surface must not misidentify MXC as `windows-acl`; an unknown backend description remains unknown. `writeBytes` belongs to the filesystem service and is not an MXC SandboxProvider method. Enforcement remains `partial`, with no host ACL/integrity-label mutation and no unconfined fallback. The existing tags, original archives and rc.2 output are preserved; new rc.3 output under `dist/compatibility/` is not an older tag's release content. Building and testing do not commit, tag, push, install or activate it. The actual GUI Host at the start of this adaptation is rc.2; installation there is not rc.3 Desktop acceptance. Exact results remain in the test record.

Application files, system services and ACL configuration are not modified by this package; profile installation and activation are explicit user-controlled Plugin Manager operations, never automatic effects of building or testing. Version exemptions are not used as a substitute for migration and verification.
