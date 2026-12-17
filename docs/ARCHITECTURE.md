# 架构与安全边界

## 执行链路

```text
DSH 消费方（逐调用权限策略）
  → MxcSandboxProvider.confine()
  → runner.js（宿主侧）
  → SDK 1.0.1 的 wxc-exec.exe（Windows Job 管理）
  → 原生 ProcessContainer 内的控制 bootstrap
  → 目标程序
```

`cordis.patch.yml` 禁用默认 `sandbox-local`，插入一个 MXC provider。移除本 bundle 会重新暴露默认 provider，并不意味着默认 provider 同样不改 ACL。

## 模块职责

| 模块 | 职责 |
| --- | --- |
| `lib/index.js` | 模式和宿主校验、逐调用授权根、成功探测缓存、返回 DSH ConfinedArgv |
| `lib/policy.js` | 根目录校验、只读/可写集合、网络/UI 策略、错误分类元数据 |
| `lib/runner.js` | 清除 SDK 原生路径覆盖、固定 SDK 检查、每次请求探测、原生执行与 Job 回收 |
| `lib/control.js` | 经过认证的 loopback fd7 控制桥、目标启动确认、最终数据 drain |
| `lib/win32.js` | Windows 命令行参数转义 |

## 精确 Host 兼容边界

插件适配基准为 `0.3.0-rc.3`，且属于受支持列表。DSH engines、sandbox 与 dsh-llm peer 仅接受 `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3`，Cordis peer 仅接受 `4.2.0-alpha.4 || 4.2.0 || 4.2.1`；不使用宽范围替代验证。独立 runner 的 error/subprocess/win32-process 直接依赖及开发依赖固定 rc.3，schemastery 使用 `~3.20.0`，Node.js 要求 `^24.22.3 || >=26.13.1`，SDK 固定 `1.0.1`。独立 runner 必须自己声明运行时依赖闭包，不能仅凭 Host provider 能导入就认定子进程依赖完整。

Host 接入层与独立 runner 是两条依赖路径：前者使用实际 Host 的 sandbox/dsh-llm/Cordis 公共接口，provider 的 `HarnessError` 来自 Host dsh-llm peer，避免结构化错误被不同 error 副本的 `instanceof` 检查丢弃；后者保持 rc.3 固定依赖，不随 Host 包切换。rc.3 Host 实际使用 Cordis 4.2.1 和 Loader/Include/Group 1.2.1。测试夹具同样按 Host/plugin 两层解析依赖。

本次 rc.2 → rc.3 官方 sandbox/subprocess/win32-process/error/app-boot/base/pwsh-sandbox/subprocess-local/llm 九个相关包的 src、编译 JS 与 exports 完全相同，base patch 相同；升级索引四项 Chat/CUA 变化不触及 MXC。本次更新声明及依赖，不改写上述执行链路或安全边界。历史 rc.1 → rc.2 的相关代码相同，历史 alpha.1 → rc.1 的 Win32 Job flags 有变化，均不能混为本次差异。源码比较不代表原生行为验收。精确矩阵和后续验证流程见 [兼容性声明](COMPATIBILITY.md)。

`confine(argv, policy, signal?)` 继续承接逐调用策略。新版增加 `describe()` 状态描述接口；MXC 不能为了适配显示而伪报 `windows-acl`。当接口无法如实表达 MXC backend 时，保持未知描述，不为状态查询启动原生探测、准备宿主状态或改动权限；执行结果仍如实携带 `enforcement: partial`。文件系统新增的 `writeBytes` 由对应 filesystem provider 处理，不是 MXC `SandboxProvider` 的新增方法。

新版会话 cwd 和工作树操作的可写范围仍由调用侧传入的 `workspaceRoot` / `additionalWritableRoots` 决定。插件不根据 Git 目录、缓存路径或 cwd 自行追加授权，不自动扩大工作树外的写入范围；有关场景必须独立验收。

旧 alpha.1 / rc.1 / rc.2 回归与 Desktop 烟雾验证、适配前旧插件的 rc.3 专项检查保留为历史证据，不自动成为新 rc.3 插件的验收。新插件的四组精确 Host 接口回归、原生集成和在线激活分别记录；本次适配起始实际 GUI Host 为 rc.2，不宣称已完成 rc.3 Desktop 验收。完整最新结果以 [测试记录](../TEST-RESULTS.md) 为准。

安装、启用及 profile 重载/重启必须由用户明确执行，不是构建或测试的副作用。版本声明不匹配应重新适配，不使用版本豁免绕过这一边界；本说明不承诺安装、启用、提交或发布已经发生。

## 不可放宽的约束

1. 仅接受 `read-only` / `workspace-write`。完全权限由 DSH 消费方显式处理。
2. 仅接受原生 `base-container` 且明确不需要 DACL augmentation。
3. 不操作宿主 ACL/Low 标签；不自动修复遗留权限；不回退旧 ACL 或完全权限。
4. 额外可写根只能来自 DSH 本次调用的授权策略，不从插件全局设置或环境变量扩展。
5. 原生请求不能成立时拒绝，不能自动裁剪策略后重试。
6. 前台结束是进程树生命周期边界；不能以 detached 启动绕过回收。
7. 保持 `enforcement: partial`，不能把探测成功当成完整文件隔离保证。

## 控制通道

DSH fd7 双向管道通过宿主 loopback TCP 桥连接到容器内 bootstrap，再由 bootstrap 使用 `overlapped` 创建目标 fd7。桥使用随机凭据、恒定时间比较、认证长度限制、连接数限制和启动超时。凭据在启动目标前移除。

目标成功 spawn 后必须确认启动，避免执行器失败被误读为正常目标退出。前台退出时有界 drain 最终控制数据，随后回收 Job 内剩余进程；不能无限等待被后代持有的管道。

## 错误语义

- 探测明确不满足原生条件：专用退出 `78`。
- 普通导入/探测失败或超时：同样拒绝，但不误报为宿主缺少 PSEC。
- runner 故障：`127` 加 `windows-mxc-run:` 签名；单独的目标退出 `127` 不是 runner 故障。
- Windows 目标退出码保留完整 DWORD。
- 目标已运行后的 drain/Job/temp 清理异常可能覆盖其退出结果。此时目标副作用状态未知，应检查后再决定是否重试。

## 非目标和未覆盖边界

- 允许广泛宿主读取和网络访问，不治理机密读取或网络外传。
- 不保证硬链接别名安全，不承诺所有 Win32/注册表/DLL/命名管道工具兼容。
- 历史版本的 detached 回收等测试只属于 [测试记录](../TEST-RESULTS.md) 中的精确组合，不证明当前 `0.3.0-rc.3` 插件或宿主崩溃、runner 崩溃等所有生命周期组合已通过原生验证。
- 没有注入 Node 子进程 API shim，也没有将受限目标移到宿主执行。
- Windows x64 / DSH rc.3、rc.5、local.5 或 rc.1 的验收不能推广到其他 Host、系统或架构；公共接口兼容不代表原生 ABI/行为全同，已验证组合只以 [测试记录](../TEST-RESULTS.md) 为准。

详细本机验证见 [测试记录](../TEST-RESULTS.md)，来源和许可证见 [NOTICE](../NOTICE.md)。
