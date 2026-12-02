
from pydantic import BaseModel

class GenerateDocumentRequest(BaseModel):
    document_type: str
    details: str
    instructions: str = ""

class CompareContractResponse(BaseModel):
    summary: str
    clauses: list[dict]
    document_a_type: str = "Contract A"
    document_b_type: str = "Contract B"
