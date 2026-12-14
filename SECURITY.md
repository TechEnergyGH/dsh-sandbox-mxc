# 安全说明与漏洞报告

## 当前范围

当前维护目标为实验版本 `0.3.0-rc.1` / DSH `0.3.0-rc.1`，插件包版本与 `engines.dsh` 必须同号，所有 DSH pins 均精确固定到该版本。Host 依赖为 Cordis `~4.2.0`、schemastery `~3.20.0`，Node.js 要求 `^24.22.3 || >=26.13.1`，Microsoft MXC SDK 仍为 `1.0.1`。旧 `0.2.2-rc.5` / local.5 及更早版本的提交和验收记录保留，不证明新版已通过原生或在线验收。新版实际测试结果只以 [测试记录](TEST-RESULTS.md) 为准。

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
