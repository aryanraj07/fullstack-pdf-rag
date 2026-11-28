from typing_extensions import Annotated,TypedDict
from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages
from typing import Optional,List
from app.config import get_settings
from langchain_openai import ChatOpenAI

# pdf rag 
# injesiton of pdf
# chunking detect text and images and then chunk texts based if ocr needed then do that
# create collection in vector store
# for chatbot with docuemnts
# recurssive search , fallback semantic search

# hybrid search if required 

# for generating some faqs or important questions with pdf 
# also select format short long similarly 
# also summarizing the pdf and taking out  points from that pdf along with citation
# citations will be in each feature


class AgentState(TypedDict):
    """
    State for production agent
    """
    messages=Annotated[list[BaseMessage],add_messages]
    summary:str
    error:Optional[str]
    retry_count:int
    model_used:str
    questions:List[str]
    answers:List[str]
class ProductionAgent:
    """
    Graceful error handling Langsmit tracing
    """    
    def __init__(self):
        settings=get_settings()
        self.primary_llm=ChatOpenAI(
            model=settings.primary_model,
            temperature=0,
            timeout=30,
            max_retries=0
        )
        self.fallback_llm=ChatOpenAI(
            model=settings.primary_model,
            temperature=0,
            timeout=30,
            max_retries=0
        )
        self.max_retries=settings.max_retries
        self.graph=self.build_graph()
        def build_graph(self):
            """ Build the langgraph state machine"""
        def process_pdf(uploaded_file):
            """ """
            pdf_bytes = uploaded_file.getvalue()
            if not pdf_bytes:
                raise ValueError("Uploaded PDF is empty.")
            if not pdf_bytes.startswith(b"%PDF-"):
                raise ValueError("The uploaded file does not appear to be a PDF.")
             # Generate a unique content hash.
            file_hash = hashlib.sha256(pdf_bytes).hexdigest()
            collection_name = f"pdf_{file_hash[:32]}"
            registry = get_registry()
            


