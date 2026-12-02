from datetime import date, datetime
from typing import Any
import uuid

from fastapi import HTTPException
from app.db.database import get_connection


def create_lawyer_booking(*, user_id: str, lawyer_id: str, booking_date: str,
                          start_time: str, end_time: str, consultation_type: str,
                          service_id: str | None = None, notes: str | None = None) -> dict[str, Any]:
    """Create a booking using the same database rules as POST /bookings.

    Caller must enforce explicit user confirmation before calling this function.
    """
    try:
        day = datetime.strptime(booking_date, "%Y-%m-%d").date()
        start = datetime.strptime(start_time, "%H:%M").time()
        end = datetime.strptime(end_time, "%H:%M").time()
    except (TypeError, ValueError):
        return {"type": "booking_error", "reason": "invalid_datetime", "message": "Please provide the date as YYYY-MM-DD and times as HH:MM."}
    if day < date.today():
        return {"type": "booking_error", "reason": "past_date", "message": "That date is in the past. Please choose a future date."}
    if start >= end:
        return {"type": "booking_error", "reason": "invalid_time_range", "message": "The end time must be after the start time."}
    if consultation_type not in {"video", "audio", "in_person"}:
        return {"type": "booking_error", "reason": "invalid_consultation_type", "message": "Choose video, audio, or in-person consultation."}

    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT id,full_name,verification_status FROM lawyers WHERE id=%s", (lawyer_id,))
        lawyer = cur.fetchone()
        if not lawyer or lawyer.get("verification_status") != "verified":
            return {"type": "booking_error", "reason": "lawyer_not_found", "message": "That verified lawyer could not be found. Please select a lawyer from the search results."}
        cur.execute("""SELECT id FROM lawyer_bookings WHERE lawyer_id=%s AND booking_date=%s
                       AND status IN ('pending','confirmed','in_progress')
                       AND start_time < %s AND end_time > %s LIMIT 1""",
                    (lawyer_id, day, end_time, start_time))
        if cur.fetchone():
            return {"type": "booking_conflict", "message": "This lawyer already has a booking that overlaps that time. Please choose another time."}
        if service_id:
            cur.execute("SELECT id,service_type,price,duration_minutes FROM lawyer_services WHERE id=%s AND lawyer_id=%s AND is_active=TRUE", (service_id, lawyer_id))
            service = cur.fetchone()
            if not service:
                return {"type": "booking_error", "reason": "invalid_service", "message": "That service is not available for this lawyer anymore. Please select another service."}
        cur.execute("SELECT auto_accept FROM lawyer_settings WHERE lawyer_id=%s", (lawyer_id,))
        setting = cur.fetchone()
        status = "confirmed" if setting and setting.get("auto_accept") else "pending"
        booking_id = str(uuid.uuid4())
        cur.execute("""INSERT INTO lawyer_bookings
            (id,lawyer_id,user_id,service_id,booking_date,start_time,end_time,consultation_type,status,notes)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (booking_id, lawyer_id, user_id, service_id or None, day, start_time, end_time,
             consultation_type, status, notes or None))
        conn.commit()
        return {"type": "booking_created", "message": "Booking request created", "booking_id": booking_id,
                "status": status, "lawyer_name": lawyer.get("full_name"), "booking_date": booking_date,
                "start_time": start_time, "end_time": end_time, "consultation_type": consultation_type}
    except Exception:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()
