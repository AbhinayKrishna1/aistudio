from __future__ import annotations

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, Header, HTTPException, Request, status
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from .database import get_db
from .db_models import ApiKeyRecord, AuditLog, Organization, User, WorkspaceMember

JWT_SECRET = os.environ.get("JWT_SECRET_KEY", "change-me-in-production-32-byte-secret")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

ROLE_RANK = {"viewer": 1, "editor": 2, "admin": 3, "owner": 4}


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    organization_name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class SsoInitiateRequest(BaseModel):
    work_email: EmailStr


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    full_name: str
    org_id: str
    org_name: str
    plan_tier: str
    role: str


class AuthenticatedPrincipal(BaseModel):
    user_id: Optional[str]
    org_id: str
    role: str
    via_api_key: bool = False


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(sub: str, org_id: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": sub, "org": org_id, "role": role, "exp": expire}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def generate_workspace_api_key(org_id: str, name: str, db: Session) -> tuple[str, ApiKeyRecord]:
    raw_secret = f"cf_live_{secrets.token_urlsafe(28)}"
    digest = hashlib.sha256(raw_secret.encode("utf-8")).hexdigest()
    record = ApiKeyRecord(
        org_id=org_id,
        name=name,
        key_prefix=raw_secret[:14],
        key_sha256=digest,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return raw_secret, record


def get_current_principal(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> AuthenticatedPrincipal:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Bearer token or cf_live_ API key",
        )
    token = authorization.split(" ", 1)[1].strip()

    # 1. Headless API Key authentication (cf_live_...)
    if token.startswith("cf_live_"):
        digest = hashlib.sha256(token.encode("utf-8")).hexdigest()
        key_rec = (
            db.query(ApiKeyRecord)
            .filter(ApiKeyRecord.key_sha256 == digest, ApiKeyRecord.revoked.is_(False))
            .first()
        )
        if not key_rec:
            raise HTTPException(status_code=401, detail="Invalid or revoked API key")
        key_rec.last_used_at = datetime.now(timezone.utc)
        db.commit()
        return AuthenticatedPrincipal(
            user_id=None, org_id=key_rec.org_id, role="admin", via_api_key=True
        )

    # 2. JWT Session Token authentication
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = str(payload.get("sub") or "")
        org_id = str(payload.get("org") or "")
        role = str(payload.get("role") or "viewer")
        if not user_id or not org_id:
            raise HTTPException(status_code=401, detail="Malformed JWT claims")
        return AuthenticatedPrincipal(user_id=user_id, org_id=org_id, role=role)
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc


def require_role(min_role: str):
    def _guard(principal: AuthenticatedPrincipal = Depends(get_current_principal)):
        if ROLE_RANK.get(principal.role, 0) < ROLE_RANK.get(min_role, 99):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires workspace role '{min_role}' or higher",
            )
        return principal

    return _guard


def write_audit_log(
    db: Session,
    org_id: str,
    action: str,
    actor_user_id: Optional[str] = None,
    request: Optional[Request] = None,
    metadata: Optional[dict] = None,
) -> None:
    ip = request.client.host if (request and request.client) else None
    entry = AuditLog(
        org_id=org_id,
        actor_user_id=actor_user_id,
        action=action,
        ip_address=ip,
        metadata_json=metadata or {},
    )
    db.add(entry)
    db.commit()


def verify_webhook_hmac(payload_bytes: bytes, signature_header: str, secret: str) -> bool:
    expected = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
    return hmac.compare_digest(f"sha256={expected}", signature_header)
