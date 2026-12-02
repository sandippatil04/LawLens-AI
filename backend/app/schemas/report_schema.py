from pydantic import BaseModel


class ReportSource(BaseModel):
    act_name: str
    section: str
    text_snippet: str = ""


class QAReportRequest(BaseModel):
    query: str
    answer: str
    category: str
    sources: list[ReportSource] = []
