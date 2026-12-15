"""Check command resolution independently of the model and the user's data."""

import pytest

from core.commands import ALIASES, normalize_command
from core.gui.commands import command_catalog
from core.security.cli_ux import help_response

pytestmark = pytest.mark.unit


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("/项目", "/projects"),
        ("/project", "/projects"),
        ("/任务 2", "/任务 2"),
        ("/WORKFLOW 2", "/任务 2"),
        ("/resume AbC", "/resume AbC"),
        ("/unpause 3", "/恢复 3"),
        ("/status CaseID", "/status CaseID"),
        ("/progress 1", "/状态 1"),
        ("/终端 发送 AbC Write-Output 'A  B'", "/term send AbC Write-Output 'A  B'"),
        (r'/资料库 添加 "C:\My Files\A.md"', r'/library add "C:\My Files\A.md"'),
        ("/资料库 搜索 添加 新项目", "/library search 添加 新项目"),
        ("/专家 使用 Data-Team", "/expert use Data-Team"),
        ("/设置工具权限 ToolName 询问", "/tool-mode ToolName ask"),
        ("/审批模式 自主", "/autonomy autonomous"),
        ("/授权读取 CaseToken 本次", "/permit CaseToken once"),
        ("/帮助更多", "/帮助更多"),
        ("请解释 /确认", "请解释 /确认"),
    ],
)
def test_command_resolution(text, expected):
    assert normalize_command(text) == expected


def test_aliases_are_unique_and_help_is_local():
    tokens = [token for key, names in ALIASES.items() for token in (key, *names)]
    assert len(tokens) == len(set(tokens))
    assert help_response("/帮助 高级") == help_response("/help advanced")
    assert "/搜索技能" in help_response("/帮助 高级")


def test_dashboard_actions_have_unambiguous_cli_names():
    seen = set()
    for row in command_catalog():
        for name in [row["command"], *row["aliases"]]:
            assert name not in seen
            seen.add(name)
            assert normalize_command(name).split()[0] in ALIASES
    assert {"/help", "/帮助", "/skills", "/技能", "/终端", "/term"} <= seen
