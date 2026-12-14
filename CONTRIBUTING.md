# 贡献说明

这是针对 Windows / DSH `0.3.0-rc.1` 的实验性插件。插件版本必须满足 `version === engines.dsh === 0.3.0-rc.1`，所有 DSH 依赖均精确固定到同号版本；Cordis 使用 `~4.2.0`，schemastery 使用 `~3.20.0`，Microsoft MXC SDK 仍精确固定 `1.0.1`。`lib/` 是直接维护的 JavaScript 源码，无额外编译步骤。历史 rc.5 / local.5 的适配及验收记录保留在 [测试记录](TEST-RESULTS.md)，不能移作当前版本通过证据。

## 开发

要求 Windows、Node.js `^24.22.3 || >=26.13.1` 和 pnpm `11.28.5`。GitHub CI 分别使用 Node `24.22.3`、`26.13.1`；它只运行源码回归和归档校验，不保证 runner 具备原生 PSEC 能力。

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```

安装脚本默认禁用；需要新增依赖构建时先审查具体包和脚本，不要全局打开脚本执行。新版实际通过、失败、跳过和未验证范围只以 [测试记录](TEST-RESULTS.md) 为准，不把文档更新或 CI 配置作为测试成功证明。

原生测试见 [README](README.md)；执行前确认测试宿主是正常终端，而非另一个受限 MXC 容器。每个精确版本都须重新检查独立 runner 的直接依赖闭包、Node/Electron 原生执行和真实 Desktop 在线激活。

## 提交要求

- 小范围修改，附上复现和精确目标版本；测试结果引用 [测试记录](TEST-RESULTS.md)，清楚区分通过、跳过及未验证。
- provider/策略变更补充 `tests/` 回归；控制桥/Job 变更还需原生集成验证。
- 不修改宿主 ACL、不新增 Low 标签、不自动回退或裁剪权限策略。这些是核心约束。
- 不直接扩大 DSH peer/engine 范围；先核对新版本实际 API、runner 依赖及部署行为。插件版本与适配 DSH 同号，不能移用旧版原生验收或把改版本号当成重测。
- `describe()` 的状态报告不能伪报为 `windows-acl`；未知时应保持未知，不为展示启动探测或改变权限。`writeBytes` 属于文件系统服务，不是 MXC `SandboxProvider` 的方法。
- 不以版本豁免代替适配。安装依赖、测试和归档不能顺带安装或启用 profile；实际安装、启用和在线验收须有用户明确授权并单独记录。
- SDK 版本必须精确固定；更新时重新审查原生探测、策略和执行器行为。
- 保留来源与许可证；不要提交本机日志、profile、依赖缓存、密钥或上游安装提取物。
- 不把测试成功描述为完整安全隔离，保持 `enforcement: partial` 的真实边界；不允许 unconfined fallback。

发布前运行源码回归和归档校验，检查 `git diff --check`、文件列表与文档链接。打包步骤见 [发布说明](docs/PUBLISHING.md)。这些指令是维护流程，不代表已经安装、启用、提交或发布。
