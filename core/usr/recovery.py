"""Selection policy for /task-continue without an explicit task ID."""

from collections.abc import Iterable, Mapping


def resolve_continuation(tasks: Iterable[Mapping[str, str]]) -> tuple[str | None, str]:
    """Only auto-select an unambiguous resumable task in the current session."""
    choices = [task for task in tasks if task["status"] in ("pending", "planning")]
    if not choices:
        return None, "当前会话没有可继续的任务，请使用 /task-list 查看任务状态。"
    if len(choices) == 1:
        task_id = choices[0]["id"]
        return task_id, f"继续当前会话任务 {task_id}"

    lines = ["存在多个可继续任务，请使用 /task-continue <任务ID> 指定。"]
    lines.extend(f"  {task['id']} | {task['status']}" for task in choices)
    return None, "\n".join(lines)
