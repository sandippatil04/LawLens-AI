from app.db.chroma_client import get_collection
from app.services.embedding_service import embed_text


def retrieve_chunks(query: str, category: str, k: int = 5) -> list[dict]:
    collection = get_collection(category)
    query_vector = embed_text(query)

    results = collection.query(
        query_embeddings=[query_vector],
        n_results=k
    )

    if not results["ids"][0]:
        return []

    chunks = []
    for i in range(len(results["ids"][0])):
        chunks.append({
            "chunk_id": results["ids"][0][i],
            "text": results["documents"][0][i],
            "section": results["metadatas"][0][i].get("section", "N/A"),
            "act_name": results["metadatas"][0][i].get("act_name", "Unknown"),
        })
    return chunks
