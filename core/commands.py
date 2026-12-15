"""Shared command vocabulary. Only command tokens are translated, never user data."""

# Existing handler names remain stable. Run IDs and focused workflow steps
# belong to different namespaces, so /resume and /unpause must stay distinct.
ALIASES = {
    "/help": ('/帮助', '/?'),
    "/chat": ('/聊天',),
    "/task-mode": ('/任务模式',),
    "/history": ('/对话记录',),
    "/new": ('/新建',),
    "/sessions": ('/会话',),
    "/use": ('/切换会话',),
    "/rename-session": ('/重命名会话',),
    "/rename-task": ('/重命名任务',),
    "/delete-session": ('/删除会话',),
    "/delete-task": ('/删除任务',),
    "/delete-confirm": ('/确认删除',),
    "/delete-cancel": ('/取消删除',),
    "/projects": ('/项目', '/project'),
    "/project-new": ('/新建项目',),
    "/project-use": ('/切换项目',),
    "/project-show": ('/当前项目',),
    "/project-off": ('/移出项目',),
    "/project-instructions": ('/项目指令',),
    "/library": ('/资料库',),
    "/memory": ('/记忆',),
    "/expert": ('/专家',),
    "/autonomy": ('/审批模式',),
    "/term": ('/终端',),
    "/terminal": ('/单次终端',),
    "/agent": ('/自动任务',),
    "/tool-approve": ('/审批工具',),
    "/mcp-tools": ('/发现工具',),
    "/tool-modes": ('/工具权限',),
    "/tool-mode": ('/设置工具权限',),
    "/skills": ('/技能',),
    "/skill-search": ('/搜索技能',),
    "/skill-install": ('/安装技能',),
    "/tool-inbox": ('/工具', '/tools'),
    "/tool-sync": ('/同步工具',),
    "/tool-review": ('/知悉工具',),
    "/tool-info": ('/工具详情',),
    "/tool-contracts": ('/工具契约',),
    "/permissions": ('/权限',),
    "/permission-set": ('/设置权限',),
    "/permission-info": ('/权限详情',),
    "/permission-reset": ('/重置权限',),
    "/permission-requests": ('/权限申请列表',),
    "/permission-request": ('/申请权限',),
    "/permission-confirm": ('/确认权限',),
    "/permission-cancel": ('/取消权限申请',),
    "/permit": ('/授权读取',),
    "/deny-read": ('/拒绝读取',),
    "/allow-read": ('/允许读取',),
    "/revoke-read": ('/撤销读取',),
    "/agent-pending": ('/待处理请求',),
    "/agent-cancel": ('/取消请求',),
    "/recovery-status": ('/恢复状态',),
    "/recovery-check": ('/恢复检查',),
    "/runs": ('/运行记录',),
    "/events": ('/运行事件',),
    "/status": ('/运行状态',),
    "/interrupted": ('/中断记录',),
    "/resume": ('/恢复运行',),
    "/approve-resume": ('/批准恢复',),
    "/task-list": ('/待处理任务',),
    "/task-continue": ('/继续任务',),
    "/task-replan": ('/重新规划任务',),
    "/task-status": ('/任务状态',),
    "/approve": ('/批准任务',),
    "/deny": ('/拒绝任务',),
    "/task-catalog": ('/任务目录',),
    "/multi": ('/多步计划',),
    "/multi-status": ('/多步状态',),
    "/multi-approve": ('/批准步骤',),
    "/multi-deny": ('/拒绝步骤',),
    "/multi-result": ('/步骤结果',),
    "/multi-results": ('/全部结果',),
    "/multi-pause": ('/暂停多步任务',),
    "/multi-recover": ('/恢复多步任务',),
    "/multi-cancel": ('/取消多步任务',),
    "/multi-diagnose": ('/诊断多步任务',),
    "/multi-dag": ('/依赖图',),
    "/multi-replan": ('/多步重规划',),
    "/multi-replan-status": ('/重规划状态',),
    "/multi-replan-approve": ('/批准重规划',),
    "/multi-replan-deny": ('/拒绝重规划',),
    "/goal-status": ('/目标状态',),
    "/goal-spec": ('/目标说明',),
    "/flow-code": ('/代码流程',),
    "/flow-status": ('/流程状态',),
    "/flow-approve": ('/批准流程',),
    "/flow-deny": ('/拒绝流程',),
    "/auto": ('/自动模式',),
    "/auto-status": ('/自动模式状态',),
    "/code-propose": ('/提议代码',),
    "/code-approve": ('/批准代码',),
    "/code-deny": ('/拒绝代码',),
    "/code-status": ('/代码状态',),
    "/agent-step-run": ('/运行代理步骤',),
    "/agent-step-approve": ('/批准代理步骤',),
    "/agent-step-result": ('/代理步骤结果',),
    "/step-run": ('/运行步骤',),
    "/step-approve": ('/确认步骤',),
    "/step-result": ('/查看步骤结果',),
    "/plan-new": ('/新建计划',),
    "/plans": ('/计划列表',),
    "/plan": ('/计划详情',),
    "/plan-approve": ('/批准计划',),
    "/plan-reject": ('/拒绝计划',),
    "/task-new": ('/新建手动任务',),
    "/tasks": ('/手动任务列表',),
    "/task": ('/手动任务详情',),
    "/step": ('/步骤详情',),
    "/task-events": ('/任务事件',),
    "/task-cancel": ('/取消手动任务',),
    "/debug": ('/调试',),
    "/任务": ('/workflow',),
    "/当前": ('/current',),
    "/状态": ('/progress',),
    "/结果": ('/results',),
    "/继续": ('/continue',),
    "/允许": ('/allow',),
    "/拒绝": ('/reject',),
    "/重规划": ('/replan',),
    "/确认": ('/confirm-replan',),
    "/取消": ('/cancel-replan',),
    "/暂停": ('/pause',),
    "/恢复": ('/unpause',),
    "/取消任务": ('/cancel-task',),
    "/诊断": ('/diagnose',),
    "/失败": ('/failures',),
    "/流程": ('/flow',),
}

