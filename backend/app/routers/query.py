from fastapi import APIRouter, HTTPException, Depends
from app.schemas.query_schema import QueryRequest, QueryResponse, SourceChunk
from app.services.retriever import retrieve_chunks
from app.services.generation import generate_answer
from app.services.history_service import save_exchange, get_recent_history
from app.dependencies.auth import get_current_user

router = APIRouter()

VALID_CATEGORIES = {"consumer", "employment", "property", "contract"}


@router.post("/query", response_model=QueryResponse)
def query_legal_assistant(request: QueryRequest, current_user: dict = Depends(get_current_user)):
    if request.category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid category. Must be one of: {', '.join(VALID_CATEGORIES)}"
        )

    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    user_id = current_user["user_id"]

    # Pull recent exchanges in this category to use as conversation context
    recent_history = get_recent_history(user_id, request.category, limit=3)

    chunks = retrieve_chunks(request.query, request.category, k=request.top_k)
    result = generate_answer(request.query, chunks, chat_history=recent_history)

    sources = []
    cited_chunk_ids = []
    if result["in_scope"]:
        sources = [
            SourceChunk(
                chunk_id=c["chunk_id"],
                act_name=c["act_name"],
                section=c["section"],
                text_snippet=c["text"][:200] + ("..." if len(c["text"]) > 200 else "")
            )
            for c in chunks
        ]
        cited_chunk_ids = [c["chunk_id"] for c in chunks]

    # Save this exchange so it's available as history for future queries
    save_exchange(
        user_id=user_id,
        query=request.query,
        response=result["answer"],
        category=request.category,
        cited_chunk_ids=cited_chunk_ids
    )

    return QueryResponse(
        answer=result["answer"],
        in_scope=result["in_scope"],
        sources=sources,
        follow_up_questions=result["follow_up_questions"],
        category=request.category
    )
