import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr
from app.db.database import get_connection
from app.dependencies.lawyer_auth import get_current_admin
from app.services.role_auth_service import create_role_access_token, verify_password

router = APIRouter()

class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserStatusUpdate(BaseModel):
    status: str


def _close(conn, cur):
    try: cur.close()
    finally: conn.close()


def _ensure_admin_schema():
    """Small idempotent migration for databases created before admin analytics were added."""
    conn = get_connection(); cur = conn.cursor()
    try:
        cur.execute("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name='account_status'")
        if cur.fetchone()[0] == 0:
            cur.execute("ALTER TABLE users ADD COLUMN account_status ENUM('active','suspended') NOT NULL DEFAULT 'active'")
        cur.execute("""CREATE TABLE IF NOT EXISTS legal_activity (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36),
            activity_type VARCHAR(50) NOT NULL,
            details TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_legal_activity_user_date (user_id, created_at),
            INDEX idx_legal_activity_type_date (activity_type, created_at)
        )""")
        conn.commit()
    finally:
        _close(conn, cur)


@router.post("/admin/login")
def admin_login(request: AdminLoginRequest):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id,email,password_hash,name,role,COALESCE(account_status,'active') AS account_status FROM users WHERE email=%s",(request.email,))
    user=cur.fetchone(); _close(conn,cur)
    if not user or user.get("role")!="admin" or user.get("account_status")=='suspended' or not verify_password(request.password,user["password_hash"]):
        raise HTTPException(status_code=401,detail="Invalid admin email or password")
    token=create_role_access_token(user["id"],user["email"],user.get("name") or "", "admin")
    return {"access_token":token,"token_type":"bearer","user_id":user["id"],"email":user["email"],"name":user.get("name") or "","role":"admin"}


@router.get("/admin/dashboard")
def dashboard(current=Depends(get_current_admin)):
    _ensure_admin_schema()
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    queries = cur.execute("SELECT COUNT(*) AS n FROM chat_history"); total_queries=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM legal_activity WHERE activity_type='generated_document'"); documents=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM legal_activity WHERE activity_type IN ('contract_analysis','contract_comparison')"); contracts=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM users WHERE role='user'"); total_users=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM users WHERE role='user' AND COALESCE(account_status,'active')='active'"); active_users=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM lawyers"); total_lawyers=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM lawyers WHERE verification_status='verified'"); verified=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM lawyers WHERE verification_status='pending'"); pending=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM lawyer_bookings"); bookings=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM lawyer_bookings WHERE status='completed'"); completed=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM user_complaints WHERE status IN ('open','in_progress')"); open_complaints=cur.fetchone()["n"]
    cur.execute("SELECT COUNT(*) AS n FROM user_complaints"); complaints=cur.fetchone()["n"]
    cur.execute("SELECT COALESCE(AVG(rating),0) AS n FROM user_feedback WHERE rating IS NOT NULL"); avg_rating=float(cur.fetchone()["n"] or 0)
    cur.close(); conn.close()
    return {"users":total_users,"active_users":active_users,"lawyers":total_lawyers,"verified_lawyers":verified,"pending_lawyers":pending,"bookings":bookings,"completed_bookings":completed,"open_complaints":open_complaints,"total_complaints":complaints,"avg_rating":round(avg_rating,1),"total_queries":total_queries,"documents_generated":documents,"contracts_analyzed":contracts}


@router.get("/admin/dashboard/series")
def dashboard_series(days: int = Query(7, ge=1, le=31), current=Depends(get_current_admin)):
    _ensure_admin_schema()
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    start=(datetime.now()-timedelta(days=days-1)).date()
    labels=[]
    for i in range(days):
        d=start+timedelta(days=i); labels.append(d)
    cur.execute("SELECT DATE(created_at) day, COUNT(*) count FROM chat_history WHERE created_at >= %s GROUP BY DATE(created_at)",(start,)); q={r['day']:r['count'] for r in cur.fetchall()}
    cur.execute("SELECT DATE(created_at) day, COUNT(*) count FROM legal_activity WHERE activity_type='generated_document' AND created_at >= %s GROUP BY DATE(created_at)",(start,)); d={r['day']:r['count'] for r in cur.fetchall()}
    cur.execute("SELECT DATE(created_at) day, COUNT(*) count FROM user_complaints WHERE created_at >= %s GROUP BY DATE(created_at)",(start,)); c={r['day']:r['count'] for r in cur.fetchall()}
    cur.execute("SELECT DATE(created_at) day, COUNT(*) count FROM users WHERE role='user' AND created_at >= %s GROUP BY DATE(created_at)",(start,)); u={r['day']:r['count'] for r in cur.fetchall()}
    cur.execute("SELECT COUNT(*) count FROM users WHERE role='user' AND created_at < %s",(start,)); running=int(cur.fetchone()['count'])
    cur.close();conn.close()
    daily=[]
    for x in labels:
        running += int(u.get(x,0))
        daily.append({"date":str(x),"day":x.strftime('%d %b'),"queries":q.get(x,0),"documents":d.get(x,0),"complaints":c.get(x,0),"users":running})
    return {"daily":daily}


