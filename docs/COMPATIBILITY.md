# 精确兼容性声明与验证边界

## 声明原则

插件 `version` 使用适配基准 `0.3.0-rc.4`，且该基准属于受支持列表。包版本不与整个 `engines.dsh` 表达式比较字符串相等。当前声明五个精确 DSH Host 版本；接口、原生和在线验证分别记录，不因声明扩大而合并验收层次：

```json
{
  "version": "0.3.0-rc.4",
  "engines": { "dsh": "0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4" },
  "peerDependencies": {
    "@deepseek-ai/dsh-sandbox": "0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4",
    "@deepseek-ai/dsh-llm": "0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4",
    "@deepseek-ai/cordis": "4.2.0-alpha.4 || 4.2.0 || 4.2.1"
  }
}
```

这些是逐项精确枚举，不是 `^0.3.0-alpha.1`、`>=0.3.0-alpha.1 <0.4.0` 或整个 0.3 系列的承诺。DSH 会用 `engines.dsh` 决定 Host 版本门禁；版本豁免不是兼容修复。

## 精确 Host 矩阵与验收边界

| DSH Host | 实际 Cordis | 实际 Loader / Include / Group | 公共接口验证 | 原生 / 在线边界 |
| --- | --- | --- | --- | --- |
| `0.3.0-alpha.1` | `4.2.0-alpha.4` | `1.2.0-alpha.4` | 新 rc.4 插件使用新的两层夹具；当前与历史结果见测试记录 | 历史 alpha 验收仅为接口层；新插件原生 / 在线结果单独记录 |
| `0.3.0-rc.1` | `4.2.0` | `1.2.0` | 新 rc.4 插件使用新的两层夹具；当前与历史结果见测试记录 | 原 rc.1 插件 Desktop 烟雾验证是历史证据，不自动成为新插件验收 |
| `0.3.0-rc.2` | `4.2.0` | `1.2.0` | 使用实际 rc.2 Host 与固定 rc.4 runner 的两层夹具；结果见测试记录 | 原生与在线结果须按精确组合单独记录 |
| `0.3.0-rc.3` | `4.2.1` | `1.2.1` | 使用实际 rc.3 Host 与固定 rc.4 runner 的两层夹具；结果见测试记录 | 本次实际 GUI Host 为 rc.3；安装与在线结果见测试记录，不代表 rc.4 Desktop 验收 |
| `0.3.0-rc.4` | `4.2.1` | `1.2.1` | 官方发布包 / 接口已审查；新 rc.4 插件夹具结果见测试记录 | rc.4 Desktop 尚未验证；原生 runner 与在线激活分别记录，不沿用旧版证据 |

所有计数与精确组合最终以 [TEST-RESULTS.md](../TEST-RESULTS.md) 为准。该矩阵的事实层次不同：真实 Host 接口回归、原生 runner 集成、Desktop 在线烟雾测试不能互相替代；完整候选回归结果以最新记录为准，不用原始基准计数代替候选验收。

### 明确排除

- DSH `0.3.0-alpha.2`、`0.3.0-rc.5` 等未列入版本、稳定 `0.3.0`、未来 `0.3.x` 补丁或其他 prerelease。
- DSH `0.2.2-rc.5` 及更早版本、未来 0.4 系列。
- Cordis `4.2.0-alpha.5`、`4.2.2`、未来 4.3 等未验证身份。
- 其他 Windows / ARM64 组合、完整 Cargo/Bun/Tauri 构建，以及所有宿主/runner 崩溃与取消组合。

公共接口相同不是自动放行这些版本的理由；精确 union 不应被宽范围取代。

## Host 与独立 runner 的依赖边界

Host 接入使用实际 Host 的 sandbox、dsh-llm 与 Cordis 依赖族。provider 的 `HarnessError` 从 Host dsh-llm peer 导入，确保同进程工具管线按 `instanceof` 提取结构化 name/code 时使用 Host 的类身份。独立 runner 是新 Node 子进程，不继承 Host 的 peer resolver；它的 DSH error、subprocess、win32-process 直接依赖及开发 DSH 依赖固定 `0.3.0-rc.4`，不是随 Host 在 alpha 与 rc 之间切换。Host 与 plugin 两层夹具避免单层安装把 Host error 错配成 runner 的版本。schemastery 保持 `~3.20.0`，SDK 固定 `1.0.1`，Node requirement 保持 `^24.22.3 || >=26.13.1`，pnpm 保持 `11.28.5`。

该身份要求必须验证实际解析路径，不能只看 peer 声明。profile 不应因本插件安装引入本地 dsh-llm/sandbox/Cordis 副本；其他包带来的同名副本也可能按 nearest-wins 覆盖 Host。带开发依赖的源码目录不能作为打包部署身份的证明。使用 [verify-runtime-resolution.mjs](../scripts/verify-runtime-resolution.mjs) 在新进程中以实际 installation anchor/profile 调用 DSH 的公开 resolver，确认 Host packageOf 路径、结构化错误、service 挂载及独立 runner 导入；此验证不运行原生 PSEC，也不修改 profile。

本次 rc.3 → rc.4 的完整官方 Git 树已比较，相关 sandbox/subprocess/win32-process/llm/app-boot 实现无变化；Git 变化仅涉及 Bash description 和终端卡片 source，不触及 MXC。目标 npm 发布包补充核查覆盖 sandbox、subprocess、win32-process、error、app-boot、base、pwsh-sandbox、subprocess-local、llm，以及 CLI 和 agent-preset；除 package.json 的 rc.3 → rc.4 版本文本外，相关发布 src、编译 JS、types、maps、exports、实际 base patch 和 CLI docs 均相同。审查计数及校验记录见 [TEST-RESULTS.md](../TEST-RESULTS.md)。rc.4 发布 CLI docs 索引未提供 v0.3.0-rc.3 / v0.3.0-rc.4 升级指南，因此用目标发布包补充核查；这不是跳过已存在的适用指南，也不能借旧 CUA 指南冒充此次迁移依据。本次只更新声明及依赖闭包，不改写 provider、runner、control 或安全边界。

