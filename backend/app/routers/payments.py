import os, uuid, hmac, hashlib
from datetime import datetime
import requests
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.db.database import get_connection
from app.dependencies.auth import get_current_user

router = APIRouter()

KEY_ID = os.getenv("RAZORPAY_KEY_ID", "")
KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")
CURRENCY = os.getenv("RAZORPAY_CURRENCY", "INR")

class VerifyPaymentRequest(BaseModel):
    booking_id: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


def _close(conn, cur):
    try: cur.close()
    finally: conn.close()


def _require_configured():
    if not KEY_ID or not KEY_SECRET:
        raise HTTPException(status_code=503, detail="Online payment is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the new backend .env file.")


@router.post("/payments/orders")
def create_payment_order(booking_id: str, current=Depends(get_current_user)):
    _require_configured()
    conn = get_connection(); cur = conn.cursor(dictionary=True)
    try:
        cur.execute("""SELECT b.id,b.user_id,b.lawyer_id,b.status,b.payment_status,
                       COALESCE(s.price,l.consultation_fee,0) AS amount,
                       l.full_name AS lawyer_name
                       FROM lawyer_bookings b
                       JOIN lawyers l ON l.id=b.lawyer_id
                       LEFT JOIN lawyer_services s ON s.id=b.service_id
                       WHERE b.id=%s AND b.user_id=%s""", (booking_id, current["user_id"]))
        b = cur.fetchone()
        if not b: raise HTTPException(status_code=404, detail="Booking not found")
        if b["status"] != "confirmed": raise HTTPException(status_code=400, detail="The lawyer must confirm the booking before payment.")
        if b["payment_status"] == "paid": raise HTTPException(status_code=409, detail="This booking is already paid.")
        amount = float(b["amount"] or 0)
        if amount <= 0: raise HTTPException(status_code=400, detail="This booking has no payable consultation amount.")

        cur.execute("SELECT order_id FROM lawyer_payments WHERE booking_id=%s AND status='created' ORDER BY created_at DESC LIMIT 1", (booking_id,))
        existing = cur.fetchone()
        if existing and existing["order_id"]:
            return {"key_id": KEY_ID, "order_id": existing["order_id"], "amount": int(round(amount*100)), "currency": CURRENCY, "lawyer_name": b["lawyer_name"]}

        resp = requests.post(
            "https://api.razorpay.com/v1/orders",
            auth=(KEY_ID, KEY_SECRET),
            json={"amount": int(round(amount * 100)), "currency": CURRENCY, "receipt": booking_id[:40], "notes": {"booking_id": booking_id, "lawyer_id": b["lawyer_id"]}},
            timeout=15,
        )
        if resp.status_code >= 400:
            try: detail = resp.json().get("error", {}).get("description", resp.text)
            except Exception: detail = resp.text
            raise HTTPException(status_code=502, detail=f"Razorpay order creation failed: {detail}")
        order = resp.json()
        payment_row_id = str(uuid.uuid4())
        cur.execute("INSERT INTO lawyer_payments (id,booking_id,user_id,lawyer_id,order_id,amount,currency,status) VALUES (%s,%s,%s,%s,%s,%s,%s,'created')",
                    (payment_row_id, booking_id, b["user_id"], b["lawyer_id"], order["id"], amount, CURRENCY))
        conn.commit()
        return {"key_id": KEY_ID, "order_id": order["id"], "amount": order["amount"], "currency": order["currency"], "lawyer_name": b["lawyer_name"]}
    except HTTPException:
        conn.rollback(); raise
    finally:
        _close(conn, cur)


