from langgraph.graph import add_messages
from typing import Annotated,List,TypedDict,Optional
from langchain_core.messages import AnyMessage
from langchain_core.documents import Document
from langchain_core.messages import BaseMessage


class QaState(TypedDict):
    # input string
    query:str
    document_id:str
    user_id:str
    # Conversation history
    messages:Annotated[List[BaseMessage],add_messages]
    retrieved_docs:List[Document]
    # output
    answer:str
    sources:list[dict]
    # Error handling
    error: Optional[str]
    











