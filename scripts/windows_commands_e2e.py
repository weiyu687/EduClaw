"""Exercise bilingual local commands against the real CLI and an isolated project."""

from pathlib import Path
from tempfile import TemporaryDirectory

from scripts.windows_e2e import run_cli


def main():
    with TemporaryDirectory(prefix="educlaw-commands-") as folder:
        commands = [
            "/帮助",
            "/help advanced",
            "/project",
            "/新建项目 Case A",
            "/PROJECTS",
            "/项目指令 保留 MixedCase",
            "/当前项目",
            "/终端 打开",
            "/提议代码 print('CaseABC')",
            "/资料库 列表",
            "/技能",
            "/flow",
            "/skill-install",
            "/不存在",
            "/会话",
            "退出",
        ]
        output, _ = run_cli(Path(folder), commands, "commands")
        for marker in (
            "命令速查",
            "中英文指令对照",
            "暂无项目",
            "Case A",
            "MixedCase",
            "用法：/终端 打开",
            "print('CaseABC')",
            "sandbox",
            "无法查看流程",
            "指令参数不正确",
            "未知指令",
            "未命名会话",
        ):
            assert marker in output, marker
        assert "程序发生错误" not in output
        print("PASS: bilingual CLI, project persistence, catalog and local argument errors")


if __name__ == "__main__":
    main()
