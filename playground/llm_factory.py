"""演示 LangChain 模型初始化与工具调用。"""

import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain.agents import create_agent
from langchain_core.tools import tool


load_dotenv()

# 1.获取环境变量
model_name = os.getenv("EDUCLAW_MODEL_NAME")
api_key = os.getenv("EDUCLAW_MODEL_API_KEY")
base_url = os.getenv("EDUCLAW_MODEL_API_URL")

print(f"DEBUG: Model Name is {model_name}")
if not model_name:
    raise ValueError("错误：未能读取到EDUCLAW_MODEL_NAME，请检查.env文件变量名是否正确。")

# 2. 初始化LLM对象
llm = ChatOpenAI(model=model_name, openai_api_key=api_key, openai_api_base=base_url)


# 3. 定义工具
@tool
def lesson_minutes(total: int, used: int) -> int:
    """根据课时总分钟数和已安排分钟数计算剩余时间。"""
    if not 0 <= used <= total:
        raise ValueError("请检查课堂时间分配")
    return total - used


tools = [lesson_minutes]

# 4. 创建 Agent
agent = create_agent(
    model=llm,
    tools=tools,
    system_prompt="你是教师个人助手，使用工具核对课堂时间。",
)


if __name__ == "__main__":
    result = agent.invoke(
        {
            "messages": [
                ("human", "你好"),
                ("ai", "你好！我是AI助手"),
                ("human", "一节课共 40 分钟，已安排 32 分钟，还能给随堂练习留多久？"),
            ]
        }
    )

    print("\nAI回复:")
    print(result["messages"][-1].content)
