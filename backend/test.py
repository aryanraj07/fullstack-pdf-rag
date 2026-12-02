import os
from dotenv import load_dotenv
from langchain_aws import ChatBedrockConverse

load_dotenv()

llm = ChatBedrockConverse(
    model="anthropic.claude-sonnet-4-6",
    region_name=os.getenv("AWS_REGION"),
    temperature=0,
    max_tokens=1024,
)

result = llm.invoke("Hi, introduce yourself.")

print(result.content)