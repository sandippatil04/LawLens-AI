from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from app.schemas.contract_schema import ContractAnalysisResponse
from app.services.contract_service import extract_text_from_pdf_bytes, analyze_contract
from app.dependencies.auth import get_current_user
from app.db.database import get_connection
import uuid

router = APIRouter()

MAX_FILE_SIZE_MB = 10


@router.post("/analyze-contract", response_model=ContractAnalysisResponse)
async def analyze_contract_endpoint(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported right now")

    pdf_bytes = await file.read()

    size_mb = len(pdf_bytes) / (1024 * 1024)
    if size_mb > MAX_FILE_SIZE_MB:
        raise HTTPException(status_code=400, detail=f"File too large ({size_mb:.1f}MB). Max size is {MAX_FILE_SIZE_MB}MB.")

    try:
        document_text = extract_text_from_pdf_bytes(pdf_bytes)
    except Exception:
        raise HTTPException(status_code=400, detail="Couldn't read this PDF. It may be corrupted or password-protected.")

    result = analyze_contract(document_text)
    try:
        conn=get_connection();cur=conn.cursor()
        cur.execute("""CREATE TABLE IF NOT EXISTS legal_activity (id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36), activity_type VARCHAR(50) NOT NULL, details TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL, INDEX idx_la_user_date (user_id, created_at))""")
        cur.execute("INSERT INTO legal_activity (id,user_id,activity_type,details) VALUES (%s,%s,%s,%s)",(str(uuid.uuid4()),current_user["user_id"],"contract_analysis",file.filename))
        conn.commit();cur.close();conn.close()
    except Exception:
        pass
    return ContractAnalysisResponse(**result)
