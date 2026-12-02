import os
import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile

from app.db.database import get_connection
from app.dependencies.lawyer_auth import get_current_admin, get_current_lawyer
from app.schemas.lawyer_schema import (
    AvailabilityCreate,
    EducationCreate,
    LawyerLoginRequest,
    LawyerProfileUpdate,
    LawyerRegisterRequest,
    ServiceCreate,
    SimpleItem,
    LawyerStatusUpdate, LawyerSettingsUpdate,
)
from app.services.role_auth_service import create_role_access_token, hash_password, verify_password

router = APIRouter()
UPLOAD_ROOT = Path(os.getenv("LAWYER_UPLOAD_DIR", "uploads/lawyers"))
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)


def _close(conn, cur):
    try:
        cur.close()
    finally:
        conn.close()


def _lawyer_by_user(user_id: str):
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM lawyers WHERE user_id = %s", (user_id,))
    row = cur.fetchone()
    _close(conn, cur)
    return row


def _profile(lawyer_id: str):
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT * FROM lawyers WHERE id = %s", (lawyer_id,))
    lawyer = cur.fetchone()
    if not lawyer:
        _close(conn, cur)
        return None

    cur.execute("SELECT id, degree, university, year FROM lawyer_education WHERE lawyer_id=%s", (lawyer_id,))
    lawyer["education"] = cur.fetchall()
    cur.execute("SELECT practice_area FROM lawyer_practice_areas WHERE lawyer_id=%s", (lawyer_id,))
    lawyer["practice_areas"] = [r["practice_area"] for r in cur.fetchall()]
    cur.execute("SELECT language FROM lawyer_languages WHERE lawyer_id=%s", (lawyer_id,))
    lawyer["languages"] = [r["language"] for r in cur.fetchall()]
    cur.execute("SELECT id, document_type, file_path, verification_status, uploaded_at FROM lawyer_documents WHERE lawyer_id=%s ORDER BY uploaded_at DESC", (lawyer_id,))
    lawyer["documents"] = cur.fetchall()
    cur.execute("SELECT id, service_type, price, duration_minutes, is_active FROM lawyer_services WHERE lawyer_id=%s", (lawyer_id,))
    lawyer["services"] = cur.fetchall()
    cur.execute("SELECT id, day_of_week, start_time, end_time, is_available FROM lawyer_availability WHERE lawyer_id=%s ORDER BY id", (lawyer_id,))
    lawyer["availability"] = cur.fetchall()
    _close(conn, cur)
    return lawyer


