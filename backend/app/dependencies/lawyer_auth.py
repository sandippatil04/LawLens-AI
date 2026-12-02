from fastapi import Header, HTTPException
from app.services.auth_service import decode_access_token


def _get_payload(authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_access_token(authorization.split(" ", 1)[1])
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload


def get_current_lawyer(authorization: str = Header(default=None)) -> dict:
    payload = _get_payload(authorization)
    if payload.get("role") != "lawyer":
        raise HTTPException(status_code=403, detail="Lawyer access required")
    return payload


def get_current_admin(authorization: str = Header(default=None)) -> dict:
    payload = _get_payload(authorization)
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return payload
