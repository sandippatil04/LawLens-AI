import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from app.db.database import get_connection
from app.dependencies.auth import get_current_user
from app.dependencies.lawyer_auth import get_current_admin

router=APIRouter()
class FeedbackCreate(BaseModel):
    rating:int=Field(ge=1,le=5)
    category:str|None=None
    comment:str|None=None
class ComplaintCreate(BaseModel):
    subject:str
    category:str|None=None
    description:str
    priority:str="medium"
class ComplaintUpdate(BaseModel):
    status:str
    admin_notes:str|None=None

@router.post('/feedback')
def feedback(req:FeedbackCreate,current=Depends(get_current_user)):
    conn=get_connection();cur=conn.cursor(); fid=str(uuid.uuid4())
    cur.execute('INSERT INTO user_feedback (id,user_id,rating,category,comment) VALUES (%s,%s,%s,%s,%s)',(fid,current['user_id'],req.rating,req.category,req.comment));conn.commit();cur.close();conn.close()
    return {'message':'Feedback submitted','id':fid}

@router.post('/complaints')
def complaint(req:ComplaintCreate,current=Depends(get_current_user)):
    if req.priority not in {'low','medium','high','urgent'}: raise HTTPException(status_code=400,detail='Invalid priority')
    conn=get_connection();cur=conn.cursor(); cid=str(uuid.uuid4())
    cur.execute('INSERT INTO user_complaints (id,user_id,subject,category,description,priority) VALUES (%s,%s,%s,%s,%s,%s)',(cid,current['user_id'],req.subject,req.category,req.description,req.priority));conn.commit();cur.close();conn.close()
    return {'message':'Complaint submitted','id':cid}

@router.get('/admin/feedback')
def admin_feedback(current=Depends(get_current_admin)):
    conn=get_connection();cur=conn.cursor(dictionary=True);cur.execute('SELECT f.*,u.name AS user_name,u.email FROM user_feedback f LEFT JOIN users u ON u.id=f.user_id ORDER BY f.created_at DESC');rows=cur.fetchall();cur.close();conn.close();return {'items':rows,'count':len(rows)}

@router.get('/admin/complaints')
def admin_complaints(current=Depends(get_current_admin)):
    conn=get_connection();cur=conn.cursor(dictionary=True);cur.execute('SELECT c.*,u.name AS user_name,u.email FROM user_complaints c LEFT JOIN users u ON u.id=c.user_id ORDER BY c.created_at DESC');rows=cur.fetchall();cur.close();conn.close();return {'items':rows,'count':len(rows)}

@router.patch('/admin/complaints/{complaint_id}')
def update_complaint(complaint_id:str,req:ComplaintUpdate,current=Depends(get_current_admin)):
    if req.status not in {'open','in_progress','resolved','closed'}: raise HTTPException(status_code=400,detail='Invalid status')
    conn=get_connection();cur=conn.cursor();cur.execute('UPDATE user_complaints SET status=%s,admin_notes=%s WHERE id=%s',(req.status,req.admin_notes,complaint_id))
    if cur.rowcount==0:cur.close();conn.close();raise HTTPException(status_code=404,detail='Complaint not found')
    conn.commit();cur.close();conn.close();return {'message':'Complaint updated'}