@router.get("/admin/users")
def admin_users(current=Depends(get_current_admin)):
    _ensure_admin_schema()
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT u.id,u.name,u.email,u.role,u.created_at,COALESCE(u.account_status,'active') status,
        (SELECT COUNT(*) FROM chat_history h WHERE h.user_id=u.id) query_count,
        (SELECT COUNT(*) FROM lawyer_bookings b WHERE b.user_id=u.id) booking_count
        FROM users u WHERE u.role='user' ORDER BY u.created_at DESC""")
    rows=cur.fetchall(); cur.close(); conn.close(); return {"items":rows,"count":len(rows)}


@router.get("/admin/users/{user_id}/history")
def admin_user_history(user_id: str, limit: int=Query(100, ge=1, le=500), current=Depends(get_current_admin)):
    conn=get_connection();cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id,query,response,category,cited_chunk_ids,created_at FROM chat_history WHERE user_id=%s ORDER BY created_at DESC LIMIT %s",(user_id,limit))
    rows=cur.fetchall();cur.close();conn.close();return {"items":rows,"count":len(rows)}


@router.get("/admin/users/{user_id}/activity")
def admin_user_activity(user_id: str, current=Depends(get_current_admin)):
    _ensure_admin_schema(); conn=get_connection();cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT id, 'AI Query' activity_type, query details, created_at FROM chat_history WHERE user_id=%s
        UNION ALL SELECT id, 'Document Generated', details, created_at FROM legal_activity WHERE user_id=%s AND activity_type='generated_document'
        UNION ALL SELECT id, 'Contract Analysis', details, created_at FROM legal_activity WHERE user_id=%s AND activity_type IN ('contract_analysis','contract_comparison')
        UNION ALL SELECT id, 'Booking', CONCAT(status,' lawyer consultation'), created_at FROM lawyer_bookings WHERE user_id=%s
        UNION ALL SELECT id, 'Feedback', CONCAT('Rating: ',rating,' - ',COALESCE(comment,'')), created_at FROM user_feedback WHERE user_id=%s
        UNION ALL SELECT id, 'Complaint', subject, created_at FROM user_complaints WHERE user_id=%s
        ORDER BY created_at DESC LIMIT 200""",(user_id,user_id,user_id,user_id,user_id,user_id))
    rows=cur.fetchall();cur.close();conn.close();return {"items":rows,"count":len(rows)}


@router.patch("/admin/users/{user_id}/status")
def update_user_status(user_id: str, request: UserStatusUpdate, current=Depends(get_current_admin)):
    _ensure_admin_schema()
    if request.status not in {'active','suspended'}: raise HTTPException(status_code=400, detail='Invalid user status')
    conn=get_connection();cur=conn.cursor();cur.execute("UPDATE users SET account_status=%s WHERE id=%s AND role='user'",(request.status,user_id))
    if cur.rowcount==0: cur.close();conn.close();raise HTTPException(status_code=404,detail='User not found')
    conn.commit();cur.close();conn.close();return {'message':'User status updated','status':request.status}


@router.get("/admin/legal-activity")
def admin_legal_activity(activity_type: str|None=None, limit: int=Query(200,ge=1,le=1000), current=Depends(get_current_admin)):
    _ensure_admin_schema(); conn=get_connection();cur=conn.cursor(dictionary=True)
    if activity_type in {'generated_document','contract_analysis','contract_comparison'}:
        cur.execute("SELECT a.id,a.user_id,u.name user_name,u.email,a.activity_type,a.details,a.created_at FROM legal_activity a LEFT JOIN users u ON u.id=a.user_id WHERE a.activity_type=%s ORDER BY a.created_at DESC LIMIT %s",(activity_type,limit))
    else:
        cur.execute("SELECT h.id,h.user_id,u.name user_name,u.email,h.query,h.response,h.category,h.created_at FROM chat_history h LEFT JOIN users u ON u.id=h.user_id ORDER BY h.created_at DESC LIMIT %s",(limit,))
    rows=cur.fetchall();cur.close();conn.close();return {'items':rows,'count':len(rows)}


@router.get("/admin/notifications")
def admin_notifications(current=Depends(get_current_admin)):
    conn=get_connection();cur=conn.cursor(dictionary=True)
    cur.execute("SELECT id,full_name,created_at FROM lawyers WHERE verification_status='pending' ORDER BY created_at DESC LIMIT 20"); lawyers=cur.fetchall()
    cur.execute("SELECT id,subject,priority,created_at FROM user_complaints WHERE status IN ('open','in_progress') ORDER BY created_at DESC LIMIT 20"); complaints=cur.fetchall()
    cur.execute("SELECT id,rating,category,created_at FROM user_feedback WHERE status='new' ORDER BY created_at DESC LIMIT 20"); feedback=cur.fetchall()
    cur.close();conn.close()
    items=[]
    for x in lawyers: items.append({'id':'lawyer-'+x['id'],'type':'Lawyer','title':'New lawyer application','body':f"{x['full_name']} is awaiting verification.",'date':x['created_at']})
    for x in complaints: items.append({'id':'complaint-'+x['id'],'type':'Complaint','title':f"{x['priority'].title()} priority complaint",'body':x['subject'],'date':x['created_at']})
    for x in feedback: items.append({'id':'feedback-'+x['id'],'type':'Feedback','title':'New user feedback','body':f"{x['rating']}/5 · {x['category'] or 'General'}",'date':x['created_at']})
    items.sort(key=lambda x:x['date'],reverse=True)
    return {'items':items[:50],'count':len(items[:50])}
