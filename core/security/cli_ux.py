"""deterministic, fail-closed CLI intent helpers.

No LLM is involved in approval or task selection.
"""

import re
from core.commands import alias_guide, normalize_command

HELP = '''EduClaw 命令速查 · 教师个人助手
  /聊天 为五年级设计一道分数比较题，附解题思路和常见误区。
  /帮助 或 /help                 查看常用操作，/帮助 高级 查看全部中英文对照
  /聊天 或 /chat                 切换到对话，附加文字可单次提问
  /任务模式 或 /task-mode        切换到任务模式
  /流程 或 /flow [编号]          查看步骤、输入和输出
  /技能 或 /skills              查看已安装技能
  /搜索技能 或 /skill-search    搜索在线技能
  /安装技能 或 /skill-install   按技能 ID 安装并加入当前会话
  /工具 或 /tools               查看工具列表
  /library                     资料库：list / add 路径 / search 问题 / mount ID / unmount ID / remove ID
  /memory [检索词]             会话摘要、上下文预算与相关记忆
  /expert                     专家模式：list / use ID / off / show / status / import JSON路径 / remove ID
  /autonomy [模式]             当前对话：strict / balanced / autonomous（需明确确认）
  /term                        持续终端：目录、交互输入、Agent 控制、读取输出和停止
  /terminal <JSON>              指定 cwd、command、timeout_seconds 准备终端命令
  /agent <目标>                 自动规划、选择能力并执行已允许的低风险步骤
  /tool-approve <编号>           审阅等待权限的步骤；终端核对目录和命令后输入 EXECUTE
  /mcp-tools [配置文件]          发现标准 MCP 服务工具；发现本身不授予执行权限
  /tool-modes                   查看与 GUI 共用的工具策略和工作目录
  /tool-mode <工具> auto|ask|deny 设置自动、每步确认或禁用；代码不能自动批准
  /任务 /状态 /结果              多步骤任务列表、进度、可读结果
  /任务 <编号>                  按名称列表选择任务；多任务时必须明确选择
  /继续 /允许 /拒绝             预览代码、授权当前读取、拒绝当前步骤
  /重规划 /确认 /取消           起草、确认或取消当前任务的重规划
  查看状态 / 查看结果 / 继续      自然语言等价入口；代码仍需 EXECUTE 确认
  /debug                        当前任务内部标识与检查点诊断
  /暂停 /恢复 /取消任务          持久暂停、安全恢复预览、取消当前任务
  /诊断 /失败                   检查恢复证据、查看失败分类；不自动重放
  /tool-contracts               检查工具连接与契约，也可说“检查工具契约”
  直接输入任务目标                 自然语言执行
  继续刚才的任务 / /task-continue   恢复当前会话唯一待处理任务
  批准 / 拒绝                    处理当前会话唯一待审批任务（仍需 EXECUTE）
  /task-list                     列出当前会话待处理任务
  /task-status <ID>              查看任务状态
  /task-continue <ID>            恢复指定任务
  /approve <ID> / /deny <ID>      审批指定任务
  /sessions / /use <ID>          列出与切换会话
  /projects / /project-show      列出项目或查看当前项目
  /project-new <名称>            创建项目并加入当前会话
  /project-use <编号或名称>       把当前会话加入项目
  /project-off                   把当前会话移出项目
  /project-instructions <内容>    设置项目工作指令
  /help advanced                 查看开发者及兼容命令
  exit                           退出
工具调用遵循当前会话审批模式和工具权限。'''

ADVANCED_HELP = (
    '''兼容及开发者命令（高级）
/multi /multi-status /multi-approve /multi-deny
/flow-code /flow-status /flow-approve /flow-deny
/auto on|off /auto-status
/code-propose /code-approve /code-deny /code-status
/permissions /permit /deny-read /allow-read /revoke-read
/skills /agent-step-run /agent-step-approve /agent-step-result
/step-run /step-approve /step-result
/plan-new /plans /plan /plan-approve /plan-reject
/task-new /tasks /task /step /task-events /task-cancel
/new /use /sessions /runs /events /status /interrupted /resume /approve-resume'''
    + '\n\n'
    + alias_guide()
)


def natural_control(text):
    """Recognize only short, standalone user commands; never parse task descriptions."""
    s = re.sub(r'[。！!？?\s]+$', '', text.strip())
    if s in (
        '继续刚才的任务',
        '继续上一个任务',
        '继续之前的任务',
        '继续任务',
        '恢复刚才的任务',
        '恢复上一个任务',
        '你可以继续刚才的任务吗',
        '可以继续刚才的任务吗',
        '能继续刚才的任务吗',
        '请继续刚才的任务',
        '帮我继续刚才的任务',
        '继续刚才那个任务',
    ):
        return 'continue'
    if s in ('批准', '同意', '批准当前任务', '同意执行', '批准这一步'):
        return 'approve'
    if s in ('拒绝', '不同意', '拒绝当前任务', '取消这一步'):
        return 'deny'
    return None


def unique_task(rows, statuses):
    """Select only if exactly one eligible task exists in the active session."""
    eligible = [r for r in rows if r['status'] in statuses]
    return eligible[0]['id'] if len(eligible) == 1 else None


def route_shortcut(text, rows):
    """Return (command, explanation). Ambiguity never silently selects a task."""
    intent = natural_control(text)
    if intent is None:
        return None, None
    statuses = ('pending', 'planning') if intent == 'continue' else ('pending',)
    selected = unique_task(rows, statuses)
    if selected:
        command = {'continue': '/task-continue', 'approve': '/approve', 'deny': '/deny'}[intent]
        return f'{command} {selected}', None
    eligible = [r for r in rows if r['status'] in statuses]
    if not eligible:
        return None, '当前会话没有符合条件的任务；可使用 /task-list 查看。'
    details = '\n'.join(f"  {r['id']} | {r['status']}" for r in eligible)
    return None, '存在多个符合条件的任务，请指定任务ID：\n' + details


def help_response(command):
    """Handle all /help and /? variants locally, without invoking the LLM."""
    parts = normalize_command(command.strip()).split()
    if not parts or parts[0] not in ('/help', '/?'):
        return None
    if len(parts) == 1:
        return HELP
    if len(parts) == 2 and parts[1] in ('advanced', 'all'):
        return ADVANCED_HELP
    return '无效的帮助参数。用法：/help 或 /help advanced'
