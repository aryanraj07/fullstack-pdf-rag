
# import os
# import asyncio

# from dotenv import load_dotenv
# from rich import print

# from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

# from app.graphs.qa.graph import build_qa_graph

# load_dotenv()

# DB_URL = os.getenv("DATABASE_URL")

# if not DB_URL:
#     raise RuntimeError("DATABASE_URL is missing")


# async def main():

#     thread_id = "pdf-conversation-001"

#     config = {
#         "configurable": {
#             "thread_id": thread_id
#         }
#     }

#     async with AsyncPostgresSaver.from_conn_string(
#         DB_URL
#     ) as checkpointer:

#         await checkpointer.setup()

#         qa_graph = build_qa_graph(checkpointer)

#         result = await qa_graph.ainvoke(
#             {
#                 "query": "Can you explain the second concept you mentioned earlier?",
#                 "document_id": "f7a6ee8f-f013-498a-bd15-ea43c5ca2590",
#             },
#             config=config
#         )

#         print("\nQUESTION:")
#         print(result["query"])

#         print("\nANSWER:")
#         print(result["answer"])

#         print("\nSOURCES:")
#         for source in result["sources"]:
#             print(source)


# if __name__ == "__main__":
#     asyncio.run(main())

import os
import asyncio
import selectors

from dotenv import load_dotenv
from rich import print

from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

from app.graphs.qa.graph import build_qa_graph

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")

if not DB_URL:
    raise RuntimeError("DATABASE_URL is missing")


async def main():

    thread_id = "f7a6ee8f-f013-498a-bd15-ea43c5ca2590"

    config = {
        "configurable": {
            "thread_id": thread_id
        }
    }

    async with AsyncPostgresSaver.from_conn_string(
        DB_URL
    ) as checkpointer:

        await checkpointer.setup()

        qa_graph = build_qa_graph(checkpointer)

        result = await qa_graph.ainvoke(
            {
                "query": "Can you explain the second concept you mentioned earlier?",
                "document_id": "f7a6ee8f-f013-498a-bd15-ea43c5ca2590",
            },
            config=config
        )

        print("\nQUESTION:")
        print(result["query"])

        print("\nANSWER:")
        print(result["answer"])

        print("\nSOURCES:")
        for source in result["sources"]:
            print(source)


if __name__ == "__main__":
    asyncio.run(main(), loop_factory=lambda: asyncio.SelectorEventLoop(
            selectors.SelectSelector()
        ))

