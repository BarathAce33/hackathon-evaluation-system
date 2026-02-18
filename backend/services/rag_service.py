import os
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings

# Persistence directory for ChromaDB
CHROMA_PATH = "chroma_db"

def get_embedding_function():
    return HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

def add_to_vector_store(file_path: str, collection_name: str):
    # Load document
    if file_path.endswith(".pdf"):
        loader = PyPDFLoader(file_path)
    else:
        loader = TextLoader(file_path)
    
    documents = loader.load()
    
    # Split text
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len,
        add_start_index=True,
    )
    chunks = text_splitter.split_documents(documents)
    
    # Create/Update Vector Store
    db = Chroma(
        persist_directory=CHROMA_PATH,
        embedding_function=get_embedding_function(),
        collection_name=collection_name
    )
    
    # Add chunks (in batches if needed, but Chroma handles it well)
    db.add_documents(chunks) 
    db.persist()
    print(f"Added {len(chunks)} chunks to {collection_name}")

def retrieve_context(query: str, collection_name: str, k: int = 3):
    db = Chroma(
        persist_directory=CHROMA_PATH,
        embedding_function=get_embedding_function(),
        collection_name=collection_name
    )
    
    results = db.similarity_search_with_relevance_scores(query, k=k)
    return results # List of (Document, score)
