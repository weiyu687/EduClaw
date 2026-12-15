# 贡献指南

## 准备环境

使用 Python 3.11 和 Node.js 24。在仓库根目录执行以下命令。开发依赖覆盖独立 SDK、测试框架和文档构建。完整工作台另需[安装指南](docs/wiki/Getting-Started.md)中的模型客户端、MCP 和平台依赖。

```powershell
python -m pip install -e ".[dev]"
npm ci --prefix web
```

## 开发和测试

1. 先写一个能复现问题的测试，再修改实现。单元测试用 `pytest.mark.unit`，跨模块、SQLite 或 HTTP 用例用 `pytest.mark.integration`。历史用例尚未全部分层，完整回归使用 `python -m pytest -q`。
2. 用 `tmp_path` 创建独立目录。需要工作台服务时复用 `test/dashboard_support.py`，为网络请求设置超时，在测试结束后关闭服务。真实模型和人工交互放在 `scripts/`。
3. Python 使用 Ruff，前端使用 Prettier。注释解释审批边界、并发约束和失败恢复。保持测试样本原样，包括有意保留的错误代码。
4. 根据变更运行[Windows 验收](docs/wiki/Development.md)，记录环境、结果和未验证的依赖。

```powershell
python -m pytest -q test/test_cli_recovery.py test/test_flow_view.py
python -m pytest -q test/test_app_runtime.py test/test_docs_build.py
ruff format --check educlaw core/gui core/state core/skills core/terminal core/security/step_status.py core/usr/recovery.py test scripts/build_docs.py scripts/runtime_e2e.py
npm run format:check --prefix web
npm test --prefix web
npm run build --prefix web
```

GitHub Actions 在 Windows 上检查上述范围，并将 wheel 装入独立环境运行双应用验收。完整工作台回归和依赖本机工具的验收在配置好的开发机执行。

## 提交与评审

使用 Conventional Commits，按用途拆分提交。标题采用 `type(scope): summary`，例如 `fix(runtime): release operations after failed cleanup`。功能用 `feat`，修复用 `fix`，保持行为的结构调整用 `refactor`，测试、文档和流水线分别用 `test`、`docs` 和 `ci`。

提交前用 `git diff --cached --check` 和 `git diff --cached --stat` 核对范围。排除本机密钥、运行数据库、缓存和私人日志。评审说明应包含复现方式、行为变化、验证结果及兼容性影响。
