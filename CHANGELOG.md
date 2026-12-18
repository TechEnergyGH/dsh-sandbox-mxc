# 版本记录

## 0.3.0-rc.4 — 本地适配

- 插件基准版本为 `0.3.0-rc.4`；DSH engines 与 sandbox/dsh-llm peers 精确支持 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4`，Cordis peers 保持 `4.2.0-alpha.4 || 4.2.0 || 4.2.1`。未列入的 rc.5、稳定版或未来补丁仍不放行。
- 独立 runner 的 error/subprocess/win32-process 直接依赖及开发 DSH 依赖固定 rc.4；rc.4 Host 使用 Cordis `4.2.1` 和 Loader/Include/Group `1.2.1`。schemastery `~3.20.0`、SDK `1.0.1`、Node 和 pnpm 约束不变；Host 错误类身份仍来自实际 dsh-llm peer。
- 完整官方 Git 树比较确认 rc.3 → rc.4 的相关 sandbox/subprocess/win32-process/llm/app-boot 实现无变化；变化仅涉及 Bash description 和终端卡片 source，不触及 MXC 接口与安全边界。npm 发布包核验结果另见 [测试记录](TEST-RESULTS.md)，不把 Git 比较当作原生验收。
- 五组精确 Host 夹具继续分离 Host 与固定 rc.4 runner 闭包；可选 base patch 测试可针对任一受支持精确 Host。回归计数、原生与安装结果仅引用 [测试记录](TEST-RESULTS.md)，不沿用旧版证据。实际当前 GUI Host 为 rc.3，rc.4 Desktop 尚未验证。
- 新包文件名为 `dist/compatibility/dsh-sandbox-mxc-0.3.0-rc.4.tgz` 和对应 `-source.zip`；保留旧 changelog、tag 和附件，不覆盖、不移动、不执行 npm publish。打包、安装/启用和发布分别执行，安装/启用仍须明确授权。

## 0.3.0-rc.3 — 本地适配

- 插件基准版本为 `0.3.0-rc.3`；DSH engines 与 sandbox/dsh-llm peers 精确支持 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3`，Cordis peers 为 `4.2.0-alpha.4 || 4.2.0 || 4.2.1`。不放行其他 prerelease、稳定版或未来补丁。
- 独立 runner 的 error/subprocess/win32-process 直接依赖及开发依赖固定 rc.3；rc.3 Host 使用 Cordis `4.2.1` 和 Loader/Include/Group `1.2.1`。schemastery `~3.20.0`、SDK `1.0.1`、Node 约束不变；Host 错误类身份仍来自实际 dsh-llm peer。
- rc.2 → rc.3 官方 sandbox/subprocess/win32-process/error/app-boot/base/pwsh-sandbox/subprocess-local/llm 九个相关包的 src、编译 JS 与 exports 相同，实际 base patch 也相同。相邻升级索引四项 Chat/CUA 变化不触及 MXC；本次不改写 runtime、安全边界或 provider patch。
- 四组精确 Host 夹具仍分离 Host 与固定 runner 闭包；适配前旧插件的 48 项基线和 31 项 rc.3 专项检查不移作新插件验收。最新回归、原生及在线结果只引用 [测试记录](TEST-RESULTS.md)。实际 GUI 起始 Host 为 rc.2，不能称为 rc.3 Desktop 已验收。
- 新包输出 `dist/compatibility/dsh-sandbox-mxc-0.3.0-rc.3.tgz`；保留旧标签和 rc.1 / rc.2 等历史附件，不覆盖、不移动、不执行 npm publish。安装/启用须明确授权，与打包及发布分开执行。

## 0.3.0-rc.2 — 本地适配

