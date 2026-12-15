"""在沙箱中执行本地 Python 文件。"""

from .docker_executor import DockerExecutor


def run_python_file(py_file_path: str) -> str:
    """运行 Python 本地文件，
    环境仅依赖 Python 3.10 自带标准库，
    """
    executor = DockerExecutor()

    try:
        return executor.run_python_file(py_file_path)
    finally:
        executor.client.close()
