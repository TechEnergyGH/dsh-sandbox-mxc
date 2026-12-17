# 贡献说明

这是面向 Windows 的实验性插件。插件适配基准为 `0.3.0-rc.3`，且必须属于受支持列表；当前 `engines.dsh` 与 sandbox/dsh-llm peers 为精确 union `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3`，Cordis peer 为 `4.2.0-alpha.4 || 4.2.0 || 4.2.1`。独立 runner 的 error/subprocess/win32-process 直接依赖及开发依赖固定 rc.3，Host 的 `HarnessError` 则由实际 dsh-llm peer 提供；schemastery 使用 `~3.20.0`，Microsoft MXC SDK 固定 `1.0.1`。`lib/` 是直接维护的 JavaScript 源码，无额外编译步骤。准确矩阵见 [兼容性声明](docs/COMPATIBILITY.md)；历史验收不能移作其他 Host 或新插件版本的通过证据。

## 开发

要求 Windows、Node.js `^24.22.3 || >=26.13.1` 和 pnpm `11.28.5`。GitHub CI 分别使用 Node `24.22.3`、`26.13.1`；它只运行源码回归和归档校验，不保证 runner 具备原生 PSEC 能力。

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```

真实精确 Host 接口夹具的复现入口（rc.3 示例；alpha.1 / rc.1 / rc.2 分别重建）：

```powershell
python scripts/prepare-host-fixture.py --host-version 0.3.0-rc.3 --output-dir .compatibility/rc3-host
# 按输出 next 命令依次安装 Host/plugin 两层依赖并运行测试。
```

输出目录必须不存在；Host 层保留真实精确 Host 依赖族，plugin 层保留固定 rc.3 runner 依赖，不能用单层依赖解析掩盖跨版本 error 身份问题。rc.3 Host 实际使用 Cordis 4.2.1 与 Loader/Include/Group 1.2.1。夹具只运行接口、桥、策略与导入回归，不是原生或 Desktop 验收。主仓库 `pnpm test` 继续运行完整源码回归，最新通过数量只以测试记录为准。

不能仅凭 `autoInstallPeers=false` 认定根包 peers 未安装。准备脚本保存完整源码清单，并在夹具安装阶段临时去掉 peer/dev；链接脚本验证两层依赖后恢复原始 peer 声明，再执行测试。生产 pins 与 engines 始终保留；该安装夹具不是正式插件包，不得省略链接 / 恢复步骤。

安装脚本默认禁用；需要新增依赖构建时先审查具体包和脚本，不要全局打开脚本执行。新版实际通过、失败、跳过和未验证范围只以 [测试记录](TEST-RESULTS.md) 为准，不把文档更新或 CI 配置作为测试成功证明。

原生测试见 [README](README.md)；执行前确认测试宿主是正常终端，而非另一个受限 MXC 容器。每个精确版本都须重新检查独立 runner 的直接依赖闭包、Node/Electron 原生执行和真实 Desktop 在线激活。

## 提交要求

- 小范围修改，附上复现和精确目标版本；测试结果引用 [测试记录](TEST-RESULTS.md)，清楚区分通过、跳过及未验证。
- provider/策略变更补充 `tests/` 回归；控制桥/Job 变更还需原生集成验证。
- 不修改宿主 ACL、不新增 Low 标签、不自动回退或裁剪权限策略。这些是核心约束。
- 不直接扩大 DSH peer/engine 范围；先核对新版本实际 API、runner 依赖及部署行为，再逐项添加经过测试的精确版本。插件版本跟随适配基准而非 engines 表达式；不能移用别的 Host 原生验收或把宽范围当成验证。
- `describe()` 的状态报告不能伪报为 `windows-acl`；未知时应保持未知，不为展示启动探测或改变权限。`writeBytes` 属于文件系统服务，不是 MXC `SandboxProvider` 的方法。
- 不以版本豁免代替适配。安装依赖、测试和归档不能顺带安装或启用 profile；实际安装、启用和在线验收须有用户明确授权并单独记录。
- SDK 版本必须精确固定；更新时重新审查原生探测、策略和执行器行为。
- 保留来源与许可证；不要提交本机日志、profile、依赖缓存、密钥或上游安装提取物。
- 不把测试成功描述为完整安全隔离，保持 `enforcement: partial` 的真实边界；不允许 unconfined fallback。

发布前运行源码回归和归档校验，检查 `git diff --check`、文件列表与文档链接。打包步骤见 [发布说明](docs/PUBLISHING.md)。这些指令是维护流程，不代表已经安装、启用、提交或发布。
