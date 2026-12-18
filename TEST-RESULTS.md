# 本机验证记录

## 0.3.0-rc.4 适配与打包前验证 — 2026-12-18

插件基准为 `0.3.0-rc.4`；DSH engines 与 sandbox/dsh-llm peers 精确支持 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4`。独立 runner 的 error/subprocess/win32-process 直接依赖与开发 DSH 依赖固定 rc.4。Cordis 精确名单、schemastery `~3.20.0`、SDK `1.0.1`、Node `^24.22.3 || >=26.13.1`、pnpm `11.28.5` 均保持不变；`lib/` 和组合 patch 未修改，没有 ACL/Low 修改、版本豁免或不受限回退。

### 官方发布物与目标指南

独立审查下载官方 npm rc.3/rc.4 的 sandbox、subprocess、win32-process、error、llm、app-boot、base、pwsh-sandbox、subprocess-local，以及 CLI、agent-preset，共 22 份 tarball；SHA-1/SHA-512 均与 registry dist 元数据一致。每组仅 package.json 的 rc.3 → rc.4 版本文本变化；所有其余发布文件、exports 和实际 base patch 逐字节一致。九个相关包的相同 src / lib JS 文件计数依次为 6/1、4/2、7/1、1/1、13/16、24/2、1/1、2/1、17/4。此静态审查不代替原生或真实 Desktop 验收，也不涵盖所有传递依赖和操作系统组件。

完整 Git tag tree 另行核对：相关执行实现未变化，源码改动仅在 Bash description 与终端卡片。实际目标 rc.4 CLI 的升级索引未提供 v0.3.0-rc.3 或 v0.3.0-rc.4 指南；不借旧 CUA 指南冒充此次迁移依据，已用目标发布物补充审查。

### 当前源码与真实 Host 接口回归

Windows x64，Standalone Node **24.22.3**、pnpm **11.28.5**，所有依赖安装禁用生命周期脚本：

| 组合 | 实际身份 | 结果 |
| --- | --- | --- |
| 主仓完整源码 | rc.4 Host/runner；Cordis 4.2.1，插件 schema 3.20.0，Host LLM schema 3.20.1 | **51 通过、0 失败、0 跳过** |
| 独立 alpha.1 Host | alpha.1 Host；Cordis 4.2.0-alpha.4、Loader/Include/Group 1.2.0-alpha.4；独立 rc.4 runner | **30 通过、0 失败、1 跳过** |
| 独立 rc.1 Host | rc.1 Host；Cordis 4.2.0、Loader/Include/Group 1.2.0；独立 rc.4 runner | **30 通过、0 失败、1 跳过** |
| 独立 rc.2 Host | rc.2 Host；Cordis 4.2.0、Loader/Include/Group 1.2.0；独立 rc.4 runner | **30 通过、0 失败、1 跳过** |
| 独立 rc.3 Host | rc.3 Host；Cordis 4.2.1、Loader/Include/Group 1.2.1；独立 rc.4 runner | **31 通过、0 失败、0 跳过** |
| 独立 rc.4 Host | rc.4 Host；Cordis 4.2.1、Loader/Include/Group 1.2.1；独立 rc.4 runner | **31 通过、0 失败、0 跳过** |

主仓及 rc.3/rc.4 两个夹具显式提供经校验的对应精确 Host base patch，完成真实基础组合回归；alpha.1/rc.1/rc.2 未设置 `DSH_MXC_HOST_BASE_PATCH`，仅该可选项跳过，不能误报失败为跳过。五组均使用本轮新版源码重新创建夹具，不直接移用 rc.3 插件的旧结果。

两层夹具先安装真实 Host 与独立 runner，验证实际依赖后连接 Host peers 并恢复源码 peer 声明。五组均通过 `verify-runtime-resolution.mjs`：真实 `createRuntimeResolution` / `PluginPackages` 的 packageOf 路径与版本属于对应 Host 根；unsupported/unavailable 错误保留 Host HarnessError 身份；服务无探测挂载/释放；清除 Host resolver 环境后的独立新 Node 成功导入 rc.4 runner。此验证不运行原生 PSEC，也不修改 profile。

首次主仓完整回归为 49 通过 / 1 失败，原因是 repository 的发布时龄断言仍限定 rc.3；修正为 21 个精确 rc.4 包身份，并新增旧 rc.3 声明明确拒绝 rc.4 的测试后，最终 51 项全部通过。没有放宽安全策略或跳过失败。外层 MXC 的 pnpm 安装/夹具链接因目录链接 EPERM 失败，经批准对同一命令在宿主重试；仍禁用安装脚本，所有夹具链接位于工作区内。

### rc.4 runner 原生验证

外层受限执行的两组集成在嵌套 PSEC 创建阶段返回 `HRESULT 0x800706D9`，不记为成功；经批准仅对同一命令在宿主重试后，实际目标仍位于 MXC/PSEC 中：

- 文件策略 **7 项通过**：工作区/显式额外目录写入、未授权区外拒绝、read-only 拒绝、跨卷枚举与 quoting、PowerShell 写入/删除、工作区和已有文件 ACL/完整性标签不变、普通非零退出码镜像。完整 runner probe 成功后才执行检查。
- 控制/生命周期 **4 项通过**：原生 fd7 双向/最终数据及桥凭据移除、启动立即退出的 20KB 数据、完整 DWORD 退出码、detached 后代随前台结束回收。

测试只写新建且校验路径的临时树并清理，未修改系统服务、宿主 ACL/Low 标签或 profile；不覆盖 ARM64、其他 Windows、全部背压/取消/崩溃组合或完整 Cargo/Bun/Tauri 构建。`enforcement` 仍为 partial。

### 归档与 Desktop 安装边界

新安装包与源码 ZIP 使用 rc.4 文件名，保留旧归档和标签；归档校验核对源码字节、精确版本及 SHA-256，不自动提交、推送或 npm publish。**本节为打包前验收，不声称已安装**；后续安装 receipt 与在线烟雾结果独立记录。当前实际 Desktop Host 是 **0.3.0-rc.3**；在其上安装 rc.4 插件不等于 rc.4 Desktop 在线验收，也不会自动升级 DSH。

## 0.3.0-rc.3 适配与打包前验证 — 2026-12-17

插件基准为 `0.3.0-rc.3`；DSH engines、sandbox/dsh-llm peers 精确支持 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3`，Cordis peers 为 `4.2.0-alpha.4 || 4.2.0 || 4.2.1`。独立 runner 的 error/subprocess/win32-process 与开发 DSH 依赖固定 rc.3；SDK `1.0.1`、schema 范围 `~3.20.0`、Node 约束和 pnpm 版本不变。`lib/` 与组合 patch 不改写，无 ACL/Low 修改或非受限回退。

