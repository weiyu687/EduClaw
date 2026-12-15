"""Temporary dashboard fixtures shared only by HTTP integration suites."""

from contextlib import closing
import http.client
import json
import threading

import pytest

from core.gui.service import DashboardService
from core.gui.server import DashboardServer
from core.state.manager import StateManager
from core.security.multi_step_graph import MultiStepFlow
from core.security.dag_dependencies import DagStore


@pytest.fixture
def service(tmp_path):
    StateManager(tmp_path / 'educlaw_state.sqlite3').ensure_session('s')
    StateManager(tmp_path / 'educlaw_state.sqlite3').ensure_session('other')
    flow = MultiStepFlow(tmp_path / 'educlaw_multi_checkpoints.sqlite3')
    steps = [{'tool': 'run_python_code', 'arguments': {'code': 'print(42)'}}]
    try:
        task, _ = flow.begin('s', '计算 6×7', steps)
        DagStore(tmp_path / 'educlaw_dag_plans.sqlite3').create('s', task, steps)
    finally:
        flow.close()
    return DashboardService(tmp_path)


@pytest.fixture
def server(service, tmp_path):
    static = tmp_path / 'static'
    static.mkdir()
    (static / 'index.html').write_text('hello')
    server = DashboardServer(tmp_path, static)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield server
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
        assert not thread.is_alive(), "dashboard did not stop"


def call(server, path, *, method='GET', body=None, headers=None):
    with closing(http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=10)) as client:
        client.request(
            method, path, body=json.dumps(body) if body is not None else None, headers=headers or {}
        )
        response = client.getresponse()
        data = response.read()
        return response.status, data, response.getheaders()
