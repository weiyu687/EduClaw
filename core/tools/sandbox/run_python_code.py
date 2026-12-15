"""在沙箱中执行 Python 代码片段。"""

from .docker_executor import DockerExecutor


def run_python_code(code: str) -> str:
    """执行 Python 代码，
    适用于计算、逻辑校验、数据处理等场景，
    环境仅依赖 Python 3.10 自带标准库，
    暂不支持生成文件、绘图、联网等操作。
    """
    executor = DockerExecutor()

    try:
        return executor.run_python_code(code.strip())
    finally:
        executor.client.close()
