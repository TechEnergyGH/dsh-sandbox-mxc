# 安全说明与漏洞报告

## 当前范围

插件基准版本保持 `0.3.0-rc.1`；当前 Host 声明仅为 DSH `0.3.0-alpha.1 || 0.3.0-rc.1` 与 Cordis `4.2.0-alpha.4 || 4.2.0`。sandbox peer 同样只接受这两个 DSH 版本，独立 runner 的 DSH 直接依赖和开发 app-boot 仍固定 rc.1；schemastery 为 `~3.20.0`，Node.js 要求 `^24.22.3 || >=26.13.1`，SDK 为 `1.0.1`。不放行未测试 alpha.2、rc.2、稳定版或未来版本。矩阵与排除列表见 [兼容性声明](docs/COMPATIBILITY.md)，实际结果见 [测试记录](TEST-RESULTS.md)。

alpha.1 的真实 Host 接口验证不等于原生验收；它未进行 PSEC 或 Desktop 在线验证，不能继承 rc.1 烟雾验证或旧 rc.5/local.5 结果。已审查公共 API 未变，但 Win32 Job flags 的差异意味着不能宣称所有原生进程行为一致；固定 runner rc.1 依赖闭包只限制其自身实现选择，不提供额外安全保证。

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