### 实际接口与依赖身份回归

Windows x64、Standalone Node **24.22.3**、pnpm **11.28.5**，安装禁用所有生命周期脚本：

| 组合 | 实际 Host 家族与 runner | 结果 |
| --- | --- | --- |
| 主仓完整源码 | Host 和 runner 均 rc.3；Cordis 4.2.1，schema 实际锁定 3.20.0 | **50 通过、0 失败、0 跳过** |
| 独立 alpha.1 Host | Host alpha.1；Cordis 4.2.0-alpha.4，Loader/Include/Group 1.2.0-alpha.4；独立 rc.3 runner | **30 通过、0 失败、1 跳过** |
| 独立 rc.1 Host | Host rc.1；Cordis 4.2.0，Loader/Include/Group 1.2.0；独立 rc.3 runner | **30 通过、0 失败、1 跳过** |
| 独立 rc.2 Host | Host rc.2；Cordis 4.2.0，Loader/Include/Group 1.2.0；独立 rc.3 runner | **30 通过、0 失败、1 跳过** |
| 独立 rc.3 Host | Host rc.3；Cordis 4.2.1，Loader/Include/Group 1.2.1；独立 rc.3 runner | **31 通过、0 失败、0 跳过** |

主仓及 rc.3 夹具通过 `DSH_MXC_HOST_BASE_PATCH` 显式提供已校验的官方 rc.3 base patch，执行真实基础组合回归；其他三个 Host 跳过的仅是这个 rc.3 专属可选测试，不是把失败改成跳过。普通不设置该变量的主仓回归会报告 49 通过 / 1 跳过。公开仓库源码测试不自动读取外部 checkout 或联网下载。

四个夹具分别安装 Host 与 plugin 两层依赖，保存完整清单、临时移除安装清单 peer/dev、验证实际依赖后连接 Host peers 并恢复源码 peer 声明。Host error/sandbox/llm/session 保持各 Host 的版本；plugin 的 error/subprocess/win32-process 保持独立 rc.3 闭包，schema 实际解析为 3.20.1（满足保留范围）。错误实例判断按实际类身份，不因版本字符串相同而假定同一个模块。

四组还分别通过 `verify-runtime-resolution.mjs`：真实 `createRuntimeResolution`/`PluginPackages` 的 packageOf 路径和版本属于对应 Host 根；unsupported/unavailable 错误保留 Host HarnessError 身份；真实服务无探测挂载/释放；清除 DSH/NODE resolver 环境后的独立新 Node 成功导入 runner 并解析其 rc.3 pins。

首次主仓完整回归为 49 通过 / 1 失败：repository 发布时龄断言仍限定 rc.2。修正为仅接受 21 个精确 rc.3 DSH 包身份后，最终 50 项全部通过；未放宽包完整性、DSH 门禁或跳过该失败。

### 原生 runner 实测

本次重新执行新版 rc.3 runner 及其 rc.3 直接依赖，不继承旧版本原生结果。外层受限执行的 integration 和 control-integration 都因嵌套 PSEC 创建失败返回 `HRESULT 0x800706D9`；经批准只对同一命令在宿主重试后，实际目标仍在 MXC/PSEC 内：