@router.post("/lawyers/register")
def register_lawyer(request: LawyerRegisterRequest):
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT id FROM users WHERE email=%s", (request.email,))
        if cur.fetchone():
            raise HTTPException(status_code=400, detail="An account with this email already exists")

        user_id = str(uuid.uuid4())
        lawyer_id = str(uuid.uuid4())
        cur.execute(
            "INSERT INTO users (id, email, password_hash, name, role) VALUES (%s,%s,%s,%s,'lawyer')",
            (user_id, request.email, hash_password(request.password), request.full_name),
        )
        cur.execute(
            """INSERT INTO lawyers
            (id,user_id,full_name,phone,bar_council_id,experience_years,bio,specialization,city,state,address,consultation_fee)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (lawyer_id,user_id,request.full_name,request.phone,request.bar_council_id,request.experience_years,
             request.bio,request.specialization,request.city,request.state,request.address,request.consultation_fee),
        )
        for language in request.languages:
            cur.execute("INSERT INTO lawyer_languages (id,lawyer_id,language) VALUES (%s,%s,%s)", (str(uuid.uuid4()), lawyer_id, language))
        for area in request.practice_areas:
            cur.execute("INSERT INTO lawyer_practice_areas (id,lawyer_id,practice_area) VALUES (%s,%s,%s)", (str(uuid.uuid4()), lawyer_id, area))
        conn.commit()
        token = create_role_access_token(user_id, request.email, request.full_name, "lawyer")
        return {"access_token": token, "token_type": "bearer", "user_id": user_id, "lawyer_id": lawyer_id, "role": "lawyer", "verification_status": "pending"}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as exc:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Lawyer registration failed: {exc}")
    finally:
        _close(conn, cur)


@router.post("/lawyers/login")
def lawyer_login(request: LawyerLoginRequest):
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT id,email,password_hash,name,role FROM users WHERE email=%s", (request.email,))
        user = cur.fetchone()
        if not user or user.get("role") != "lawyer" or not verify_password(request.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid lawyer email or password")
        cur.execute("SELECT id,verification_status FROM lawyers WHERE user_id=%s", (user["id"],))
        lawyer = cur.fetchone()
        if not lawyer:
            raise HTTPException(status_code=404, detail="Lawyer profile not found")
        token = create_role_access_token(user["id"], user["email"], user.get("name") or "", "lawyer")
        return {"access_token": token, "token_type": "bearer", "user_id": user["id"], "lawyer_id": lawyer["id"], "role": "lawyer", "verification_status": lawyer["verification_status"]}
    finally:
        _close(conn, cur)


@router.get("/lawyers/me")
def my_profile(current=Depends(get_current_lawyer)):
    lawyer = _lawyer_by_user(current["sub"])
    if not lawyer:
        raise HTTPException(status_code=404, detail="Lawyer profile not found")
    return _profile(lawyer["id"])


@router.patch("/lawyers/me")
def update_profile(request: LawyerProfileUpdate, current=Depends(get_current_lawyer)):
    lawyer = _lawyer_by_user(current["sub"])
    if not lawyer:
        raise HTTPException(status_code=404, detail="Lawyer profile not found")
    data = request.model_dump(exclude_unset=True)
    if not data:
        return _profile(lawyer["id"])
    allowed = {"full_name","phone","profile_photo","experience_years","bio","specialization","city","state","address","consultation_fee"}
    data = {k:v for k,v in data.items() if k in allowed}
    sets = ", ".join(f"{k}=%s" for k in data)
    conn = get_connection(); cur = conn.cursor()
    cur.execute(f"UPDATE lawyers SET {sets} WHERE id=%s", (*data.values(), lawyer["id"]))
    if "full_name" in data:
        cur.execute("UPDATE users SET name=%s WHERE id=%s", (data["full_name"], current["sub"]))
    conn.commit(); _close(conn,cur)
    return _profile(lawyer["id"])




@router.post("/lawyers/me/status")
def update_lawyer_status(request: LawyerStatusUpdate, current=Depends(get_current_lawyer)):
    if request.availability_status not in {"online","offline"}:
        raise HTTPException(status_code=400, detail="Status must be online or offline")
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(); cur.execute("UPDATE lawyers SET availability_status=%s WHERE id=%s",(request.availability_status,lawyer["id"])); conn.commit(); _close(conn,cur)
    return {"availability_status":request.availability_status}


@router.get("/lawyers/me/settings")
def get_lawyer_settings(current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True); cur.execute("SELECT new_requests,booking_reminders,reviews,marketing,auto_accept FROM lawyer_settings WHERE lawyer_id=%s",(lawyer["id"],)); row=cur.fetchone()
    if not row:
        cur.execute("INSERT INTO lawyer_settings (lawyer_id) VALUES (%s)",(lawyer["id"],)); conn.commit(); row={"new_requests":True,"booking_reminders":True,"reviews":True,"marketing":False,"auto_accept":False}
    _close(conn,cur); return row


@router.patch("/lawyers/me/settings")
def update_lawyer_settings(request: LawyerSettingsUpdate, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    data=request.model_dump(exclude_unset=True)
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_settings (lawyer_id) VALUES (%s) ON DUPLICATE KEY UPDATE lawyer_id=VALUES(lawyer_id)",(lawyer["id"],))
    if data:
        sets=", ".join(f"{k}=%s" for k in data); cur.execute(f"UPDATE lawyer_settings SET {sets} WHERE lawyer_id=%s",(*data.values(),lawyer["id"]))
    conn.commit(); cur.close(); cur=conn.cursor(dictionary=True); cur.execute("SELECT new_requests,booking_reminders,reviews,marketing,auto_accept FROM lawyer_settings WHERE lawyer_id=%s",(lawyer["id"],)); row=cur.fetchone(); _close(conn,cur); return row


@router.get("/lawyers/me/notifications")
def lawyer_notifications(current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT b.id,'request' AS type,CONCAT('New consultation request from ',u.name) AS text,b.created_at AS created_at, b.status='pending' AS unread FROM lawyer_bookings b JOIN users u ON u.id=b.user_id WHERE b.lawyer_id=%s AND b.status='pending' ORDER BY b.created_at DESC LIMIT 20""",(lawyer["id"],)); rows=cur.fetchall()
    cur.execute("""SELECT r.id,'review' AS type,CONCAT('New ',r.rating,'-star review from ',u.name) AS text,r.created_at AS created_at, TRUE AS unread FROM lawyer_reviews r JOIN users u ON u.id=r.user_id WHERE r.lawyer_id=%s ORDER BY r.created_at DESC LIMIT 20""",(lawyer["id"],)); rows += cur.fetchall()
    cur.execute("""SELECT p.id,'payment' AS type,CONCAT('Payment received from ',u.name) AS text,p.paid_at AS created_at, TRUE AS unread FROM lawyer_payments p JOIN users u ON u.id=p.user_id WHERE p.lawyer_id=%s AND p.status='paid' ORDER BY p.paid_at DESC LIMIT 20""",(lawyer["id"],)); rows += cur.fetchall()
    _close(conn,cur); rows.sort(key=lambda x:x.get('created_at') or datetime.min, reverse=True)
    return {"items":rows[:50],"count":len(rows)}

