from pydantic import BaseModel
from datetime import datetime


class HistoryItem(BaseModel):
    id: str
    query: str
    response: str
    category: str
    created_at: datetime


class HistoryResponse(BaseModel):
    items: list[HistoryItem]
