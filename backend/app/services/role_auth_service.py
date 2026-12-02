from datetime import datetime, timedelta, timezone
import os
from jose import jwt
from app.services.auth_service import hash_password, verify_password

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-this-in-production")
ALGORITHM = "HS256"


def create_role_access_token(user_id: str, email: str, name: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    payload = {"sub": user_id, "email": email, "name": name, "role": role, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


__all__ = ["hash_password", "verify_password", "create_role_access_token"]
