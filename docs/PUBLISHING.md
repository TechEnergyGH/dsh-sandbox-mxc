# 打包与 GitHub 发布

## 上传仓库

本仓库根目录就是插件项目，不包含父目录中的旧插件、安装备份、上游快照或运行时审查资料。

在 GitHub 创建一个空仓库。已有本地首次提交时，建议不要在 GitHub 同时初始化 README、License 或 gitignore，避免产生无关历史冲突。

在本仓库根目录执行（替换 URL）：

```powershell
git remote add origin https://github.com/<你的账号>/<仓库名>.git
git push -u origin main
```

仓库已经配置 origin 时先用 `git remote -v` 核对，不要重复添加。上传前可检查 `git status` 和 `git log -1`；提交作者来自本机现有 Git 配置。如需隐藏邮箱，在 push 前按 GitHub 提供的 noreply 邮箱配置本仓库身份，并修改尚未推送的首次提交作者。

## 构建发布附件

当前适配包基准为 `0.3.0-rc.4`，且必须属于受支持列表；`engines.dsh`、sandbox 与 dsh-llm peer 为精确 union `0.3.0-alpha.1 || 0.3.0-rc.1 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4`，Cordis peer 为 `4.2.0-alpha.4 || 4.2.0 || 4.2.1`。独立 runner error/subprocess/win32-process 直接依赖及开发 DSH 依赖固定 rc.4，Host provider 的错误身份由实际 Host dsh-llm peer 提供；schemastery `~3.20.0`、SDK `1.0.1`、Node.js `^24.22.3 || >=26.13.1`、pnpm `11.28.5` 不变。rc.3 / rc.4 Host 实际依赖 Cordis 4.2.1 和 Loader/Include/Group 1.2.1。源码 ZIP 和归档校验另需 Python 3，CI 的 Node 矩阵不等于 Host 兼容性矩阵。

现有 `v0.3.0-rc.1` 指向原始单版本适配提交，其 `dist/` 附件、rc.2 / rc.3 归档及旧 rc.5/local.5 历史均保留，不移动 tag、不覆盖归档。本次 rc.4 安装包写入 `dist/compatibility/`，不是旧 tag 的发布内容；本地安装须通过明确授权的插件管理操作单独进行，不能把打包当作已安装。提交、推送及新 GitHub Release 不属于本地安装的自动步骤。

