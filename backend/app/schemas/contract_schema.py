from pydantic import BaseModel


class KeyClause(BaseModel):
    title: str
    explanation: str
    risk_level: str  # "low" | "medium" | "high"


class ContractAnalysisResponse(BaseModel):
    document_type: str
    summary: str
    key_clauses: list[KeyClause]
    red_flags: list[str]
    recommended_questions: list[str]