历史 rc.2 → 已发布 rc.3 的官方 npm 发布包中，上述九个相关包的 src、编译 JS 与 exports 全部相同，实际 base patch 也相同；Cordis 4.2.0 → 4.2.1 的发布 src 未变化，但 peer 范围仍须明确加入 4.2.1。当时相邻 `v0.3.0-rc.2` 升级索引四项为 Chat tools、Computer Use skill、CUA 默认启用和旧 CUA 原生产物清理，均不触及本插件，故跳过详细迁移。此为旧适配的差异说明，不替代当前验收。

历史 rc.1 → rc.2 的 sandbox/subprocess/win32-process/error 分别 6/4/7/1 个相关 src 文件和 exports 相同，默认 sandbox-local 的 2 个源文件相同；app-boot 仅新增无关 CUA 迁移。此历史比较不替代当前适配验收。

审查覆盖 `confine`、根目录推导、诊断分类、fd7、Win32 exports/FFI/errors、HarnessError 和 Cordis service/registry/fiber 等相关接口。历史 alpha.1 → rc.1 比较的十二个相关源文件中十一个相同，Win32 Job flags 从 `KILL_ON_JOB_CLOSE` 改为与 `BREAKAWAY_OK` 合并；这不是本次 rc.3 → rc.4 的差异。源码 / 公开签名相同不证明原生行为全同；固定 rc.4 runner 依赖不代替 native ABI、生命周期或安全验收。

`describe()` 保持未知描述与取消检查，不为显示启动探测，也不把 MXC 伪报成 `windows-acl`。文件系统 `writeBytes` 不属于 MXC `SandboxProvider` 方法。逐调用 cwd / 工作树权限继续由 `workspaceRoot` / `additionalWritableRoots` 决定，不能因兼容声明扩大授权。

## 复现真实 Host 接口回归

在主仓库先执行完整源码回归：

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```

每个精确 Host 使用独立的两层夹具（以下以 rc.4 为例）：

```powershell
python scripts/prepare-host-fixture.py --host-version 0.3.0-rc.4 --output-dir .compatibility/rc4-host
# 按脚本输出的 next 执行 Host / plugin 安装及接口测试命令。
```

夹具拒绝覆盖已有输出目录，且 `.compatibility/` 不提交。对 alpha.1 / rc.1 / rc.2 / rc.3 分别替换 `--host-version` 并选择新输出目录。输出目录本身是 Host 层，源码插件位于 `plugin/` 子目录；按 `next` 分别禁用脚本安装两层依赖，再运行 [link-host-fixture.mjs](../scripts/link-host-fixture.mjs) 连接实际 Host peers 并执行接口测试。Host 层使用所选精确依赖族，plugin 层使用 rc.4 独立 runner 闭包，链接不会替换 runner 的 error/subprocess/win32-process；测试入口包含 [host-compatibility.test.mjs](../tests/host-compatibility.test.mjs)，准备脚本为 [prepare-host-fixture.py](../scripts/prepare-host-fixture.py)。可选 base patch 测试可针对任一受支持精确 Host patch，不限于旧 rc.3。它只测接口、桥、策略、错误身份与导入，不调用原生 PSEC、不修改 profile，也不代表任一 Host 已完成在线安装。

pnpm 即使设置 `autoInstallPeers=false`，仍可能安装根包清单声明的 peers，因此不能把该设置当作隔离证据。准备阶段把完整源码清单存入 `plugin/.mxc-source-package.json`，临时安装清单去掉 peer/dev 声明但保留 production pins 与 engines。链接脚本验证实际 Host 与独立 runner 依赖后，才恢复原始 peer 声明（dev 仍删除）；准备 / 链接输出分别标明 `installationManifestTemporary=true`、`restoredSourcePeers=true`。测试以恢复的源码 peers 为准，不绕过正式版本门禁，也不修改原始仓库清单。

## 以后添加版本的步骤

1. 读取精确发布 tag、实际发布包和适用升级指南，确认 plugin imports、patch ID/name、Config、service 生命周期及错误/控制协议。
2. 比较公开接口与实现；签名未变但原生 flags、ABI 或生命周期变化必须单独记录，不能隐藏在“源码基本一致”下。
3. 用目标实际 Host 包创建新的隔离夹具，执行接口、控制桥、策略、导入及门禁回归；验证未列入版本仍被拒绝。
4. 在适合的宿主上单独验证原生 runner 与在线激活；未执行的项目明确标为未验证，不借用另一版本结果。
5. 只有证据足够后，向 engines、sandbox peer、Cordis peer 的精确列表添加对应身份，并更新测试、锁文件、矩阵与测试记录。独立 runner 依赖是否更新必须另作审查，不自动跟随 Host。
6. 包版本继续表达明确适配基准，保证基准在支持列表中。正式发布须决定新发布身份和标签策略；不能移动现有标签或覆盖原附件。

## 候选与原始发布内容

现有 `v0.3.0-rc.1` 标签及原 `dist/` 附件保持原始单版本声明，rc.2 / rc.3 归档也保留。本次 rc.4 适配包及源码 ZIP 写入 `dist/compatibility/`，使用新版本文件名，不覆盖旧附件、不移动既有标签；必须核对来源目录和 SHA-256。打包和验证不会自动提交、推送、安装、启用或授予版本豁免；本地安装是明确授权后的单独操作。操作流程见 [发布说明](PUBLISHING.md)。