以下命令是待执行的发布检查流程，不代表当前版本已经通过全部检查。所有实际测试结果只引用 [测试记录](../TEST-RESULTS.md)；源码回归、原生 PSEC、独立 runner 依赖闭包及真实 Desktop 验收必须分别记录，不能以旧版通过或接口比较代替。打包和测试不会自动安装、启用或修改 profile。

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm run pack:plugin
pnpm run pack:source
pnpm run verify:release
```

此外，须按 [兼容性声明](COMPATIBILITY.md) 创建 alpha.1 / rc.1 / rc.2 / rc.3 / rc.4 各自的 Host/plugin 两层夹具，按准备脚本输出 `next` 完成安装和接口测试；原生 `probe`、`test:integration`、`test:control` 及 Desktop 在线验证要在合适宿主上单独执行。历史烟雾验证和适配前专项检查不能代替新插件验收，本次实际 GUI 为 rc.3 Host，rc.4 Desktop 尚未验证，不能宣称已通过。

当前候选生成于 `dist/compatibility/`：

- `dsh-sandbox-mxc-0.3.0-rc.4.tgz`：声明五个精确 Host 的本地适配安装包。
- `dsh-sandbox-mxc-0.3.0-rc.4-source.zip`：源码、锁文件、测试与文档，不含依赖/诊断输出。

`verify:release` 校验包清单、源码字节、路径安全、精确兼容声明、固定 runner 依赖和 SHA-256；不会安装插件、修改 profile 或宿主 ACL。源码及校验脚本接受 `--output-dir`，例如 `python scripts/pack-source.py --output-dir dist/compatibility` 和 `python scripts/verify-archives.py --output-dir dist/compatibility`。归档脚本拒绝覆盖已有同版本 ZIP；重打时先确认旧文件位置，不能覆盖旧 tag 的附件。相同版本和文件名不代表相同内容，候选应独立保留校验摘要。

## 创建 Release

本次不会重新创建或移动 `v0.3.0-rc.1`。正式发布前，应先确认候选提交及 [测试记录](../TEST-RESULTS.md) 的精确 Host 范围，再由维护者明确选择新的发布身份、标签及附件策略；不能用相同版本号静默替换旧 Release。标签示例只展示未来人工流程，`<new-release-tag>` 必须是尚未存在且已经明确决定的新名称：

```powershell
git tag -a <new-release-tag> -m "MXC sandbox compatibility candidate"
git push origin <new-release-tag>
```

在 GitHub Releases 创建 **Pre-release**，上传 `.tgz` 和源码 `.zip`，附上校验输出中的 SHA-256。GitHub 自动生成的 source archive 不能替代插件安装包。

### GitHub 源码安装地址

本项目的 GitHub 仓库为 `TechEnergyGH/dsh-sandbox-mxc`。仓库根目录包含包清单、bundle patch 及可直接运行的 `lib/`；通过 `github:` 安装时取的是仓库源码，不要求先创建 Release，也不需要从源码 ZIP 安装。`private: true` 防止误发布到 npm，不阻止 GitHub 安装。

| 安装地址 | 发布要求与含义 |
| --- | --- |
| `github:TechEnergyGH/dsh-sandbox-mxc` | 使用远程默认分支当时的提交；默认分支可以不是 `main` |
| `github:TechEnergyGH/dsh-sandbox-mxc#main` | 使用明确指定的远程 `main` 分支 |
| `github:TechEnergyGH/dsh-sandbox-mxc#v0.3.0-rc.1` | 原始单版本适配提交；必须已推送，不含本次工作区候选声明 |
| `github:TechEnergyGH/dsh-sandbox-mxc#<40-character-commit-sha>` | 替换成远程已有的完整 40 位提交 SHA；适合固定安装来源 |

明确选择并发布新 tag 后，可向用户提供（替换占位符，不用现有 tag 冒充候选）：

```powershell
dsh plugin --profile <your-profile> add "github:TechEnergyGH/dsh-sandbox-mxc#<new-release-tag>"
```

不要移动已经发布的 tag 来替换内容。默认分支和指定分支适合开发试用，固定 tag 或完整提交 SHA 更适合版本分发；安装后的副本不会因后续 GitHub 提交自动更新。每个安装来源仍须满足宿主的 DSH engine、Node 和平台要求，不能用版本豁免跳过适配。

本地 `.tgz`、无后缀、分支、tag 和完整 SHA 的安装命令，以及 Desktop 退出/重启和构建脚本审批注意事项，见 [README 安装说明](../README.md)。已有 `.tgz` 验证结果不代表 `github:` 的下载和包准备链路也经过验收；发布前应分别验证实际提供的安装形式。

Release Notes 应列出：

1. 精确支持的 DSH/Cordis Host 列表、固定 runner 依赖、SDK、Node 和实测 Windows/架构；不要把宽范围描述成已验证。
2. 无 ACL/Low 修改、无故障回退，以及 `partial` enforcement。
3. 实际测试通过、失败和跳过项目；区分源码回归、原生 runner、真实 Desktop 在线验收。
4. 构建工具、硬链接、读取/网络及崩溃场景的未验证边界。
5. 回滚到默认 provider 后可能重新写 Low 标签的提醒。

## 发布约束

- 包名与另一个公开 npm 包相同，保持 `private: true`；**不要执行 npm/pnpm publish**。
- 不虚构官方归属，不填入尚未确认的仓库地址或作者信息。
- 安装/验证日志可能含本机路径和用户名，不提交原始 JSON、日志、profile 配置或上游提取文件。
- 不提交 `node_modules/`、`dist/`、私钥、token 或注册表凭据。
- DSH 版本升级需要重新适配、测试并更新锁文件，不用版本豁免代替验证。
