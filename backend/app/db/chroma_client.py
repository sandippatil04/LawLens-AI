import chromadb
import os
from dotenv import load_dotenv

load_dotenv()

_client = chromadb.PersistentClient(
    path=os.getenv("CHROMA_PERSIST_DIR", "../vector_store/chroma_db")
)


def get_collection(category: str):
    """One Chroma collection per legal category (consumer, employment, property, contract)."""
    return _client.get_or_create_collection(name=f"legal_{category}")
