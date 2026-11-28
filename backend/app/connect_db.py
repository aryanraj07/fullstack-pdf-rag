import os
from dotenv import load_dotenv
from langchain_postgres import PGVector
from langchain_openai import OpenAIEmbeddings
load_dotenv()
DATABASE_URL=os.getenv("SUPABASE_DATABASE_URL")
embeddings=OpenAIEmbeddings(model="text-embedding-3-small")
def connect_to_supabase():
    vectorstore=PGVector(
        embeddings=embeddings,
        collection_name="production_docs",
        connection=DATABASE_URL,
        use_jsonb=True
    )
    return vectorstore
# test connection
async def verify_connection(vectorstore):
    """ Verify the connnection"""
    from langchain_core.documents import Document
    # Add a test document
    test_doc=Document(
        page_content="This is a test document to verify supabase connection",
        metadata={"test":True})
    try:
        ids=vectorstore.add_documents([test_doc])
        print(f"Added test document {ids[0]}")
        # Search for it
        results=await vectorstore.similarity_search("test document")
        if results:
            print(f"Search works {results[0].page_content}")
                    #  clean up
        else:
            print("❌ No search results found!")
            return False                    
        vectorstore.delete(ids)
        print(f"Cleanup complete")
        return True
    
    
    except Exception as e:
        print(f"Error ❌:{e}")
        return False
if __name__ == "__main__":

    try:
        vectorstore = connect_to_supabase()

        print("Checking Supabase connection...")

        if verify_connection(vectorstore):
            print("\n🎉 Supabase Vector Store is working!")
        else:
            print("\n❌ Supabase verification failed!")

    except Exception as e:
        print(f"❌ Failed to initialize Supabase: {e}")
    
     

        
        
        
    

