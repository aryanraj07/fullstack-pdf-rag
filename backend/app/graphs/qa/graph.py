# qa chains
# here the qa chain will be invoked 
from dotenv import load_dotenv
load_dotenv()
from langgraph.graph import StateGraph,START,END
from app.graphs.qa.state import QaState
from app.graphs.qa.nodes import (
     prepare_question,
    retrieve_documents,
    generate_answer
)
def build_qa_graph(checkpointer):
    

    workflow=StateGraph(QaState)
    workflow.add_node(
        "prepare_question",
        prepare_question
    )
    workflow.add_node(
        "retrieve_documents",
        retrieve_documents
    )
    workflow.add_node(
        "generate_answer",
        generate_answer
    )
    workflow.add_edge(
        START,
        "prepare_question"
    )
    workflow.add_edge(
        "prepare_question",
        "retrieve_documents"
    )
    workflow.add_edge(
        "retrieve_documents",
        "generate_answer"
    )
    workflow.add_edge(
        "generate_answer",
        END
    )
    return workflow.compile(checkpointer=checkpointer)