- 插件适配基准更新为 `0.3.0-rc.2`；DSH engines 与 sandbox Host peer 精确支持 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2`，Cordis 精确名单仍为 `4.2.0-alpha.4 || 4.2.0`。不放行未验证的其他 prerelease、稳定版或未来补丁。
- 独立 runner 的 error/subprocess/win32-process 直接依赖及开发 app-boot 固定 rc.2。Host provider 的 `HarnessError` 改从实际 Host dsh-llm peer 导入，避免独立 runner 的 error 副本影响同进程结构化错误身份。
- rc.1 → 已发布 rc.2 的官方 sandbox/subprocess/win32-process/error 相关源码分别 6/4/7/1 个文件完全一致；app-boot 的 CUA 迁移与本插件无关，不需重写 runner/control/policy 或组合 patch。源码比较不等于原生验收。
- 精确 Host 夹具改为 Host/plugin 两层依赖，保留各 Host 真实依赖族与固定 rc.2 runner 闭包；最新回归、原生与在线结果仅引用 [测试记录](TEST-RESULTS.md)，不继承旧版 47 项 / alpha.1 28 项或旧 Desktop 验收。
- 本次本地适配包输出 `dist/compatibility/dsh-sandbox-mxc-0.3.0-rc.2.tgz`。不移动已有 rc.1 标签、不覆盖旧附件、不执行 npm publish；本地安装和启用由明确授权的插件管理操作单独完成。

## 历史：rc.1 双 Host 兼容性候选

- 插件基准版本仍为 `0.3.0-rc.1`；`engines.dsh` 与 sandbox peer 仅声明精确 union `0.3.0-alpha.1 || 0.3.0-rc.1`，Cordis peer 仅声明 `4.2.0-alpha.4 || 4.2.0`。不放行未经验证的 alpha.2、rc.2、稳定版或未来补丁版本。
- 独立 runner 的 DSH 直接依赖与开发 app-boot 仍固定为 `0.3.0-rc.1`；schema、SDK 与 Node 约束不变。包版本等于适配基准且属于受支持列表，不再与整个 engines 表达式做字符串相等比较。
- 已验证 alpha.1 的真实 Host 依赖接口；rc.1 原有回归及 Desktop 烟雾验证保留。候选完整结果以 [测试记录](TEST-RESULTS.md) 为准，alpha.1 未做原生或在线验收。
- 公共 API 审查不能推出原生行为全同：Win32 Job 创建 flags 有变化；固定 runner 的 rc.1 依赖闭包不随 Host alpha 实现切换。详细矩阵见 [兼容性声明](docs/COMPATIBILITY.md)。
- 新夹具与候选归档分别写入 `.compatibility/` 与 `dist/compatibility/`；保留旧 tag 与原 `dist/` 附件，不移动 tag，不自动提交、推送、安装或启用。

## 0.3.0-rc.1 — 原始单版本基准

- 将适配目标与插件身份更新为 `version === engines.dsh === 0.3.0-rc.1`；全部 DSH pins 同号，Cordis `~4.2.0`、schemastery `~3.20.0`，Microsoft MXC SDK 保持 `1.0.1`。
- Node.js requirement 更新为 `^24.22.3 || >=26.13.1`；Windows 源码回归 CI 使用 Node `24.22.3` / `26.13.1` 矩阵，保留锁文件安装及 `--ignore-scripts` 策略。
- 更新当前使用、归档与 tag 指令；保留 rc.5 / local.5 及更早历史，不把历史原生验收视为新版通过。新版实际测试结果和未通过的原生验收边界以 [TEST-RESULTS.md](TEST-RESULTS.md) 为准。
- 说明新增 `describe()` 不能伪报 `windows-acl`；`writeBytes` 属于文件系统服务，不是 MXC provider 方法。
- 保持无宿主 ACL/Low 修改、无 unconfined fallback、`enforcement: partial`；不自动更改 profile。文档和 CI 更新不代表已经安装、启用、提交或发布。

## 历史未发布整理

- 整理独立 GitHub 仓库的文档、忽略规则、源码回归 CI 和发布校验流程。
- 此整理不修改运行时源码、插件身份或已安装的 profile。
- 修复 Windows CI 临时目录使用 8.3 短路径时的 provider 测试夹具：创建后转为真实物理路径，保留额外可写目录的严格授权校验。

## 0.2.2-rc.5 — 2026-11-19

- 插件版本号改为与精确适配的 DSH 版本相同：`version === engines.dsh === 0.2.2-rc.5`，不再使用独立的 `0.2.0-local.*` 当前版本编号。
- 更新当前版本、归档名称与安装/tag 示例，并在源码回归和发布归档校验中约束版本同号。
- 移除旧命名的本地 `v0.2.0-local.5` tag，发行标签改用 `v0.2.2-rc.5`；此前 `0.2.0-local.5` 的提交和验证记录仍保留，不重写提交历史。
- 此次为版本元数据与说明调整，运行时代码、DSH 依赖及 SDK `1.0.1` 不变；新命名版本的实际验证范围见 [TEST-RESULTS.md](TEST-RESULTS.md)。

## 0.2.0-local.5 — 2026-11-19

- 将目标 DSH 更新为 `0.2.2-rc.5`，同步固定 engine、DSH peer、独立 runner 直接依赖及开发依赖；保留 Microsoft MXC SDK `1.0.1`。
- 适配审查确认 sandbox、error、subprocess、win32-process、app-boot 五个核心包共 39 个实现源文件与 rc.3 逐字节一致；不以此替代原生或部署验证。
- 不自动安装或启用 profile，不授予版本豁免；运行时无 ACL/Low 修改、无降级及自动完全权限回退的边界不变。
- 当时的源码回归、独立候选包 Node/Electron 原生探测、文件策略及控制/生命周期结果见 [TEST-RESULTS.md](TEST-RESULTS.md)；该记录还保留非系统卷全局依赖位置的 PSEC 创建失败及未上线边界，不将历史候选包验收视作当前版本或 Desktop 已启用。
- 保留仅针对 21 个精确 rc.5 DSH 包的 pnpm 发布时龄策略及其源码归档校验；不关闭包完整性校验或 DSH 兼容性门禁。

## 0.2.0-local.4 — 2026-11-16

- 将 runner 所需 `@deepseek-ai/dsh-error@0.2.2-rc.3` 声明为直接依赖，修复 Desktop 不自动安装 Host peers 时的独立 runner 导入失败。
- 用专用探测退出 `78` 表示原生能力不满足，普通退出 `1` 不再误报缺少 PSEC。
- 保留 SDK `1.0.1`、DSH `0.2.2-rc.3` 固定版本，无 ACL/Low 修改、无降级或自动完全权限回退。
- 验证记录及未覆盖场景见 [TEST-RESULTS.md](TEST-RESULTS.md)。

## 历史实验版本

- `local.3`：适配 DSH rc.3，但独立 Node 测试未发现真实 Desktop 的 runner 依赖缺口，不应作为 Desktop 可用证明。
- `local.2`：针对 DSH rc.1 的早期检查点，不适用于后续 rc.3、rc.5 或当前 `0.3.0-rc.3`。

历史安装包和本机审查材料保留在仓库之外，不纳入本仓库公开历史。
