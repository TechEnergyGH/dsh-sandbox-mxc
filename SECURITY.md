# 安全说明与漏洞报告

## 当前范围

插件适配基准为 `0.3.0-rc.3`；当前 Host 声明仅为 DSH `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3` 与 Cordis `4.2.0-alpha.4 || 4.2.0 || 4.2.1`。sandbox/dsh-llm peers 同样只接受这四个 DSH 版本，独立 runner 的 error/subprocess/win32-process 直接依赖和开发依赖固定 rc.3；Host provider 的 `HarnessError` 从实际 dsh-llm peer 获取，避免跨版本副本丢失结构化错误身份。schemastery 为 `~3.20.0`，Node.js 要求 `^24.22.3 || >=26.13.1`，SDK 为 `1.0.1`。不放行未测试 alpha.2、其他 prerelease、稳定版或未来版本。矩阵与排除列表见 [兼容性声明](docs/COMPATIBILITY.md)，实际结果见 [测试记录](TEST-RESULTS.md)。

精确 Host 接口验证不等于原生验收；旧 alpha.1 / rc.1 / rc.2 及 rc.5/local.5 结果、适配前 rc.3 专项检查不能自动成为新 rc.3 插件或 rc.3 Desktop 的验收。rc.2 → rc.3 的相关九个包实现和 base patch 相同，但历史 alpha.1 → rc.1 的 Win32 Job flags 有差异；这些比较均不能保证所有原生行为一致。本次不改写 runtime 或安全边界，固定 rc.3 runner 依赖闭包不提供额外安全保证。本次起始实际 GUI Host 为 rc.2，在其上安装 rc.3 插件不是 rc.3 Host 在线验收。

本项目保持 `enforcement: partial`，不承诺完整容器安全、机密读取隔离或网络隔离；已知硬链接别名等边界见 [架构说明](docs/ARCHITECTURE.md)。`describe()` 不得把 MXC 伪报为 `windows-acl`，未知状态不能用错误的 backend 身份掩盖。`writeBytes` 属于文件系统服务，不是 MXC provider 的安全接口。

出现原生能力或执行链路故障时应保持拒绝，不自动改 ACL、降级后端或转为完全权限，不允许 unconfined fallback。旧 Low 标签恢复不属于插件行为。依赖版本固定和接口比较不是原生安全验收；实际验证范围须按精确插件/DSH 版本查阅 [测试记录](TEST-RESULTS.md)。安装及启用由用户明确执行，不自动修改 profile，不用版本豁免跳过兼容性检查。

## 报告方式

发布到 GitHub 后，若仓库启用了 **Private vulnerability reporting**，请优先使用仓库 Security 页的 **Report a vulnerability** 私密提交。

尚未启用私密报告时，不要在公开 Issue 上传可直接利用的细节、凭据或含个人路径的原始日志。先用不含利用细节的 Issue 请求维护者提供私密渠道。仓库维护者应在首次公开发布前启用私密报告。

报告建议包含：

- 插件、DSH、SDK、Node、Windows 和架构版本。
- 实际权限档位、最小复现、预期与实际文件效果。
- 是否涉及 ACL/Low 变化、未授权写入、子进程逃逸或生命周期残留。
- 去除敏感内容后的日志和可复现测试。

发现异常时保存证据，停止重复执行有副作用的目标。runner 报错不等于目标未执行；不要据此自动重试或静默放宽权限。