- 文件策略 **7 项通过**：工作区/显式额外目录写入、未授权区外写入拒绝、read-only 写入拒绝、跨卷枚举/quoting、PowerShell 写入/删除、工作区与既有文件 ACL/完整性标签不变、目标普通非零退出码镜像。该脚本的完整 runner probe 成功后才执行这些检查。
- 控制与生命周期 **4 项通过**：原生 fd7 双向与最终数据/桥凭据移除、启动立即退出的 20KB 最终数据、完整 DWORD 退出码、detached 后代随前台退出回收。

测试只写新建且有路径校验的临时树并清理，没有修改系统服务、ACL、Low 标签或任何 profile。这些是本机 rc.3 runner 原生验收，不是 rc.3 Desktop 在线验收，也不覆盖大 payload 背压、所有取消/崩溃、ARM64、其他 Windows 或完整 Cargo/Bun/Tauri 构建。`enforcement` 仍为 partial。

### 精确发布源码、归档与部署边界

官方 npm rc.2 → rc.3 的 sandbox/subprocess/win32-process/error/app-boot/base/pwsh-sandbox/subprocess-local/llm 九个包的 src、编译 JS、exports 均相同，实际 base patch 相同；Cordis 4.2.0 → 4.2.1 的发布 src 相同。相邻 rc.2 升级索引四项 Chat/CUA 变化不触及 MXC。精确 API、依赖身份和原生验收仍分开处理。

新安装包与源码 ZIP 使用 rc.3 文件名；保留已有标签、rc.1/rc.2 和更早附件，不自动提交、推送或 npm publish。归档校验器核对源码字节、清单、精确 Host/runner 版本及 SHA-256。

**本节是打包前记录，不声称已安装或在线应用。** 本次实际 GUI 起始 Host 为 **0.3.0-rc.2**；安装到该 desktop profile 的 receipt、实际包版本、fiber 和受限烟雾测试须在安装后单独核实，不能称为 rc.3 Desktop 验收。版本豁免不作为适配修复。

## 历史：0.3.0-rc.2 适配与打包前验证 — 2026-12-15