@router.post("/payments/verify")
def verify_payment(request: VerifyPaymentRequest, current=Depends(get_current_user)):
    _require_configured()
    expected = hmac.new(KEY_SECRET.encode(), f"{request.razorpay_order_id}|{request.razorpay_payment_id}".encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, request.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid payment signature")
    conn = get_connection(); cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT * FROM lawyer_payments WHERE booking_id=%s AND order_id=%s AND user_id=%s", (request.booking_id, request.razorpay_order_id, current["user_id"]))
        p = cur.fetchone()
        if not p: raise HTTPException(status_code=404, detail="Payment order not found")
        cur.execute("UPDATE lawyer_payments SET payment_id=%s, signature=%s, status='paid', paid_at=NOW() WHERE id=%s", (request.razorpay_payment_id, request.razorpay_signature, p["id"]))
        cur.execute("UPDATE lawyer_bookings SET payment_status='paid', paid_at=NOW() WHERE id=%s", (request.booking_id,))
        conn.commit()
        return {"message":"Payment verified", "booking_id":request.booking_id, "payment_status":"paid"}
    finally:
        _close(conn, cur)


@router.post("/payments/demo-complete")
def demo_complete_payment(booking_id: str, current=Depends(get_current_user)):
    """Complete a clearly labelled local/demo payment without charging money.

    This endpoint exists for the LawLens project/demo environment only. It records
    the consultation as paid so the rest of the consultation lifecycle can be
    demonstrated without connecting a real payment gateway.
    """
    conn = get_connection(); cur = conn.cursor(dictionary=True)
    try:
        cur.execute("""SELECT b.id,b.user_id,b.lawyer_id,b.status,b.payment_status,
                       COALESCE(s.price,l.consultation_fee,0) AS amount,
                       l.full_name AS lawyer_name
                       FROM lawyer_bookings b
                       JOIN lawyers l ON l.id=b.lawyer_id
                       LEFT JOIN lawyer_services s ON s.id=b.service_id
                       WHERE b.id=%s AND b.user_id=%s""", (booking_id, current["user_id"]))
        b = cur.fetchone()
        if not b:
            raise HTTPException(status_code=404, detail="Booking not found")
        if b["status"] != "confirmed":
            raise HTTPException(status_code=400, detail="The lawyer must confirm the booking before payment.")
        if b["payment_status"] == "paid":
            return {"message": "Demo payment already completed", "booking_id": booking_id, "payment_status": "paid", "demo": True}
        amount = float(b["amount"] or 0)
        if amount <= 0:
            raise HTTPException(status_code=400, detail="This booking has no payable consultation amount.")

        cur.execute("SELECT id FROM lawyer_payments WHERE booking_id=%s LIMIT 1", (booking_id,))
        existing = cur.fetchone()
        if existing:
            cur.execute("""UPDATE lawyer_payments
                           SET order_id=COALESCE(NULLIF(order_id,''),%s),
                               payment_id=%s, signature=%s, amount=%s, currency='INR',
                               status='paid', paid_at=NOW()
                           WHERE id=%s""",
                        (f"DEMO-{uuid.uuid4().hex[:20]}", f"DEMO-PAY-{uuid.uuid4().hex[:16]}", "DEMO-SIGNATURE", amount, existing["id"]))
        else:
            payment_row_id = str(uuid.uuid4())
            cur.execute("""INSERT INTO lawyer_payments
                (id,booking_id,user_id,lawyer_id,order_id,payment_id,signature,amount,currency,status,paid_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'INR','paid',NOW())""",
                (payment_row_id, booking_id, b["user_id"], b["lawyer_id"],
                 f"DEMO-{uuid.uuid4().hex[:20]}", f"DEMO-PAY-{uuid.uuid4().hex[:16]}",
                 "DEMO-SIGNATURE", amount))
        cur.execute("UPDATE lawyer_bookings SET payment_status='paid', paid_at=NOW() WHERE id=%s", (booking_id,))
        conn.commit()
        return {"message": "Demo payment completed", "booking_id": booking_id, "payment_status": "paid", "amount": amount, "currency": "INR", "demo": True}
    except HTTPException:
        conn.rollback(); raise
    except Exception:
        conn.rollback(); raise
    finally:
        _close(conn, cur)


@router.get("/payments/mine")
def my_payments(current=Depends(get_current_user)):
    conn=get_connection(); cur=conn.cursor(dictionary=True)
    cur.execute("""SELECT p.id,p.booking_id,p.order_id,p.payment_id,p.amount,p.currency,p.status,p.paid_at,p.created_at,
                   l.full_name AS lawyer_name,b.booking_date,b.start_time,b.end_time
                   FROM lawyer_payments p JOIN lawyers l ON l.id=p.lawyer_id JOIN lawyer_bookings b ON b.id=p.booking_id
                   WHERE p.user_id=%s ORDER BY p.created_at DESC""", (current["user_id"],))
    rows=cur.fetchall(); _close(conn,cur)
    return {"items":rows,"count":len(rows)}
