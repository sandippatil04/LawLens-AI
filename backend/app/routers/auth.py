import uuid
from fastapi import APIRouter, HTTPException, Header
from app.schemas.auth_schema import SignupRequest, LoginRequest, TokenResponse
from app.services.auth_service import hash_password, verify_password, create_access_token, decode_access_token, decode_access_token
from app.db.database import get_connection

router = APIRouter()


@router.post("/signup", response_model=TokenResponse)
def signup(request: SignupRequest):
    conn = get_connection()
    cur = conn.cursor(dictionary=True)

    cur.execute("SELECT id FROM users WHERE email = %s", (request.email,))
    if cur.fetchone():
        cur.close()
        conn.close()
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    user_id = str(uuid.uuid4())
    hashed = hash_password(request.password)

    cur.execute(
        "INSERT INTO users (id, email, password_hash, name) VALUES (%s, %s, %s, %s)",
        (user_id, request.email, hashed, request.name)
    )
    conn.commit()
    cur.close()
    conn.close()

    token = create_access_token(user_id, request.email, request.name)
    return TokenResponse(access_token=token, user_id=user_id, email=request.email, name=request.name)


@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest):
    conn = get_connection()
    cur = conn.cursor(dictionary=True)

    cur.execute("SELECT id, email, password_hash, name FROM users WHERE email = %s", (request.email,))
    user = cur.fetchone()
    cur.close()
    conn.close()

    if not user or not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    name = user.get("name") or ""
    token = create_access_token(user["id"], user["email"], name)
    return TokenResponse(access_token=token, user_id=user["id"], email=user["email"], name=name)


@router.get("/me")
def me(authorization: str = Header(default=None)):
    """Return the current account status without blocking suspended users.

    This endpoint is intentionally separate from protected application routes so
    the User frontend can display that an administrator suspended the account.
    Other protected routes still reject suspended accounts.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.split(" ", 1)[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute(
            "SELECT id, email, name, role, COALESCE(account_status,'active') AS account_status FROM users WHERE id=%s",
            (payload["sub"],),
        )
        user = cur.fetchone()
    finally:
        cur.close()
        conn.close()

    if not user:
        raise HTTPException(status_code=401, detail="User account not found")

    return {
        "user_id": user["id"],
        "email": user["email"],
        "name": user.get("name") or "",
        "role": user.get("role") or "user",
        "account_status": user.get("account_status") or "active",
    }