LOOKUP = {token: name for name, variants in ALIASES.items() for token in (name, *variants)}
SUBCOMMANDS = {
    "/help": {"高级": "advanced", "全部": "all"},
    "/library": {
        "列表": "list",
        "添加": "add",
        "搜索": "search",
        "挂载": "mount",
        "卸载": "unmount",
        "删除": "remove",
    },
    "/expert": {
        "列表": "list",
        "使用": "use",
        "关闭": "off",
        "详情": "show",
        "状态": "status",
        "导入": "import",
        "删除": "remove",
    },
    "/term": {
        "打开": "open",
        "列表": "list",
        "读取": "read",
        "发送": "send",
        "代理": "agent",
        "批准": "approve",
        "中断": "interrupt",
        "关闭": "close",
        "信任": "trust",
        "撤销": "revoke",
    },
    "/autonomy": {"严格": "strict", "平衡": "balanced", "自主": "autonomous"},
    "/auto": {"开启": "on", "关闭": "off"},
}

# These modes follow an opaque identifier. Do not translate the identifier itself.
MODES = {
    "/tool-mode": {"自动": "auto", "询问": "ask", "禁用": "deny"},
    "/permission-set": {"自动": "auto", "询问": "always_ask", "禁用": "deny"},
    "/permit": {"本次": "once", "会话": "session", "永久": "always"},
}


def normalize_command(text: str) -> str:
    """Resolve exact aliases without changing paths, JSON, IDs or command payloads."""
    if not text.startswith("/"):
        return text
    token, *tail = text.split(maxsplit=1)
    name = LOOKUP.get(token.lower(), token)
    if not tail:
        return name
    arguments = tail[0]
    if name in SUBCOMMANDS:
        action, *rest = arguments.split(maxsplit=1)
        choices = SUBCOMMANDS[name]
        action = choices.get(
            action, action.lower() if action.lower() in choices.values() else action
        )
        arguments = " ".join([action, *rest])
    elif name in MODES:
        parts = arguments.split()
        if len(parts) == 2:
            identifier, mode = parts
            arguments = f"{identifier} {MODES[name].get(mode, mode)}"
    return f"{name} {arguments}"


def command_aliases(command: str) -> list[str]:
    """Return equivalent spellings for a dashboard command or help topic."""
    key = normalize_command(command)
    if key == "/help advanced":
        return ["/帮助 高级", "/help all", "/帮助 全部"]
    return [token for token, target in LOOKUP.items() if target == key and token != command]


def alias_guide() -> str:
    lines = ["中英文指令对照（参数保持原样）"]
    for name, variants in ALIASES.items():
        line = " · ".join((name, *variants))
        choices = SUBCOMMANDS.get(name) or MODES.get(name)
        if choices:
            line += "   " + " / ".join(f"{cn}={en}" for cn, en in choices.items())
        lines.append(line)
    return "\n".join(lines)
