"""A missing task ID may never select an arbitrary task."""

import pytest

from core.usr.recovery import resolve_continuation

pytestmark = pytest.mark.unit


@pytest.mark.parametrize("status", ["planning", "pending"])
def test_single_candidate_ignores_finished_tasks(status):
    tasks = [{"id": "done", "status": "completed"}, {"id": "active", "status": status}]
    task_id, message = resolve_continuation(iter(tasks))
    assert task_id == "active"
    assert "active" in message


def test_no_candidate_points_to_task_list():
    task_id, message = resolve_continuation([{"id": "done", "status": "completed"}])
    assert task_id is None
    assert "/task-list" in message


def test_ambiguous_choice_lists_candidates_without_resuming():
    tasks = [{"id": "first", "status": "planning"}, {"id": "second", "status": "pending"}]
    task_id, message = resolve_continuation(tasks)
    assert task_id is None
    assert "first" in message and "second" in message
    assert "/task-continue" in message
