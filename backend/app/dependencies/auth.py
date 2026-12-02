from fastapi import Header, HTTPException
from app.services.auth_service import decode_access_token
from app.db.database import get_connection


def get_current_user(authorization: str = Header(default=None)) -> dict:
    """Required auth — raises 401 if no valid token is provided."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.split(" ", 1)[1]
    payload = decode_access_token(token)

    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    try:
        conn=get_connection();cur=conn.cursor(dictionary=True)
        cur.execute("SELECT COALESCE(account_status,'active') status FROM users WHERE id=%s", (payload["sub"],))
        row=cur.fetchone();cur.close();conn.close()
        if row and row.get("status") == "suspended":
            raise HTTPException(status_code=403, detail="Your account has been suspended")
    except HTTPException:
        raise
    except Exception:
        pass
    return {"user_id": payload["sub"], "email": payload["email"], "name": payload.get("name", "")}


def get_current_user_optional(authorization: str = Header(default=None)) -> dict | None:
    """Optional auth — returns None instead of raising, for routes usable logged-out too."""
    if not authorization or not authorization.startswith("Bearer "):
        return None

    token = authorization.split(" ", 1)[1]
    payload = decode_access_token(token)

    if not payload:
        return None

    return {"user_id": payload["sub"], "email": payload["email"], "name": payload.get("name", "")}
