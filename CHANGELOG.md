# 版本记录

## 0.3.0-rc.1 — 未发布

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
- `local.2`：针对 DSH rc.1 的早期检查点，不适用于后续 rc.3、rc.5 或当前 `0.3.0-rc.1`。

历史安装包和本机审查材料保留在仓库之外，不纳入本仓库公开历史。
