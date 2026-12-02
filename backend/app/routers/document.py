import re

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
)
from fastapi.responses import Response

from app.dependencies.auth import get_current_user
from app.db.database import get_connection
import uuid
from app.schemas.document_schema import (
    GenerateDocumentRequest,
    CompareContractResponse,
)
from app.services.document_service import (
    generate_document_docx,
    extract_pdf_text,
    compare_documents,
)


router = APIRouter()

MAX_FILE_SIZE_MB = 10


# ============================================================
# Generate Legal Document
# ============================================================

@router.post("/generate-document")
def generate_document(
    request: GenerateDocumentRequest,
    current_user: dict = Depends(get_current_user),
):
    if not request.document_type.strip() or not request.details.strip():
        raise HTTPException(
            status_code=400,
            detail="Document type and details are required",
        )

    try:
        # Generate editable Word document
        docx = generate_document_docx(
            request.document_type,
            request.details,
            request.instructions,
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Document generation failed: {exc}",
        )

    # Create a safe filename from document type
    filename = (
        re.sub(
            r"[^a-zA-Z0-9_-]+",
            "_",
            request.document_type.strip(),
        ).strip("_")
        or "legal_document"
    )

    # Record real admin-visible activity in the new database.
    try:
        conn = get_connection(); cur = conn.cursor()
        cur.execute("""CREATE TABLE IF NOT EXISTS legal_activity (id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36), activity_type VARCHAR(50) NOT NULL, details TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL, INDEX idx_la_user_date (user_id, created_at))""")
        cur.execute("INSERT INTO legal_activity (id,user_id,activity_type,details) VALUES (%s,%s,%s,%s)", (str(uuid.uuid4()), current_user["user_id"], "generated_document", request.document_type.strip()))
        conn.commit(); cur.close(); conn.close()
    except Exception:
        pass

    # Return editable .docx file
    return Response(
        content=docx,
        media_type=(
            "application/vnd.openxmlformats-officedocument."
            "wordprocessingml.document"
        ),
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}.docx"'
            )
        },
    )


# ============================================================
# Compare Two Contracts
# ============================================================

@router.post(
    "/compare-contracts",
    response_model=CompareContractResponse,
)
async def compare_contracts(
    file_a: UploadFile = File(...),
    file_b: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    # Only PDF files are supported for contract comparison
    for file in (file_a, file_b):
        if not file.filename:
            raise HTTPException(
                status_code=400,
                detail="Both PDF files are required",
            )

        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are supported",
            )

    # Read uploaded files
    a = await file_a.read()
    b = await file_b.read()

    # Check file size
    max_size = MAX_FILE_SIZE_MB * 1024 * 1024

    if len(a) > max_size or len(b) > max_size:
        raise HTTPException(
            status_code=400,
            detail=f"Each PDF must be {MAX_FILE_SIZE_MB}MB or smaller",
        )

    try:
        # Extract text from both PDFs
        text_a = extract_pdf_text(a)
        text_b = extract_pdf_text(b)

        if not text_a.strip() or not text_b.strip():
            raise ValueError(
                "One or both PDFs contain no readable text"
            )

        # Compare the extracted documents
        result = compare_documents(
            text_a,
            text_b,
        )
        try:
            conn=get_connection();cur=conn.cursor()
            cur.execute("""CREATE TABLE IF NOT EXISTS legal_activity (id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36), activity_type VARCHAR(50) NOT NULL, details TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL, INDEX idx_la_user_date (user_id, created_at))""")
            cur.execute("INSERT INTO legal_activity (id,user_id,activity_type,details) VALUES (%s,%s,%s,%s)",(str(uuid.uuid4()),current_user["user_id"],"contract_comparison",f"{file_a.filename} vs {file_b.filename}"))
            conn.commit();cur.close();conn.close()
        except Exception:
            pass

        return CompareContractResponse(**result)

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not compare the PDFs: {exc}",
        )