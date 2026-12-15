# EduClaw

EduClaw 提供一个本地 AI 工作台和一个可独立安装的 Python 运行时。工作台支持多轮对话、资料检索、文件操作和持续终端。每个任务都可以按步骤核对输入、输出和审批记录。

[使用文档](https://weiyu687.github.io/EduClaw/) · [GitHub Wiki](https://github.com/weiyu687/EduClaw/wiki) · [安装指南](https://weiyu687.github.io/EduClaw/Getting-Started.html) · [开发进度](docs/DEVELOPMENT_STATUS.md)

| 目标 | 建议入口 |
| --- | --- |
| 在 Windows 上使用 GUI 或 CLI | [安装工作台](docs/wiki/Getting-Started.md) · [界面指南](docs/wiki/GUI-Guide.md) |
| 给自己的应用接入 Agent | [Python SDK](docs/wiki/Application-Runtime.md) · [笔记应用](examples/standalone-agent/README.md) |
| 开发工具或贡献代码 | [工具契约](docs/TOOL_SDK.md) · [贡献指南](CONTRIBUTING.md) · [文档索引](docs/README.md) |

## 安装与启动

默认分支是 `main`，已验证平台为 Windows、Python 3.11、Node.js/npm 和 Microsoft Edge。Python 代码沙箱需要 Docker；本机终端无需 Docker。

项目尚未提供完整锁定的 Python 安装清单或一键安装包。先按[安装指南](https://weiyu687.github.io/EduClaw/Getting-Started.html)准备 Python 环境和工具依赖，再执行：

```powershell
git clone https://github.com/weiyu687/EduClaw.git
cd EduClaw
python -m pip install -r integrations/terminal/requirements.txt
npm ci --prefix integrations/filesystem
npm ci --prefix web
npm run build --prefix web
```

在仓库根目录的本地 `.env` 配置模型：

```dotenv
EDUCLAW_MODEL_NAME=your-model
EDUCLAW_MODEL_API_URL=https://your-provider.example/v1
EDUCLAW_MODEL_API_KEY=your-local-key
```

启动后打开终端输出的**本次启动地址**：

```powershell
python -m core.gui.server
```

服务仅监听本机，重启后访问凭据会更新。CLI 入口：

```powershell
python -m core.usr.main
```

## 在其他应用中复用 Agent 后端

`educlaw-runtime` 是独立的 Python SDK。通过小内核和可选插件组合聊天、记忆、资料、Skills、工具与应用自己的业务能力。每个应用独立配置模型、凭据和数据目录，可直接嵌入应用，也可启动本机 HTTP 服务接入自己的界面，不依赖 EduClaw 工作台运行。

```powershell
python -m pip wheel . --no-deps --no-build-isolation -w dist
python -m pip install dist/educlaw_runtime-0.1.0-py3-none-any.whl
python -m educlaw init D:\apps\my-agent-app --id my-agent-app --plugins chat,memory,knowledge
python D:\apps\my-agent-app\main.py
```

默认离线 demo 仅用于检查安装，真实模型需在应用的 `app.toml` 中配置。详见[独立应用架构与接口](docs/APPLICATION_RUNTIME.md)和[可独立运行的笔记应用](examples/standalone-agent)。现有工作台仍保留原入口；旧任务审批、MCP、终端等尚未全部迁移为 SDK 插件。

![EduClaw 深色工作台：普通对话与侧栏](docs/images/chat.png)

*当前开发版在 Windows Microsoft Edge 中实际拍摄。*

## 可以做什么

| 场景 | 使用方式 |
| --- | --- |
| 分析、解释、写作与方案设计 | 普通多轮对话，支持继续追问、摘要命名、重命名与删除会话 |
| 图片理解 | 在普通对话上传 PNG、JPEG、WebP 或 GIF；图片随当前请求进入视觉模型，刷新后仍可查看 |
| 最新资讯与公开知识 | 在对话中查询新闻或 Wikipedia 资料，返回来源；搜索服务无需密钥，模型服务仍需配置 |
| 文档与数据处理 | 读取 PDF、Word、PPTX、Excel、CSV、文本、JSON、JSONL，结合 Python 计算和保存结果 |
| 多步骤交付 | 可点击的流程轨道逐步展示状态、依赖、输入、输出和校验结果；支持暂停、取消与恢复 |
| 本机项目工作 | 在指定初始目录打开持续 PowerShell 终端，读写文件、运行测试、使用 Git、检查网络 |
| 控制自动化程度 | 当前对话选择逐步确认、平衡模式或自主执行，随时调整，工具禁用始终优先 |
| 扩展工作方法 | 在技能库浏览已安装和在线 Skills，一键加入当前会话；通过 MCP 和受信任工具契约接入能力 |
| 长对话与个人资料 | 近期窗口、抽取式历史摘要与相关记忆召回；上传资料，按对话挂载并检索引用 |
| 专业领域工作 | 专家模式组合提示词、工作流程、Skills、任务工具和资料，支持自定义、版本快照与导入导出 |
| 持续项目工作 | 用项目归组多个对话，共享项目指令与资料；普通对话和任务沿用同一项目上下文 |

## 先聊，再决定如何执行

普通提问和单次搜索直接在对话完成。需要文件、代码或多阶段操作时，助手会提出任务建议，展示结合上下文整理的完整目标。点击“准备任务 · 确认后提交”，可以修改目标，再提交规划。

任务按目标选择工具，不必逐项勾选。已有结果会保留，执行失败或状态不确定时停止推进，不自动重放有副作用的操作。

打开任务的“可视化流程”，点击任一步即可同时核对执行状态、依赖、输入参数和已保存输出。结果不完整、校验失败或执行状态不确定时会明确标为“需核查”。CLI 可用 `/流程 任务编号` 查看同一份记录。

![任务结果：退出码、实际输出与持久保存的证据](docs/images/task-results.png)

## 自由度由你选择

在侧栏 **权限与文件** 设置当前对话的审批模式；GUI 与 CLI 共用。

| 模式 | 行为 |
| --- | --- |
| 逐步确认 | 工具调用和终端 Agent 输入先确认 |
| 平衡模式（默认） | 公开查询、已授权读取、工作目录内新建文本自动执行；覆盖、代码和终端保留审批规则 |
| 自主执行 | 用户明确授权后，已启用的适配工具自动执行，包括代码、文件覆盖与终端输入 |

模式按对话保存，重启保留，新对话仍默认平衡模式。自主执行不解除工具禁用，也不让未知工具获得权限。**本机终端使用当前 Windows 用户权限，初始目录不是沙箱。** 切换模式约束后续调用；已经开始的命令需用停止按钮中断。

![权限中心：三种审批模式与工具权限](docs/images/permissions.png)

## 持续终端

侧栏打开 **终端**，设置目录并确认本机权限。可以直接输入命令，也可以输入自然语言目标，让 Agent 根据真实输出执行、观察、修正与验证。

> 检查当前项目，运行测试；根据报错修复后再次测试，并说明修改内容。

PowerShell 会保留目录、变量和交互程序。支持 Ctrl+C、关闭进程树、GUI 与 CLI 访问同一终端。关闭面板不会结束进程。当前是文本输入输出面板，不是完整的全屏终端模拟器。

![持续终端：实际命令输出与 Agent 目标输入](docs/images/terminal.png)

## 会话记忆与资料库

侧栏 **会话记忆** 可以检查历史摘要、检索原始对话，并查看上次回答使用的上下文。回答前组合最近最多 8 轮、历史抽取式摘要、最多 4 个相关记忆片段和 5 个资料片段，总输入限制为 32,000 字符。压缩不会删除原始聊天记录，记忆按会话隔离。

侧栏 **资料库** 添加 UTF-8 文本、Markdown、CSV、JSON、JSONL、LOG、PDF 或 DOCX。每份最多 5 MB / 30 万字符，PDF 最多 100 页；扫描件暂不支持 OCR。上传后自动用于当前对话，也可取消挂载。其他对话需要自行勾选后才能检索内容。

普通对话直接提问即可使用资料；检索预览展示来源和排序分数。相关片段会发送给配置的模型。检索采用本地 Model2Vec/POTION 多语言静态向量与 BM25 的 RRF 排名融合，保留关键词精确匹配并补充语义候选；模型未安装时明确回退到关键词。分数不是置信度，不保证所有改写都能召回。只保留统一资料库，旧检索适配器共用该存储；旧 Chroma 内容需重新导入原文件。

![资料库上传、挂载与检索预览](docs/images/library.png)

## 项目工作区

侧栏 **项目** 可以把围绕同一目标的多个对话归在一起。每个项目保存独立的工作指令和共享资料；项目内的新对话会自动沿用这些设置，普通回答与任务规划使用相同的项目上下文。侧栏按项目分组展示会话，也可以随时把当前会话移入项目或移出项目。

项目工作指令适合保存长期约定，例如输出格式、受众、术语和验收标准。它不能覆盖系统安全策略、工具权限或当前消息中的明确要求。共享资料仍通过本地资料库检索，原始文件不会因移出项目而删除。

![项目工作区：项目指令与共享资料](docs/images/project.png)

## 专家模式

侧栏 **专家配置** 提供研究分析、软件工程、内容与沟通、数据分析四个通用预设。可为其他领域组合角色要求、流程、已安装技能、可信工具和资料，也可导入导出 JSON 配置。每次普通对话和每次任务都能在输入区独立选择专家，并保存所选版本快照；对话建议创建复杂任务时，也会在有明确匹配时提供专家选项。专家配置不修改已有审批权限。

顶部普通对话/任务模式切换始终吸顶。专家配置作用于两种模式及终端 Agent，无需为使用专业资料另建任务。

轻量语义检索一次性安装：

```powershell
python -m pip install -r integrations/retrieval/requirements.txt
python scripts/setup_retrieval.py
```

模型约 530 MB，CPU 本地运行，正常检索不联网下载或发送嵌入请求。论文依据、领域扩展方法和实测边界见 [专家模式与检索](https://weiyu687.github.io/EduClaw/Expert-Mode.html)。可扩展的结构不等于已经具备所有专业的专家水平，每个新领域仍需资料与实际验收。

## GUI 与 CLI 对照

输入 `/帮助` 或 `/help` 查看常用指令，使用 `/帮助 高级` 或 `/help advanced` 查看完整中英文对照。命令名不区分英文大小写。路径、代码、会话 ID 和确认词保留原样。

| 中文 | English | 用途 |
| --- | --- | --- |
| `/项目` | `/projects` | 列出项目 |
| `/资料库 搜索 预算` | `/library search 预算` | 在已挂载资料中检索 |
| `/流程 2` | `/flow 2` | 核对任务步骤和输出 |
| `/状态` | `/progress` | 查看选中任务的进度 |
| `/恢复` | `/unpause` | 解除任务暂停 |

`/status ID` 与 `/resume ID` 用于运行记录，分别对应 `/运行状态 ID` 和 `/恢复运行 ID`。


| 想做的事 | GUI | CLI |
| --- | --- | --- |
| 普通对话 | 普通对话输入框 | `/聊天`，或 `/chat 消息` |
| 选择会话 | 左侧历史对话 | `/sessions`、`/use ID` |
| 管理项目上下文 | 侧栏“项目” | `/projects`、`/project-new`、`/project-use`、`/project-instructions` |
| 创建自动任务 | 任务模式输入目标 | `/agent 目标` |
| 查看任务与结果 | 任务列表、可视化流程、结果证据 | `/任务`、`/流程 任务编号`、`/状态`、`/结果` |
| 调整审批模式 | 权限与文件 | `/autonomy strict`、`balanced`、`autonomous` |
| 操作持续终端 | 终端面板 | `/term` 查看用法 |
| 浏览技能与工具 | 技能库、工具库 | `/skills`、`/tool-sync`、`/permissions` |
| 搜索与安装在线 Skill | 技能库 → 在线发现 → 搜索网络 → 安装并加入 | `/skill-search 关键词`、`/skill-install anthropic-技能名` |
| 检查会话记忆 | 会话记忆 | `/memory [检索词]` |
| 添加与检索资料 | 资料库 | `/library add 路径`、`/library search 问题` |
| 配置与选择专业领域 | 侧栏“专家配置”；对话/任务输入区逐次选择 | `/expert use ID`、`/expert off`、`/expert import JSON路径` |

使用同一个数据目录和会话，才能在两端看到相同记录。[完整指令参考](https://weiyu687.github.io/EduClaw/Commands.html)。

## 开发与验证

界面使用 TypeScript、React、Vite；后端使用 Python、LangGraph、MCP 和 SQLite。工具契约与权限网关共同约束调用，任务账本记录执行认领和结果。Skills 提供方法，不授予权限。

工具库现支持网页正文读取 `web_fetch`、GitHub 公开仓库检索 `github_repository_search` 和 IANA 时区时间查询 `current_time`，并保留新闻、Wikipedia、文件、数据、终端等工具。在线 Skill 从 [Anthropic 官方 Skills 仓库](https://github.com/anthropics/skills)的精选目录检索；安装会记录来源版本，保存到本机数据目录。GUI 和 CLI 都会安装并挂载到当前会话。远程 Skill 是外部工作指引，不能自动扩大工具权限，附带脚本也不会因安装或挂载而运行。

```powershell
npm test --prefix web
npm run build --prefix web
python -m pytest -q
python -m scripts.windows_skill_flow_e2e
```

Windows 验收覆盖真实浏览器交互、CLI、MCP、文件、Docker 计算及持续终端。部分脚本需要模型网络连接和 Docker；详细环境、范围与日志见[测试与开发](https://weiyu687.github.io/EduClaw/Development.html)。

## 当前边界

- 当前为持续开发版，主要验证 Windows 本机使用；尚无桌面安装包、多用户部署或完整生产安全审计。
- 任意第三方 MCP 工具发现不等于可执行，仍需契约、权限与适配测试；没有通用工具一键安装。
- 公开新闻来自 RSS，资料检索使用 Wikipedia；网络可用性和覆盖范围有限，摘要不代表阅读全文。
- 记忆采用有损抽取摘要及轻量混合召回，仍会漏召回或误召回；项目可共享明确选择的资料和指令，但尚无自动生成的跨会话个人画像。

欢迎通过 [Issues](https://github.com/weiyu687/EduClaw/issues) 提交复现步骤、使用场景或建议；提交日志前请移除密钥与私人数据。第三方技能的许可证和固定来源保留在对应目录；仓库根目录目前没有独立 LICENSE 文件，不在本文重新声明整体许可。

## English

EduClaw is a personal AI agent for learning, research, and everyday work. The local TypeScript/React interface combines multi-turn chat, public search, traceable tasks, Skills/MCP integrations, and a persistent Windows terminal agent. Users choose per-session approval modes; terminal access uses the current Windows account's permissions.

This is an actively developed Windows-first project. See the [documentation](https://weiyu687.github.io/EduClaw/) for setup, current limitations, and real end-to-end test workflows.
