<p align="center">
  <img src="assets/logo.png" width="460" alt="EduClaw">
</p>

<p align="center"><strong>在 Windows 上用自然语言查资料、处理文件、运行命令，逐步核对执行结果。</strong></p>

<p align="center">
  <a href="https://weiyu687.github.io/EduClaw/">文档网站</a> ·
  <a href="https://github.com/weiyu687/EduClaw/wiki">GitHub Wiki</a> ·
  <a href="docs/wiki/Getting-Started.md">安装指南</a> ·
  <a href="https://github.com/weiyu687/EduClaw/issues">反馈问题</a>
</p>

EduClaw 是一个本地 AI 工作台，提供浏览器界面和命令行。简单查询可以在对话里完成。涉及多个文件或需要中途确认时，可以把对话中的建议转成任务，查看每一步的输入、输出和审批记录。

![EduClaw 对话工作台](docs/images/chat.png)

## 从一次对话开始

试着在普通对话里输入下面的问题。

> 查找过去 24 小时的 AI 新闻，选出三条与开发者有关的消息。附上发布时间和原文链接，找不到可靠来源的内容请跳过。

如果要处理本地资料，先在「权限与文件」中选定工作目录，再切换到任务模式。例如，准备一个包含几份 Markdown 文件的目录，提交以下任务。

> 列出当前目录的 Markdown 文件，逐份提取待办事项，按来源文件分组写入待办汇总.md。保留原文件。如果汇总文件已存在，先询问我。

打开任务详情，核对读取了哪些文件、写入了什么内容。需要更完整的练习，可以使用仓库里的[长流程示例](examples/long-workflow/README.md)。

![任务步骤与执行结果](docs/images/task-results.png)

## 安装与启动

推荐 Windows 10/11、Python 3.11、Node.js 和 npm。请先按[环境准备](docs/wiki/Getting-Started.md)安装后端依赖。项目尚未提供完整的 Python 依赖锁定文件，下面的命令只安装终端、文件工具和前端所需的依赖，并构建界面。

```powershell
git clone https://github.com/weiyu687/EduClaw.git
cd EduClaw
python -m pip install -r integrations/terminal/requirements.txt
npm ci --prefix integrations/filesystem
npm ci --prefix web
npm run build --prefix web
```

在仓库根目录创建 `.env`，填入模型服务商提供的配置。请勿提交密钥。

```dotenv
EDUCLAW_MODEL_NAME=your-model
EDUCLAW_MODEL_API_URL=https://your-provider.example/v1
EDUCLAW_MODEL_API_KEY=your-local-key
```

在仓库根目录选择一个入口启动。

| 入口 | PowerShell 命令 | 下一步 |
| --- | --- | --- |
| 浏览器工作台 | `python -m core.gui.server` | 打开本次启动输出的本机地址，重启后使用新地址 |
| 命令行 | `python -m core.usr.main` | 输入 `/帮助 高级` 查看中英文指令，使用 `/状态` 和 `/结果` 跟踪任务 |

## 配置工作空间

- **资料与记忆**　将可复用的文档加入资料库。会话记忆用于延续上下文，重要结论建议回到原文核对。[界面指南](docs/wiki/GUI-Guide.md)
- **技能与工具**　在技能库浏览并添加技能，在工具库查看可用的 MCP 工具和权限。任务规划时可自动选择工具。[技能与工具指南](docs/wiki/Skills-and-Tools.md)
- **专家模式**　为特定领域组合提示词、资料和工具，在发送消息或创建任务时选择专家。[配置专家](docs/wiki/Expert-Mode.md)
- **终端与权限**　本机终端继承当前 Windows 用户权限，工作目录只决定命令从哪里开始执行。处理陌生项目时请保留审批，执行前核对命令和路径。Python 代码沙箱另需 Docker。[长流程与审批](docs/wiki/Long-Workflows.md)

工作台在本机运行。使用远程模型或联网工具时，请求可能包含对话和检索到的资料片段。处理敏感文件前，请确认模型服务与工具的数据处理范围。

## 开发与贡献

[贡献指南](CONTRIBUTING.md) · [项目架构](docs/wiki/Architecture.md) · [工具契约](docs/TOOL_CONTRACTS.md) · [测试与验收](docs/wiki/Development.md) · [故障排查](docs/wiki/Troubleshooting.md)
