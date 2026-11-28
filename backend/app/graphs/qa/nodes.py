# Prepare question
from app.graphs.qa.state import QaState
import asyncio
from langchain_core.messages import HumanMessage,AIMessage
from app.vectorstore.pg_vector import connect_to_pgvector
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI
async def prepare_question(state:QaState):
    print(QaState.__annotations__)
    question=state["query"].strip()
    if not question:
                raise ValueError("Question cannot be empty")
    return {
          "query":question,
            "messages":[HumanMessage(content=question)],
            "error":None
    }
# retrieve relevant chunks
async def retrieve_documents(state:QaState):
        print("Debugging retrieve state")
        print(state)
        print(f"id: {state}")
        vectorstore=connect_to_pgvector()
        print("document id is ",state["document_id"])
        retrieved_docs=await vectorstore.asimilarity_search(query=state["query"],
                                 k=5,
                                filter={
            "document_id": state["document_id"],
            "user_id": state["user_id"],
        },
       
        )
        return {
                "retrieved_docs":retrieved_docs
        }
async def generate_answer(state: QaState)->dict:

    retrieved_docs = state["retrieved_docs"]

    if not retrieved_docs:
        answer = "I couldn't find relevant information in the selected PDF."

        return {
            "answer": answer,
            "sources": [],
            "messages": [AIMessage(content=answer)],
        }

    context_parts = []
    sources = []
    seen_sources = set()

    # 1. Build context and sources
    for doc in retrieved_docs:
        page_number = doc.metadata.get("page_number", "Unknown")
        source_name = doc.metadata.get("source", "Unknown")

        context_parts.append(
            f"[Page {page_number}]\n{doc.page_content}"
        )

        source_key = (source_name, page_number)

        if source_key not in seen_sources:
            sources.append({
                "source": source_name,
                "page_number": page_number,
                "document_id": state["document_id"],
            })
            seen_sources.add(source_key)

    # 2. Build context ONCE, outside the loop
    context = "\n\n---\n\n".join(context_parts)

    # 3. Conversation history
    previous_messages = state.get("messages", [])[:-1]

    history = "\n".join(
        f"{message.type}: {message.content}"
        for message in previous_messages[-10:]
    )

    if not history:
        history = "No previous conversation."

    # 4. Prompt
    prompt = ChatPromptTemplate.from_messages([
        ("system", """
You are a helpful PDF question-answering assistant.

Answer using ONLY information provided in the PDF context.

Rules:
1. Do not invent information.
2. If the answer is not in the context, say so.
3. Use conversation history to understand follow-up questions.
4. PDF context is the factual source.
5. Cite pages using [Page X].
6. Give a clear, structured answer.
7. Do not cite unsupported pages.

Previous conversation:
{history}

PDF context:
{context}
"""),
        ("human", "{question}")
    ])

    # 5. Invoke the LLM ONCE
    llm = ChatOpenAI(
        model="gpt-4o-mini",
        temperature=0,
        max_retries=2,
    )

    chain = prompt | llm

    response = await chain.ainvoke({
        "history": history,
        "context": context,
        "question": state["query"],
    })

    answer = response.content

    return {
        "answer": answer,
        "sources": sources,
        "messages": [AIMessage(content=answer)],
    }