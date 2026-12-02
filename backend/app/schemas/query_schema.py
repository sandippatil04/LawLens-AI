from pydantic import BaseModel


class QueryRequest(BaseModel):
    query: str
    category: str = "consumer"   # consumer | employment | property | contract
    top_k: int = 5


class SourceChunk(BaseModel):
    chunk_id: str
    act_name: str
    section: str
    text_snippet: str


class QueryResponse(BaseModel):
    answer: str
    in_scope: bool
    sources: list[SourceChunk]
    follow_up_questions: list[str]
    category: str
