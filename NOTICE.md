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

The current adaptation targets DSH `0.3.0-rc.1` with `version === engines.dsh === 0.3.0-rc.1` and all DSH dependency pins at that exact version. Cordis is `~4.2.0`, schemastery is `~3.20.0`, Node.js requires `^24.22.3 || >=26.13.1`, and MXC SDK remains `1.0.1`. Current test results and unpassed native acceptance are recorded separately; historical rc.5/local.5 native results do not establish acceptance of this adaptation. See [TEST-RESULTS.md](./TEST-RESULTS.md) for every version-specific test result and its validation scope.

The added `describe()` surface must not misidentify MXC as `windows-acl`; an unknown backend description remains unknown. `writeBytes` belongs to the filesystem service and is not an MXC SandboxProvider method. Enforcement remains `partial`, with no host ACL/integrity-label mutation and no unconfined fallback. The intended release tag is `v0.3.0-rc.1`; this document does not assert that a tag, commit, installation, activation or release has been created.

Application files, system services and ACL configuration are not modified by this package; profile installation and activation are explicit user-controlled Plugin Manager operations, never automatic effects of building or testing. Version exemptions are not used as a substitute for migration and verification.