@router.post("/lawyers/me/education")
def add_education(request: EducationCreate, current=Depends(get_current_lawyer)):
    lawyer = _lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_education (id,lawyer_id,degree,university,year) VALUES (%s,%s,%s,%s,%s)", (str(uuid.uuid4()),lawyer["id"],request.degree,request.university,request.year))
    conn.commit(); _close(conn,cur)
    return {"message":"Education added"}


@router.post("/lawyers/me/practice-areas")
def add_practice_area(request: SimpleItem, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_practice_areas (id,lawyer_id,practice_area) VALUES (%s,%s,%s)",(str(uuid.uuid4()),lawyer["id"],request.value))
    conn.commit(); _close(conn,cur)
    return {"message":"Practice area added"}


@router.post("/lawyers/me/languages")
def add_language(request: SimpleItem, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_languages (id,lawyer_id,language) VALUES (%s,%s,%s)",(str(uuid.uuid4()),lawyer["id"],request.value))
    conn.commit(); _close(conn,cur)
    return {"message":"Language added"}


@router.post("/lawyers/me/services")
def add_service(request: ServiceCreate, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_services (id,lawyer_id,service_type,price,duration_minutes,is_active) VALUES (%s,%s,%s,%s,%s,%s)",(str(uuid.uuid4()),lawyer["id"],request.service_type,request.price,request.duration_minutes,request.is_active))
    conn.commit(); _close(conn,cur)
    return {"message":"Service added"}


@router.post("/lawyers/me/availability")
def add_availability(request: AvailabilityCreate, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_availability (id,lawyer_id,day_of_week,start_time,end_time,is_available) VALUES (%s,%s,%s,%s,%s,%s)",(str(uuid.uuid4()),lawyer["id"],request.day_of_week,request.start_time,request.end_time,request.is_available))
    conn.commit(); _close(conn,cur)
    return {"message":"Availability added"}


@router.post("/lawyers/me/documents")
async def upload_document(document_type: str, file: UploadFile = File(...), current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    safe_name = Path(file.filename or "document").name
    folder=UPLOAD_ROOT / lawyer["id"]; folder.mkdir(parents=True,exist_ok=True)
    filename=f"{uuid.uuid4()}_{safe_name}"
    path=folder/filename
    path.write_bytes(await file.read())
    relative=str(path).replace("\\","/")
    conn=get_connection(); cur=conn.cursor()
    cur.execute("INSERT INTO lawyer_documents (id,lawyer_id,document_type,file_path) VALUES (%s,%s,%s,%s)",(str(uuid.uuid4()),lawyer["id"],document_type,relative))
    conn.commit(); _close(conn,cur)
    return {"message":"Document uploaded","file_path":relative,"verification_status":"pending"}


@router.get("/lawyers/search")
def search_lawyers(
    q: Optional[str] = Query(None),
    specialization: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    min_experience: Optional[int] = Query(None, ge=0),
    max_fee: Optional[float] = Query(None, ge=0),
    available_only: bool = False,
):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    where=["l.verification_status='verified'"]; params=[]
    if q:
        where.append("(l.full_name LIKE %s OR l.specialization LIKE %s OR EXISTS (SELECT 1 FROM lawyer_practice_areas pa WHERE pa.lawyer_id=l.id AND pa.practice_area LIKE %s))")
        like=f"%{q}%"; params.extend([like,like,like])
    if specialization:
        where.append("l.specialization LIKE %s"); params.append(f"%{specialization}%")
    if city:
        where.append("l.city LIKE %s"); params.append(f"%{city}%")
    if language:
        where.append("EXISTS (SELECT 1 FROM lawyer_languages ll WHERE ll.lawyer_id=l.id AND ll.language LIKE %s)"); params.append(f"%{language}%")
    if min_experience is not None:
        where.append("l.experience_years >= %s"); params.append(min_experience)
    if max_fee is not None:
        where.append("l.consultation_fee <= %s"); params.append(max_fee)
    if available_only:
        where.append("l.availability_status='online'")
    sql=f"""SELECT l.id,l.full_name,l.profile_photo,l.experience_years,l.bio,l.specialization,l.city,l.state,l.consultation_fee,l.rating,l.total_reviews,l.verification_status,l.availability_status
            FROM lawyers l WHERE {' AND '.join(where)} ORDER BY l.rating DESC,l.total_reviews DESC,l.created_at DESC LIMIT 100"""
    cur.execute(sql,params); rows=cur.fetchall()
    for row in rows:
        cur.execute("SELECT language FROM lawyer_languages WHERE lawyer_id=%s",(row["id"],)); row["languages"]=[x["language"] for x in cur.fetchall()]
        cur.execute("SELECT practice_area FROM lawyer_practice_areas WHERE lawyer_id=%s",(row["id"],)); row["practice_areas"]=[x["practice_area"] for x in cur.fetchall()]
    _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.get("/lawyers/{lawyer_id}")
def public_lawyer(lawyer_id: str):
    lawyer=_profile(lawyer_id)
    if not lawyer or lawyer["verification_status"] != "verified":
        raise HTTPException(status_code=404, detail="Lawyer not found")
    return lawyer


@router.get("/admin/lawyers")
def admin_lawyers(current=Depends(get_current_admin)):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("SELECT l.id,l.user_id,l.full_name,u.email,l.phone,l.bar_council_id,l.experience_years,l.specialization,l.city,l.state,l.consultation_fee,l.rating,l.total_reviews,l.verification_status,l.availability_status,l.created_at FROM lawyers l JOIN users u ON u.id=l.user_id ORDER BY l.created_at DESC")
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.patch("/admin/lawyers/{lawyer_id}/verification")
def verify_lawyer(lawyer_id: str, status: str = Query(..., pattern="^(verified|rejected|suspended|pending)$"), current=Depends(get_current_admin)):
    conn=get_connection(); cur=conn.cursor()
    cur.execute("UPDATE lawyers SET verification_status=%s WHERE id=%s",(status,lawyer_id))
    if cur.rowcount==0:
        _close(conn,cur); raise HTTPException(status_code=404,detail="Lawyer not found")
    conn.commit(); _close(conn,cur)
    return {"message":"Lawyer verification status updated","lawyer_id":lawyer_id,"verification_status":status}

# ---------------------------------------------------------------------------
# Booking / consultation / review / message APIs
# ---------------------------------------------------------------------------
from datetime import date, datetime
from pydantic import BaseModel, Field
from app.dependencies.auth import get_current_user


class BookingCreate(BaseModel):
    lawyer_id: str
    service_id: Optional[str] = None
    booking_date: date
    start_time: str
    end_time: str
    consultation_type: str
    notes: Optional[str] = None


class BookingStatusUpdate(BaseModel):
    status: str


class ReviewCreate(BaseModel):
    booking_id: str
    rating: int = Field(ge=1, le=5)
    review_text: Optional[str] = None


class MessageCreate(BaseModel):
    lawyer_id: str
    message: str = Field(min_length=1)


@router.post("/bookings")
def create_booking(request: BookingCreate, current=Depends(get_current_user)):
    conn = get_connection(); cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT id,verification_status FROM lawyers WHERE id=%s", (request.lawyer_id,))
        lawyer = cur.fetchone()
        if not lawyer or lawyer["verification_status"] != "verified":
            raise HTTPException(status_code=404, detail="Verified lawyer not found")
        if request.booking_date < date.today():
            raise HTTPException(status_code=400, detail="Booking date cannot be in the past")
        if request.start_time >= request.end_time:
            raise HTTPException(status_code=400, detail="End time must be after start time")

        cur.execute("""SELECT id FROM lawyer_bookings
                       WHERE lawyer_id=%s AND booking_date=%s
                       AND status IN ('pending','confirmed','in_progress')
                       AND start_time < %s AND end_time > %s LIMIT 1""",
                    (request.lawyer_id, request.booking_date, request.end_time, request.start_time))
        if cur.fetchone():
            raise HTTPException(status_code=409, detail="This lawyer is already booked for that time")

        if request.service_id:
            cur.execute("SELECT id FROM lawyer_services WHERE id=%s AND lawyer_id=%s AND is_active=TRUE", (request.service_id, request.lawyer_id))
            if not cur.fetchone():
                raise HTTPException(status_code=400, detail="Invalid lawyer service")
        cur.execute("SELECT auto_accept FROM lawyer_settings WHERE lawyer_id=%s", (request.lawyer_id,))
        setting = cur.fetchone()
        booking_status = 'confirmed' if setting and setting.get('auto_accept') else 'pending'

        booking_id = str(uuid.uuid4())
        cur.execute("""INSERT INTO lawyer_bookings
            (id,lawyer_id,user_id,service_id,booking_date,start_time,end_time,consultation_type,status,notes)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (booking_id, request.lawyer_id, current["user_id"], request.service_id,
             request.booking_date, request.start_time, request.end_time,
             request.consultation_type, booking_status, request.notes))
        conn.commit()
        return {"message":"Booking created","booking_id":booking_id,"status":booking_status}
    except HTTPException:
        conn.rollback(); raise
    finally:
        _close(conn, cur)


@router.get("/bookings/mine")
def my_bookings(current=Depends(get_current_user)):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT b.*, l.full_name AS lawyer_name, l.profile_photo AS lawyer_photo,
                   s.service_type, COALESCE(s.price,l.consultation_fee,0) AS price, l.consultation_fee
                   FROM lawyer_bookings b
                   JOIN lawyers l ON l.id=b.lawyer_id
                   LEFT JOIN lawyer_services s ON s.id=b.service_id
                   WHERE b.user_id=%s ORDER BY b.booking_date DESC,b.start_time DESC""", (current["user_id"],))
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.get("/lawyers/me/bookings")
def lawyer_bookings(current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404,detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT b.*, u.name AS client_name, u.email AS client_email,
                   s.service_type,COALESCE(s.price,l.consultation_fee,0) AS price,l.consultation_fee
                   FROM lawyer_bookings b JOIN users u ON u.id=b.user_id JOIN lawyers l ON l.id=b.lawyer_id
                   LEFT JOIN lawyer_services s ON s.id=b.service_id
                   WHERE b.lawyer_id=%s ORDER BY b.booking_date DESC,b.start_time DESC""",(lawyer["id"],))
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.patch("/bookings/{booking_id}")
def update_booking(booking_id: str, request: BookingStatusUpdate, current=Depends(get_current_user)):
    allowed={"pending","confirmed","in_progress","completed","cancelled"}
    if request.status not in allowed: raise HTTPException(status_code=400,detail="Invalid booking status")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT b.*,l.user_id AS lawyer_user_id FROM lawyer_bookings b
                   JOIN lawyers l ON l.id=b.lawyer_id WHERE b.id=%s""",(booking_id,))
    booking=cur.fetchone()
    if not booking: _close(conn,cur); raise HTTPException(status_code=404,detail="Booking not found")
    if current.get("user_id") not in {booking["user_id"],booking["lawyer_user_id"]}:
        _close(conn,cur); raise HTTPException(status_code=403,detail="Not allowed to update this booking")
    if request.status in {"confirmed","in_progress","completed"} and current.get("user_id")==booking["user_id"]:
        _close(conn,cur); raise HTTPException(status_code=403,detail="Only the lawyer can set this status")
    if request.status in {"in_progress","completed"} and booking.get("payment_status") != "paid":
        _close(conn,cur); raise HTTPException(status_code=402,detail="Payment is required before the consultation can start.")
    cur.execute("UPDATE lawyer_bookings SET status=%s WHERE id=%s",(request.status,booking_id))
    conn.commit(); _close(conn,cur)
    return {"message":"Booking updated","booking_id":booking_id,"status":request.status}


@router.post("/reviews")
def create_review(request: ReviewCreate, current=Depends(get_current_user)):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id,lawyer_id,status,user_id FROM lawyer_bookings WHERE id=%s",(request.booking_id,))
    booking=cur.fetchone()
    if not booking or booking["user_id"]!=current["user_id"]: _close(conn,cur); raise HTTPException(status_code=404,detail="Completed booking not found")
    if booking["status"]!="completed": _close(conn,cur); raise HTTPException(status_code=400,detail="Review is available only after a completed consultation")
    cur.execute("SELECT id FROM lawyer_reviews WHERE booking_id=%s",(request.booking_id,))
    if cur.fetchone(): _close(conn,cur); raise HTTPException(status_code=409,detail="This booking has already been reviewed")
    review_id=str(uuid.uuid4())
    cur.execute("INSERT INTO lawyer_reviews (id,lawyer_id,user_id,booking_id,rating,review_text) VALUES (%s,%s,%s,%s,%s,%s)",(review_id,booking["lawyer_id"],current["user_id"],request.booking_id,request.rating,request.review_text))
    cur.execute("UPDATE lawyers SET total_reviews=total_reviews+1, rating=(SELECT ROUND(AVG(rating),2) FROM lawyer_reviews WHERE lawyer_id=%s) WHERE id=%s",(booking["lawyer_id"],booking["lawyer_id"]))
    conn.commit(); _close(conn,cur)
    return {"message":"Review submitted","review_id":review_id}


@router.get("/lawyers/{lawyer_id}/reviews")
def lawyer_reviews(lawyer_id: str):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT r.id,r.rating,r.review_text,r.created_at,u.name AS user_name
                   FROM lawyer_reviews r JOIN users u ON u.id=r.user_id
                   WHERE r.lawyer_id=%s ORDER BY r.created_at DESC""",(lawyer_id,))
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.post("/messages")
def send_message(request: MessageCreate, current=Depends(get_current_user)):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id FROM lawyers WHERE id=%s AND verification_status='verified'",(request.lawyer_id,))
    if not cur.fetchone(): _close(conn,cur); raise HTTPException(status_code=404,detail="Lawyer not found")
    message_id=str(uuid.uuid4())
    cur.execute("INSERT INTO lawyer_messages (id,lawyer_id,user_id,sender_role,message) VALUES (%s,%s,%s,'user',%s)",(message_id,request.lawyer_id,current["user_id"],request.message))
    conn.commit(); _close(conn,cur)
    return {"message_id":message_id,"message":"Message sent"}


@router.get("/lawyers/{lawyer_id}/messages")
def user_messages(lawyer_id: str, current=Depends(get_current_user)):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT id,sender_role,message,created_at FROM lawyer_messages
                   WHERE lawyer_id=%s AND user_id=%s ORDER BY created_at ASC""",(lawyer_id,current["user_id"]))
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.post("/lawyers/me/messages")
def lawyer_send_message(request: MessageCreate, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404,detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id FROM users WHERE id=%s",(request.lawyer_id,))
    # For lawyer replies, MessageCreate.lawyer_id is interpreted as the lawyer's own id;
    # user id is passed separately through the query parameter in the companion endpoint below.
    _close(conn,cur)
    raise HTTPException(status_code=400, detail="Use /lawyers/me/messages/reply with user_id")


class LawyerReply(BaseModel):
    user_id: str
    message: str = Field(min_length=1)


@router.post("/lawyers/me/messages/reply")
def lawyer_reply(request: LawyerReply, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404,detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id FROM users WHERE id=%s",(request.user_id,))
    if not cur.fetchone(): _close(conn,cur); raise HTTPException(status_code=404,detail="User not found")
    message_id=str(uuid.uuid4())
    cur.execute("INSERT INTO lawyer_messages (id,lawyer_id,user_id,sender_role,message) VALUES (%s,%s,%s,'lawyer',%s)",(message_id,lawyer["id"],request.user_id,request.message))
    conn.commit(); _close(conn,cur)
    return {"message_id":message_id,"message":"Reply sent"}


@router.get("/lawyers/me/messages/{user_id}")
def lawyer_messages(user_id: str, current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404,detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT id,sender_role,message,created_at FROM lawyer_messages
                   WHERE lawyer_id=%s AND user_id=%s ORDER BY created_at ASC""",(lawyer["id"],user_id))
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}


@router.get("/lawyers/me/earnings")
def lawyer_earnings(current=Depends(get_current_lawyer)):
    lawyer=_lawyer_by_user(current["sub"])
    if not lawyer: raise HTTPException(status_code=404, detail="Lawyer profile not found")
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT b.id,b.booking_date,b.start_time,b.end_time,b.status,b.payment_status,b.paid_at,
                   COALESCE(s.price,l.consultation_fee,0) AS amount,u.name AS client_name,s.service_type
                   FROM lawyer_bookings b JOIN users u ON u.id=b.user_id JOIN lawyers l ON l.id=b.lawyer_id
                   LEFT JOIN lawyer_services s ON s.id=b.service_id
                   WHERE b.lawyer_id=%s ORDER BY COALESCE(b.paid_at,b.created_at) DESC""", (lawyer["id"],))
    rows=cur.fetchall(); _close(conn,cur)
    paid=[r for r in rows if r.get("payment_status")=="paid"]
    completed_paid=[r for r in paid if r.get("status")=="completed"]
    gross=sum(float(r.get("amount") or 0) for r in completed_paid)
    pending=sum(float(r.get("amount") or 0) for r in paid if r.get("status") in {"confirmed","in_progress"})
    return {"gross_earnings":gross,"pending_consultation_value":pending,"completed_paid_consultations":len(completed_paid),"transactions":rows}
