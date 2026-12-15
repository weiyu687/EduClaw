<p align="center">
  <img src="assets/logo.png" width="460" alt="EduClaw">
</p>

<p align="center"><strong>教师的个人 AI 助手，陪你从课前备课到课后讲评。</strong></p>

<p align="center">
  <a href="https://weiyu687.github.io/EduClaw/">文档网站</a> ·
  <a href="https://github.com/weiyu687/EduClaw/wiki">GitHub Wiki</a> ·
  <a href="docs/wiki/Getting-Started.md">安装指南</a> ·
  <a href="https://github.com/weiyu687/EduClaw/issues">反馈问题</a>
</p>

EduClaw 在你的 Windows 电脑上运行。你可以在对话中设计课堂活动、讲评作业图片、起草家长通知，也可以让助手读取指定的教学资料、核对成绩表、生成讲评提纲。任务详情会保留每一步的输入、输出与审批记录。

**教师负责最终判断。** 反馈和评分建议需要复核，通知只作为草稿。远程模型可能收到对话、图片和资料片段，上传前请遮盖姓名、学号、联系方式等信息。

![EduClaw 对话工作台](docs/images/chat.png)

## 从一次对话开始

试着在普通对话里输入下面的问题。

> 为五年级设计一节 40 分钟的异分母分数加法课。用分披萨导入，预留 5 分钟做随堂检查。学生若把分母直接相加，我该怎么追问？

如果要处理本地资料，先在「权限与文件」中选定工作目录，再切换到任务模式。例如，准备几份不含个人信息的 Markdown 教学反思，提交以下任务。

> 读取当前目录中的教学反思，按知识点汇总学生常见误解，注明来源文件。为每个误解设计一道诊断题，写入讲评提纲.md，保留原稿。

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
- **专家模式**　可选备课与出题、作业反馈、学情分析、家校沟通、教学研究，也保留软件工程供编程课使用。[配置专家](docs/wiki/Expert-Mode.md)
- **终端与权限**　本机终端继承当前 Windows 用户权限，工作目录只决定命令从哪里开始执行。处理陌生项目时请保留审批，执行前核对命令和路径。Python 代码沙箱另需 Docker。[长流程与审批](docs/wiki/Long-Workflows.md)

工作台在本机运行。使用远程模型或联网工具时，请求可能包含对话和检索到的资料片段。处理敏感文件前，请确认模型服务与工具的数据处理范围。

## 开发与贡献

[贡献指南](CONTRIBUTING.md) · [项目架构](docs/wiki/Architecture.md) · [工具契约](docs/TOOL_CONTRACTS.md) · [测试与验收](docs/wiki/Development.md) · [故障排查](docs/wiki/Troubleshooting.md)
