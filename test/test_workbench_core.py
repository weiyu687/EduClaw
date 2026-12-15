"""Check local persistence, lexical retrieval and skill discovery without a model."""

import pytest

from core.skills import registry_for
from core.state import StateManager
from core.state.retrieval import chunks, lexical_rank

pytestmark = pytest.mark.integration


def test_reopen_workbench_state(tmp_path):
    path = tmp_path / "educlaw_state.sqlite3"
    StateManager(path).ensure_session("local")
    with StateManager(path)._connection() as db:
        assert db.execute("SELECT id FROM sessions").fetchone()[0] == "local"


def test_local_skill_and_chinese_retrieval(tmp_path):
    skill = tmp_path / "installed-skills" / "budget" / "SKILL.md"
    skill.parent.mkdir(parents=True)
    skill.write_text("---\nname: 预算\n---\n核对项目预算", encoding="utf8")
    assert any(item["id"] == "budget" for item in registry_for(tmp_path).list())
    rows = [
        {"id": str(i), "text": text} for i, text in enumerate(chunks("园艺指南" + "项目预算", 4, 0))
    ]
    assert lexical_rank("预算", rows, 1)[0]["text"] == "项目预算"
