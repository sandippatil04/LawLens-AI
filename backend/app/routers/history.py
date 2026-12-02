from fastapi import APIRouter, Depends
from app.schemas.history_schema import HistoryResponse, HistoryItem
from app.services.history_service import get_full_history
from app.dependencies.auth import get_current_user

router = APIRouter()


@router.get("/history", response_model=HistoryResponse)
def get_history(current_user: dict = Depends(get_current_user)):
    rows = get_full_history(current_user["user_id"])
    items = [
        HistoryItem(
            id=row["id"],
            query=row["query"],
            response=row["response"],
            category=row["category"],
            created_at=row["created_at"]
        )
        for row in rows
    ]
    return HistoryResponse(items=items)
