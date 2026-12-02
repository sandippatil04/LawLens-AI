import re
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from app.schemas.report_schema import QAReportRequest
from app.services.report_service import generate_qa_report_pdf
from app.dependencies.auth import get_current_user

router = APIRouter()


def _safe_filename(text: str, max_len: int = 40) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", text.strip().lower())[:max_len].strip("_")
    return slug or "legal_report"


@router.post("/report/qa")
def generate_qa_report(request: QAReportRequest, current_user: dict = Depends(get_current_user)):
    pdf_bytes = generate_qa_report_pdf(
        query=request.query,
        answer=request.answer,
        category=request.category,
        sources=[s.model_dump() for s in request.sources]
    )

    filename = f"legal_report_{_safe_filename(request.query)}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
