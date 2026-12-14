# 精确兼容性声明与验证边界

## 声明原则

插件 `version` 保持适配基准 `0.3.0-rc.1`，且该基准属于受支持列表。包版本不再与整个 `engines.dsh` 表达式比较字符串相等。当前只声明两个实际验证过公共接口的 DSH 版本：

```json
{
  "version": "0.3.0-rc.1",
  "engines": { "dsh": "0.3.0-alpha.1 || 0.3.0-rc.1" },
  "peerDependencies": {
    "@deepseek-ai/dsh-sandbox": "0.3.0-alpha.1 || 0.3.0-rc.1",
    "@deepseek-ai/cordis": "4.2.0-alpha.4 || 4.2.0"
  }
}
```

这些是逐项精确枚举，不是 `^0.3.0-alpha.1`、`>=0.3.0-alpha.1 <0.4.0` 或整个 0.3 系列的承诺。DSH 会用 `engines.dsh` 决定 Host 版本门禁；版本豁免不是兼容修复。

## 已验证 Host 矩阵

| DSH Host | 实际 Cordis | 实际 Loader / Include / Group | 公共接口验证 | 原生 / 在线边界 |
| --- | --- | --- | --- | --- |
| `0.3.0-alpha.1` | `4.2.0-alpha.4` | `1.2.0-alpha.4` | 真实 alpha.1 sandbox/app-boot 等依赖下，28 项接口、桥、策略和导入回归通过 | 未做原生 PSEC 或 Desktop 在线验收；不继承 rc.1 结果 |
| `0.3.0-rc.1` | `4.2.0` | `1.2.0` | 原始 rc.1 基准已有 41 项源码回归通过；候选最新完整数量见测试记录 | Desktop 上线烟雾验证确认 service active、工作区读写、区外拒绝及工作区 ACL 不变；不代表全部原生集成通过 |

所有计数与精确组合最终以 [TEST-RESULTS.md](../TEST-RESULTS.md) 为准。该矩阵的事实层次不同：真实 Host 接口回归、原生 runner 集成、Desktop 在线烟雾测试不能互相替代；完整候选回归结果以最新记录为准，不用原始基准计数代替候选验收。

### 明确排除

- DSH `0.3.0-alpha.2`、`0.3.0-rc.2`、稳定 `0.3.0`、未来 `0.3.x` 补丁或其他 prerelease。
- DSH `0.2.2-rc.5` 及更早版本、未来 0.4 系列。
- Cordis `4.2.0-alpha.5`、`4.2.1`、未来 4.3 等未验证身份。
- 其他 Windows / ARM64 组合、完整 Cargo/Bun/Tauri 构建，以及所有宿主/runner 崩溃与取消组合。

公共接口相同不是自动放行这些版本的理由；精确 union 不应被宽范围取代。

## Host 与独立 runner 的依赖边界

Host 接入使用实际 Host 的 sandbox 与 Cordis 服务。独立 runner 是新 Node 子进程，不继承 Host 的 peer resolver；它的 DSH error、subprocess、win32-process 直接依赖及开发 app-boot 仍固定 `0.3.0-rc.1`，不是随 Host 在 alpha 与 rc 之间切换。schemastery 保持 `~3.20.0`，SDK 固定 `1.0.1`，Node requirement 保持 `^24.22.3 || >=26.13.1`。

审查覆盖 `confine`、根目录推导、诊断分类、fd7、Win32 exports/FFI/errors、HarnessError 和 Cordis service/registry/fiber 等相关接口。十二个相关源文件中十一个相同；Win32 `process.ts` 的 Job flags 从 `KILL_ON_JOB_CLOSE` 改为 `KILL_ON_JOB_CLOSE | BREAKAWAY_OK`，公开签名没有改变，但不能据此说原生行为全同。固定 runner 的 rc.1 实现选择限制依赖漂移，不代替 native ABI、生命周期或安全验收。

`describe()` 保持未知描述与取消检查，不为显示启动探测，也不把 MXC 伪报成 `windows-acl`。文件系统 `writeBytes` 不属于 MXC `SandboxProvider` 方法。逐调用 cwd / 工作树权限继续由 `workspaceRoot` / `additionalWritableRoots` 决定，不能因兼容声明扩大授权。

## 复现真实 Host 接口回归

在主仓库先执行完整源码回归：

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```

alpha.1 使用独立 Host 夹具：

```powershell
python scripts/prepare-host-fixture.py --host-version 0.3.0-alpha.1 --output-dir .compatibility/alpha-host
Set-Location .compatibility/alpha-host
pnpm install --ignore-scripts
pnpm run test:host-compatibility
```

夹具拒绝覆盖已有输出目录，且 `.compatibility/` 不提交。夹具使用所选精确 Host 的依赖，测试入口包含 [host-compatibility.test.mjs](../tests/host-compatibility.test.mjs)；准备脚本为 [prepare-host-fixture.py](../scripts/prepare-host-fixture.py)。它只测接口、桥、策略与导入，不调用原生 PSEC，不修改 profile，也不代表 alpha.1 已完成在线安装。

## 以后添加版本的步骤

1. 读取精确发布 tag、实际发布包和适用升级指南，确认 plugin imports、patch ID/name、Config、service 生命周期及错误/控制协议。
2. 比较公开接口与实现；签名未变但原生 flags、ABI 或生命周期变化必须单独记录，不能隐藏在“源码基本一致”下。
3. 用目标实际 Host 包创建新的隔离夹具，执行接口、控制桥、策略、导入及门禁回归；验证未列入版本仍被拒绝。
4. 在适合的宿主上单独验证原生 runner 与在线激活；未执行的项目明确标为未验证，不借用另一版本结果。
5. 只有证据足够后，向 engines、sandbox peer、Cordis peer 的精确列表添加对应身份，并更新测试、锁文件、矩阵与测试记录。独立 runner 依赖是否更新必须另作审查，不自动跟随 Host。
6. 包版本继续表达明确适配基准，保证基准在支持列表中。正式发布须决定新发布身份和标签策略；不能移动现有标签或覆盖原附件。

## 候选与原始发布内容

现有 `v0.3.0-rc.1` 标签及原 `dist/` 附件保持原始单版本声明。本次工作区候选写入 `dist/compatibility/`，同名 `.tgz` / `.zip` 不等于原 tag 内容；必须核对来源目录和 SHA-256。打包和验证不会自动提交、推送、安装、启用或授予版本豁免。操作流程见 [发布说明](PUBLISHING.md)。