插件包基准为 `0.3.0-rc.2`；engines、sandbox 与 dsh-llm Host peers 为精确列表 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2`。Host provider 从实际 Host 的 dsh-llm 导入 HarnessError；独立 runner 的 error/subprocess/win32-process 直接依赖及开发 app-boot 固定 rc.2。保留 SDK `1.0.1`、Node `^24.22.3 || >=26.13.1` 与 pnpm `11.28.5`。本节记录打包前源码和原生验证；安装应用状态须另按插件管理器 receipt 与实际 profile 核验，不能由本节推断。

### 实际接口回归

使用 Windows x64、Standalone Node **24.22.3**、pnpm **11.28.5**，全部安装禁用生命周期脚本：

| 组合 | 实际依赖身份 | 结果 |
| --- | --- | --- |
| 主仓完整源码 | Host sandbox/llm/app-boot 与独立 runner 均 rc.2；Cordis 4.2.0 | **48 通过、0 失败、0 跳过** |
| 独立 alpha.1 Host + rc.2 runner | Host error/llm/sandbox/session/app-boot 为 alpha.1；Cordis 4.2.0-alpha.4，Loader/Include/Group 1.2.0-alpha.4 | **29 通过、0 失败、0 跳过** |
| 独立 rc.1 Host + rc.2 runner | 实际 Host 包族为 rc.1；Cordis 4.2.0，Loader/Include/Group 1.2.0 | **29 通过、0 失败、0 跳过** |
| 独立 rc.2 Host + rc.2 runner | 实际 Host 包族为 rc.2；Cordis 4.2.0，Loader/Include/Group 1.2.0 | **29 通过、0 失败、0 跳过** |

三组 Host 和 runner 分属两个物理安装根。prepare 保存完整源码清单，安装时仅暂移除根项目 peer/dev 声明，生产 pins 与 engines 不变；linker 全量验证 Host 依赖和 runner pins 后连接实际 Host peers，并恢复源码 peer 声明（dev 仍不安装）。Host 错误从 llm 导入；当 Host 与 runner 版本不同时，明确验证 unsupported error 不是 runner HarnessError 的实例，且仍保留 Host 的结构化 name/code。测试还覆盖真实服务配置和挂载/卸载、组合补丁、精确版本门禁、逐调用根目录权限、控制桥和独立 runner 导入。

rc.2 夹具还通过 `verify-runtime-resolution.mjs` 的真实 DSH createRuntimeResolution/PluginPackages 验证：LLM/sandbox/Cordis packageOf 的版本和物理路径均属于实际 Host 根；unsupported 与 unavailable 错误拥有 Host HarnessError 身份，真实服务可无探测挂载/释放，清除 Host resolver 环境后的独立新 Node 导入 runner 成功。直接把带 rc.2 开发依赖的源码目录放到当前 rc.1 Host 做同样检查时，验证器正确拒绝其本地 rc.2 LLM 副本；因此本地源码测试不作为打包部署的身份保证。

首次完整回归为 47 通过 / 1 失败，原因是 repository 发布时龄策略测试仍写旧 rc.1 正则。更新为只接受精确 rc.2 包族后完整 48 项通过，没有放宽检查或跳过失败。

初版两层夹具仍将 plugin 自身作为 pnpm 根包，发现 autoInstallPeers=false 不能阻止根项目 peer 声明被作为依赖安装。该布局未作为通过证据；修复临时安装清单/恢复步骤后，在全新夹具中取得上表结果。Windows 目录链接在外层沙箱被明确拒绝，按同一命令审批在宿主创建工作区内部链接并运行测试；没有绕过生产沙箱策略。依赖安装完成并输出 Done 后的残留 pnpm 宿主被收回，不重复安装。

### 原生 runner 验证

外层受限执行中的 probe / integration / control-integration 均在创建 PSEC 时返回 `HRESULT 0x800706D9`；不能记为原生验收成功。经审批仅对各自同一测试命令在宿主重试后，**实际目标仍在 MXC/PSEC 内**：

- 完整 runner `--probe` 退出 0，原生目标实际启动并输出 Node v24.22.3。
- `scripts/integration.mjs` **7 项通过**：工作区与显式额外目录写入、区外拒绝、read-only 拒绝、跨卷目录枚举与参数 quoting、PowerShell 写入/删除、工作区与既有文件 ACL/完整性标签不变、普通非零退出码镜像。
- `scripts/control-integration.mjs` **4 项通过**：原生 fd7 双向/最终数据与桥凭据移除、启动立即退出的 20KB 最终数据、完整 DWORD 退出码、detached 后代随前台生命周期回收。

上述测试使用当前源码的 rc.2 runner 及其 rc.2 直接依赖，在新建临时测试树执行并清理；没有修改系统服务、ACL、Low 标签或任何 profile。源码原生通过不代替打包后的独立安装与 Desktop 在线验收，也不覆盖所有崩溃、取消、其他 Windows/ARM64 或完整 Cargo/Bun/Tauri 构建。enforcement 保持 partial，没有 ACL 或不受限回退。

### 精确发布包与升级指南

rc.1 → 已发布 rc.2 的官方 npm tarball 中，sandbox 6/6、subprocess 4/4、win32-process 7/7、error 1/1、sandbox-local 2/2 相关 src 文件逐字节相同。app-boot 的差异是 CUA 迁移与 profile 启动逻辑，不影响 MXC patch；唯一相邻 CUA bundle retired 指南与本插件无关。离开 rc.2 的指南不是本次目标迁移项。核心策略、runner 与控制代码无需改写；Host 错误导入变化解决跨副本类身份问题。

新版本归档使用 rc.2 文件名，保留旧标签及附件；归档验证检查清单、源码字节、精确版本、Host peers、固定 runner pins 与 SHA-256。实际运行 DSH 仍为 rc.1；新插件保留该 Host 支持，但不能把其安装称为 rc.2 Desktop 验收。

## 历史：已验证公共接口的精确版本列表 — 2026-12-14

本次将 Host 兼容声明限定为 `0.3.0-alpha.1 || 0.3.0-rc.1`，不是整个 0.3 系列。插件包身份仍以 `0.3.0-rc.1` 为基准；该基准属于支持列表，但不再要求 `version` 与整个 `engines.dsh` 表达式字符串相等。sandbox peer 同样使用上述精确列表，Cordis peer 为 `4.2.0-alpha.4 || 4.2.0`。

### 候选版本与接口审查

- 查询 npm 精确发布记录时，0.3 系列只有 `0.3.0-alpha.1` 与 `0.3.0-rc.1`；不将未发布/未验证的 alpha.2、rc.0、rc.2、正式 0.3.0、0.3.1 或 0.4.x 加入声明，也不凭版本大小推断兼容。
- 比较两个精确 GitHub tag：十二个相关文件中十一个字节相同，覆盖 sandbox confine/describe/roots/diagnostics、fd7 控制协议、Win32 exports/FFI/errors、HarnessError 与 Cordis service/registry/fiber；base sandbox 的 id/name 也一致，未发现这些公共接入接口变化。
- Win32 `process.ts` 的 Job flags 从 `KILL_ON_JOB_CLOSE` 变为 `KILL_ON_JOB_CLOSE | BREAKAWAY_OK`，公开签名未变但原生行为不能视为全同。独立 runner 的 error/subprocess/win32-process 直接依赖继续固定 rc.1，以保留自有闭包，不随 alpha Host 切换到旧 Win32 实现。schema 仍为 `~3.20.0`，SDK 仍为 `1.0.1`。
- 兼容矩阵、来源和后续加版本标准见 [COMPATIBILITY.md](docs/COMPATIBILITY.md)。只放宽 engines 不足以完成适配；Host peer、依赖身份、配置校验和执行协议均要实际验证。

### 实际候选回归结果

全部使用 Standalone Node **24.22.3**、pnpm **11.28.5**，禁用安装脚本，不修改 profile：

| 组合 | 实际依赖身份 | 结果 |
| --- | --- | --- |
| 当前 rc.1 完整源码 | sandbox/app-boot `0.3.0-rc.1`，Cordis `4.2.0`，Loader/Include/Group `1.2.0` | **47 通过、0 失败、0 跳过** |
| alpha.1 隔离 Host | sandbox/app-boot `0.3.0-alpha.1`，Cordis `4.2.0-alpha.4`，Loader/Include/Group `1.2.0-alpha.4` | **28 通过、0 失败、0 跳过** |

alpha 测试先在调查夹具通过，再由正式 `prepare-host-fixture.py` 生成新的夹具，以最终声明与正式 Host 兼容测试重新通过。测试明确断言真实 alpha Host 身份，不能用默认解析的稳定 Cordis/Loader 替代；两组合均覆盖真实服务配置校验与挂载/卸载、未知描述和取消、组合补丁、精确门禁、runner 分类、控制桥、逐调用根策略和独立 runner 导入。

初次完整 rc 测试为 46 通过 / 1 失败：新测试错误假定根目录可以直接解析 app-boot 的 Loader peers，报 `ERR_MODULE_NOT_FOUND`。修正为从实际 app-boot 依赖位置解析 Loader/Include/Group 后，两组最终测试如上全部通过；不是忽略或跳过该失败。安装命令已输出 Done 后的残留 pnpm 宿主被回收，不重复安装；最终以实际包身份和测试结果确认。

### 原生、在线与发布边界

- 原始已安装 rc.1 包在 Desktop 重启后已确认 `sandbox-mxc` active、默认 sandbox disabled；当前 workspace-write 烟雾测试的工作区读写、区外写入拒绝、区外文件未创建及工作区 ACL 不变通过，测试目录已清理，未请求完全权限。这是原始 rc.1 部署证据，不代表全部 native fd7/Job 集成通过。
- alpha.1 只完成公共接口/桥/策略/导入回归，**未执行原生 PSEC 或真实 alpha Desktop 在线验收**；不继承 rc.1 的在线结果。精确列表是上述验证层次的声明，不承诺所有原生场景。
- 本次新候选未安装到当前 profile，也不授予版本豁免、不改变权限、不修改 ACL、不引入非受限回退。
- 现有 `v0.3.0-rc.1` 标签、原 `dist/` 的单版本安装包与源码 ZIP 保留。新工作区候选输出 `dist/compatibility/`，由归档校验器检查清单、源码字节、精确列表、固定 runner 依赖和 SHA-256；不等于原标签内容，不自动提交、移动标签或推送。

以下章节保留先前单版本适配和原生失败的历史记录，不被当前接口回归结果改写。

## 历史：0.3.0-rc.1 单版本适配 — 2026-12-14

当前插件满足 `version === engines.dsh === 0.3.0-rc.1`。所有 DSH peer、独立 runner 直接依赖和 app-boot 开发依赖均固定到同号版本；Cordis 为 `~4.2.0`，schemastery 为 `~3.20.0`，Microsoft MXC SDK 保持 `1.0.1`。Node requirement 与目标 DSH 发布包一致：`^24.22.3 || >=26.13.1`。

### 精确目标审查

- 使用 [DSH 发布 tag](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.3.0-rc.1) 的源码与 npm 精确版本发布清单，不用当前旧 Desktop 代替目标。目标 tree 为 `bb6cdc38265d7e445b9ae6e18ff025cc918a9b87`。
- 新版保留 `confine`、逐调用 `workspaceRoot` / `additionalWritableRoots`、fd7 控制协议和 runner 使用的 Win32 导出；无需修改 `lib/` 核心执行代码。`writeBytes` 属于 filesystem provider，不是 MXC provider 的方法。
- 新增 `describe()` 继承基类的未知状态和取消检查，不启动探测，也不把 MXC 伪报成内置 `windows-acl`。
- 新版 base bundle 仍使用 `sandbox` / `@deepseek-ai/dsh-sandbox-local`。现有 disable + insert 补丁保留，权限、审批和额外授权不被改写。
- 核对 rc.5 起点至目标的相关升级指南：bundle row package selection、Cordis emit 聚合错误、工作树归档和 working-directory-context；MXC 无需额外接管这些 Host 功能，也不自动扩大工作树外写权限。

### 实际源码回归

使用官方 SHA-256 校验通过的 Standalone Node **24.22.3**、pnpm **11.28.5** 和仓库实际安装的 **0.3.0-rc.1** 依赖执行标准 Node test：**41 通过、0 失败、0 跳过**。

新增回归包括：真实 Cordis 4.2 配置校验、service 挂载和卸载；只接受精确目标并拒绝旧 rc.5、后续 rc 和稳定版；目标 Cordis / schema 身份；无探测的 `describe()` 和取消；切换 workspace 及工作树外 Git 元数据显式授权不泄漏到后续调用。原有 fd7 桥、最终数据、全 DWORD 退出码、策略和独立 runner 导入测试继续通过。控制桥源码测试不等于原生 PSEC 验收。

安装禁用全部 lifecycle/build scripts。首次安装因无 TTY 的 modules 重建确认而中止；随后在当前仓库以 CI 非交互模式安装，pnpm 输出完成并生成新版锁文件，实际依赖验证和回归通过。安装命令宿主未自行退出，完成后已回收，不将回收产生的中断当作依赖解析失败。

### 原生探测与部署边界

本次原生验收**未通过**，不能继承旧 rc.5/local.5 原生结果：

1. 当前 `workspace-write` 会话的外层 MXC 执行器无法创建 PSEC，返回 `HRESULT 0x800706D9`；工具明确报告命令未执行。因此这次不是新版 runner 的实际探测结果。
2. 经审批在外层沙箱之外重试同一命令后，新版 runner 在 `mkdtemp` 创建宿主临时目录时返回 `EPERM` / 127，尚未启动原生目标。没有修改临时目录 ACL、系统服务或选择不受限目标来掩盖错误。
3. 未执行新版原生文件策略、fd7/Job 集成、peer-free 安装后的原生验收、真实新版 Desktop 在线激活、GitHub 安装或 Cargo/Bun/Tauri 完整构建。需要在可创建私有临时目录且能启动 PSEC 的正常宿主上按 [README](README.md) 分别验收。

当前 Desktop/profile 不因本次源码适配而升级或重新安装。无版本豁免、无 ACL/Low 修改、无非受限回退；`enforcement` 保持 `partial`。

### 发布归档

本版本安装包为 `dsh-sandbox-mxc-0.3.0-rc.1.tgz`，源码归档为 `dsh-sandbox-mxc-0.3.0-rc.1-source.zip`。归档校验器要求源码字节、清单、路径安全、同号 DSH pins、Node / Cordis / schema 约束和独立 runner 直接依赖闭包一致；其输出提供实际 SHA-256，不在归档内嵌入自身哈希。发布步骤见 [发布说明](docs/PUBLISHING.md)。打包不等于原生或在线验收，不会提交、创建 tag、推送远程或安装 profile。

以下记录属于旧版本历史，不作为当前版本通过证据。

## 0.2.2-rc.5 版本同号调整 — 2026-11-19

当前源码包版本改为 `0.2.2-rc.5`，与 `engines.dsh` 的精确适配版本一致；此前的 `0.2.0-local.5` 及其原生验收记录保留在下面的历史章节。此调整不修改 `lib/` 运行时代码、DSH 依赖、锁文件或 Microsoft MXC SDK `1.0.1`。

- 在当前 `workspace-write` 会话中使用 Standalone Node `24.21.0` 运行标准 Node test：**36 通过、0 失败、0 跳过**。
- bundle 和兼容性测试增加 `version === engines.dsh === 0.2.2-rc.5` 约束；归档验证器同样要求插件版本与适配 DSH 版本一致。
- 新版归档名称为 `dsh-sandbox-mxc-0.2.2-rc.5.tgz` 和 `dsh-sandbox-mxc-0.2.2-rc.5-source.zip`，由发布脚本检查清单、版本、路径和源码字节。
- 此次未重新执行原生 MXC/PSEC 集成测试、GitHub 安装或新命名版本的 Desktop 在线安装验收，不把历史 local.5 结果改写为新包的独立验收结果。
- 当前已安装的 Desktop 插件不因源码版本调整而自动改变；旧命名的本地 `v0.2.0-local.5` tag 移除，新发行标签使用 `v0.2.2-rc.5`；旧提交和验证记录不改写，远程发布另行执行。

## 历史：local.5 / DSH rc.5 适配 — 2026-11-19

插件：`0.2.0-local.5`。目标 DSH：精确 `0.2.2-rc.5`。验证环境：Windows x64、Standalone Node `24.21.0`、实际 Desktop Electron `44.7.0` / 内嵌 Node `24.21.0`、MXC SDK `1.0.1`。本节与下面的 local.4 / rc.3 历史记录分开，不继承旧版通过结论。

### 适配范围

- 更新 engine、sandbox peer、error/subprocess/win32-process 直接依赖及 app-boot 开发依赖到 rc.5，由 pnpm 重新生成锁文件；保留 SDK `1.0.1`。
- rc.3 与实际 rc.5 的 sandbox、error、subprocess、win32-process、app-boot 五包共 39 个实现源码逐字节一致；未发现需要修改核心执行逻辑的接口变化。
- `lib/` 的 provider、runner、策略和控制桥保持不变。独立 runner 的直接依赖闭包没有退回仅声明 Host peers。
- 不扩大兼容版本范围、不授予 DSH 版本豁免、不修改 profile 或会话默认权限。
- pnpm 11 新生成的 `pnpm-workspace.yaml` 仅列出本次 21 个精确 rc.5 DSH 包的发布时龄例外，随源码 ZIP 保存；这不是 DSH 版本豁免，也不关闭包完整性校验或普遍放行新依赖。

### 源码回归：36 项通过

使用仓库实际安装的 rc.5 依赖运行标准 Node test：**36 通过、0 失败、0 跳过**。

包括原有策略、provider、bundle、控制桥和独立导入测试，并增加：

- rc.5 版本门禁接受新版，拒绝 rc.1、rc.3、rc.4、未经验证的 rc.6 和稳定版 0.2.2。
- 旧 local.4 的 rc.3 engine 在 rc.5 下明确被拒绝，不能悄悄豁免。
- 锁文件中所有 DSH 包身份均为 rc.5，实际接口包和独立 runner 的直接依赖版本一致。
- 源码归档保留 pnpm 发布时龄策略，例外仅允许精确 rc.5 包身份。

源码回归不是原生容器验收。`pnpm test` 是复现入口。

### 独立候选包：关闭自动 Host peers 后通过

在干净的系统盘临时目录，仅声明本次候选 `.tgz`，安装禁用构建脚本和自动 peers。明确确认从插件位置不能解析 `@deepseek-ai/cordis` 和 `@deepseek-ai/dsh-sandbox`，但：

1. runner 导入成功。
2. 清除 Host resolver/loader 环境后，Standalone Node 完整 `runner --probe` 退出 0。
3. 实际 Desktop Electron（`ELECTRON_RUN_AS_NODE=1`）完整 `runner --probe` 退出 0。

不是仅运行 SDK raw probe；原生目标实际启动。最终发布包和源码 ZIP还由归档验证器检查清单、固定依赖、源码字节和路径安全，SHA-256 由 `verify:release` 输出，不在归档内部重复嵌入自身哈希。

### Desktop Electron + 独立候选包原生文件策略：7 项通过

使用候选包的 runner，在新建临时工作区运行目标，结果：

| 验证 | 结果 |
| --- | --- |
| 工作区与本次显式授权额外目录写入 | 通过 |
| 未授权区外写入 | 被拒绝，目标未创建 |
| read-only 工作区和额外目录写入 | 被拒绝 |
| 跨卷目录枚举及空格/尾反斜杠参数 | 通过 |
| PowerShell 写入和 Remove-Item 清理 | 通过 |
| 工作区与既有文件 ACL/完整性标签前后比较 | 完全不变 |
| 普通非零退出码 42 镜像 | 通过 |

### Desktop Electron + 独立候选包原生控制/生命周期：4 项通过

- 原生 fd7 双向通信、最终数据完整保留与桥凭据移除。
- 启动后立即输出 20KB 控制数据并退出，字节完整收到。
- 完整 DWORD `0xf1234567` 退出码镜像。
- detached 子进程随前台目标结束被回收。

两组原生测试宿主在完全权限下运行，**实际测试目标仍在 MXC/PSEC 中**。测试仅写入独立临时工作区，不改 ACL、系统服务或 profile。

### 本次发现的依赖位置边界

新依赖在非系统卷的全局 pnpm store 位置执行时，原生执行器创建 PSEC 失败：`CreateProcessSecurityEnvironment failed (HRESULT = 0x80070005)`；runner 返回 127，目标未成功启动，保持拒绝执行。相同宿主和新建临时工作目录下，旧已安装 local.4 探测成功；同一 local.5 候选包独立安装到系统盘临时目录后，Node/Electron 探测及上述 11 项原生测试全部成功。

只读比较确认新旧 runner/策略/控制桥及 SDK x64 的 14 个二进制文件逐字节相同，执行器均有有效 Microsoft 签名；依赖目录的继承权限不同。**这支持依赖部署位置/权限是调查方向，但未证明某条权限项的因果，不能宣称任意位置都兼容。** 本次没有修复这些目录权限、复制执行器绕过限制、开启 ACL augmentation 或进行未授权重试。不要把源码目录中失败的原生测试改记为通过；这里的原生通过结论只属于上述独立候选包部署组合。

### 上线与安全边界

- 未安装或启用到实际 Desktop profile；在线 fiber、bundle 应用状态及新会话中的受限命令仍须安装后单独验收。候选包成功不等于当前 GUI 已启用 MXC。
- 未验证宿主/runner 崩溃、所有取消组合、其他 Windows/ARM64、其他 DSH 版本或真实 Cargo/Bun/Tauri 完整构建。
- 保持 `enforcement: partial`；不保证机密读取隔离、硬链接别名安全或网络隔离。
- 目标执行后的 drain/Job/temp 清理失败不能证明目标未执行，有副作用命令不能自动重跑。
- 不恢复历史 Low 标签；移除本 bundle 后默认 ACL 后端可能再次写标签。

## 历史：local.4 Desktop runner 修复

日期：2026-11-16（Asia/Shanghai）。插件：`0.2.0-local.4`，目标宿主：`DSH 0.2.2-rc.3`。

## 本次实际故障与根因

local.3 在真实 Desktop 中已激活，默认 ACL backend 已禁用，但受限命令无法启动。原 provider 把退出1标记为原生能力不满足；Windows服务与SDK原始探测实际正常。

通过同一已安装 runner 的独立 Node 与 Desktop Electron 功能探测，真实复现：

```text
ERR_MODULE_NOT_FOUND: Cannot find package '@deepseek-ai/dsh-error'
imported from .../@deepseek-ai/dsh-win32-process/lib/index.js
```

Desktop宿主能解析Host peers，但新启动的runner子进程不能继承该解析器。local.3把dsh-error只列为peer，普通pnpm测试又默认自动安装peers，因而掩盖了实际部署缺口。SDK raw probe不导入Win32 runner模块，只证明PSEC能力，不能证明执行链路。

## 修复

- `@deepseek-ai/dsh-error@0.2.2-rc.3` 从Host peer改为**直接运行依赖**，闭合runner的真实依赖链。
- subprocess/control只用node:net，Win32模块其他运行依赖lazy-require/koffi已经是直接依赖；不额外复制Cordis/sandbox/http-proxy宿主服务。
- 原生能力明确不满足使用探测专用退出码78；普通退出1（例如导入失败）改报探测启动失败，仍fail-closed。
- 不修改Electron/Node执行路径或启动环境，不引入未被根因支持的nodePath配置，不更换SDK。
- 保持无ACL/Low标签操作、无ACL回退、无自动完全权限回退；extra roots权限、fd7协议与Job回收行为不变，enforcement仍partial。

## 环境

- DSH：实际安装的rc.3。
- Standalone Node：24.21.0，Windows x64。
- Desktop Electron：44.7.0，内嵌Node24.21.0，Windows x64。
- MXC SDK：1.0.1。
- 验证命令宿主按用户明确授权使用完全权限，以排除外层受限启动的影响；**真正的文件/控制测试目标仍在原生MXC内**。
- 未修改系统服务、ACL配置、会话默认权限或历史标签；依赖安装全部禁用构建脚本。

## 发布前验证结果

### 29项源码回归：全部通过

在标准Node test隔离模式运行，29通过、0失败、0跳过。

包括既有26项策略/provider/bundle/控制桥回归，以及：

1. 直接依赖闭包必须包含dsh-error/subprocess/win32-process的rc.3固定版本。
2. 清除NODE_OPTIONS、NODE_PATH、TSX_及DSH_环境后，独立Node子进程仍能仅导入runner，不使用Host解析器。
3. 普通启动退出1不再误标为原生能力不满足；原生拒绝78与其他异常均拒绝执行。

原始回归输出保留在维护者本机验证材料中，不随本仓库发布。可用 `pnpm test` 在当前源码复现回归。

### 禁用自动peers的真实候选包：通过

独立测试目录仅声明候选tgz，安装使用`--ignore-scripts --config.auto-install-peers=false`。确认从插件位置不能解析Cordis/sandbox两个Host peers，但：

- runner导入成功。
- Standalone Node执行完整`runner --probe`退出0。
- 实际Desktop Electron（ELECTRON_RUN_AS_NODE=1）执行完整`runner --probe`退出0。

不是仅检查清单或 SDK rawprobe。原始候选包报告保留在维护者本机，不随本仓库发布；该历史报告不等于当前新打包文件已经完成相同部署验收。

### 实际Desktop Electron原生文件策略：7项通过

使用实际Electron作为脚本宿主，运行原生runner和容器目标：

| 验证 | 结果 |
| --- | --- |
| 工作区及本次显式授权额外缓存目录写入 | 通过 |
| 工作区外未授权写入 | 被拒绝，目标未创建 |
| read-only工作区及额外目录写入 | 被拒绝 |
| 跨卷目录枚举及空格/尾反斜杠参数 | 通过 |
| PowerShell写入及Remove-Item清理 | 通过 |
| 工作区及既有文件icacls前后比较 | 完全不变 |
| 普通非零退出码42镜像 | 通过 |

原始文件测试输出保留在维护者本机，不随本仓库发布。源码复现入口：`pnpm run test:integration`；需要满足 README 中的宿主、挂载卷和 PowerShell 前提。

### 实际Desktop Electron原生控制/生命周期：4项通过

- fd7双向ping/pong、最终字节保留、桥凭据移除。
- 目标启动立即写20KB控制数据并退出，字节完整收到。
- 完整DWORD `0xf1234567` 镜像。
- detached子进程随前台结束回收。

原始控制测试输出保留在维护者本机，不随本仓库发布。源码复现入口：`pnpm run test:control`。

## 发布与上线验证边界

本记录描述正式打包前验证；通过插件管理器更新后的实际fiber状态、是否需要重启及当前会话命令结果，应另行检查，不能用候选包测试冒充在线激活成功。

- 未在真实Cargo/Bun/Tauri项目中构建，不能据此保证所有DLL/安装器兼容。
- 未验证其他DSH/Windows/ARM64版本。
- 不宣称绝对读取隔离、硬链接别名安全、网络隔离或full enforcement。
- 目标执行后的控制drain/Job/temp清理错误不证明目标未执行，有副作用命令不能据此自动重复。
- MXC不恢复遗留Low标签；移除bundle恢复旧ACL后端后，后续workspace-write可能再次写标签。

## 历史

local.2的rc.1测试、local.3的独立Node测试记录保留在旧归档中。local.3后来在真实profile中暴露缺失peer，不能继续把其独立测试当作Desktop可用性的证明。local.4补齐关闭自动peers及实际Electron执行场景。
