from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.logging import get_logger, mask_email, mask_ip
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models import AuditLog, RefreshToken, User
from app.schemas.auth import LoginRequest, RegisterRequest

logger = get_logger(__name__)


async def record_audit_log(
    db: AsyncSession,
    *,
    actor_id: Optional[str],
    actor_email: str,
    action: str,
    resource_type: str,
    resource_id: str,
    details: dict,
    client_ip: str,
) -> None:
    entry = AuditLog(
        actor_id=actor_id,
        actor_email_masked=mask_email(actor_email),
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details,
        ip_masked=mask_ip(client_ip),
    )
    db.add(entry)


async def register_user(db: AsyncSession, req: RegisterRequest, client_ip: str) -> User:
    email_norm = req.email.lower()
    existing = await db.execute(select(User).where(User.email == email_norm))
    if existing.scalar_one_or_none() is not None:
        # Generic error to prevent account enumeration
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to complete registration with the provided details.",
        )

    user = User(
        email=email_norm,
        full_name=req.full_name,
        hashed_password=hash_password(req.password),
        role="viewer",
        is_active=True,
    )
    db.add(user)
    await db.flush()

    await record_audit_log(
        db,
        actor_id=user.id,
        actor_email=user.email,
        action="USER_REGISTERED",
        resource_type="user",
        resource_id=user.id,
        details={"role": user.role},
        client_ip=client_ip,
    )
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(
    db: AsyncSession,
    req: LoginRequest,
    client_ip: str,
) -> tuple[User, str, str]:
    settings = get_settings()
    email_norm = req.email.lower()
    result = await db.execute(select(User).where(User.email == email_norm))
    user = result.scalar_one_or_none()

    now = datetime.now(timezone.utc)

    if user is None:
        logger.warning("Failed login attempt for unknown account", extra={"extra_data": {"email": email_norm, "ip": client_ip}})
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled. Contact your administrator.",
        )

    if user.locked_until is not None:
        locked_until = user.locked_until
        if locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        if locked_until > now:
            raise HTTPException(
                status_code=status.HTTP_423_LOCKED,
                detail="Account temporarily locked due to repeated failed login attempts. Try again later.",
            )
        user.locked_until = None
        user.failed_login_attempts = 0

    if not verify_password(req.password, user.hashed_password):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= settings.MAX_FAILED_LOGIN_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.LOCKOUT_DURATION_MINUTES)
            await record_audit_log(
                db,
                actor_id=user.id,
                actor_email=user.email,
                action="ACCOUNT_LOCKED",
                resource_type="user",
                resource_id=user.id,
                details={"attempts": user.failed_login_attempts, "lockout_minutes": settings.LOCKOUT_DURATION_MINUTES},
                client_ip=client_ip,
            )
            await db.commit()
            raise HTTPException(
                status_code=status.HTTP_423_LOCKED,
                detail="Account temporarily locked due to repeated failed login attempts. Try again later.",
            )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    # Reset failed attempts on successful login
    user.failed_login_attempts = 0
    user.locked_until = None

    access_token = create_access_token(subject=user.id, role=user.role)
    refresh_raw, jti, expires_at = create_refresh_token(subject=user.id)
    decoded_refresh = decode_refresh_token(refresh_raw)

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh_raw),
            jti=jti,
            family_id=decoded_refresh["fam"],
            revoked=False,
            expires_at=expires_at,
        )
    )
    await record_audit_log(
        db,
        actor_id=user.id,
        actor_email=user.email,
        action="USER_LOGIN",
        resource_type="user",
        resource_id=user.id,
        details={"role": user.role},
        client_ip=client_ip,
    )
    await db.commit()
    return user, access_token, refresh_raw


async def rotate_refresh_token(db: AsyncSession, raw_token: str) -> tuple[User, str, str]:
    try:
        payload = decode_refresh_token(raw_token)
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session.")

    token_hash = hash_token(raw_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    stored = result.scalar_one_or_none()
    if stored is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session.")

    if stored.revoked:
        # Refresh token reuse detected -> revoke entire token family
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == stored.family_id)
            .values(revoked=True)
        )
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session revoked for security.")

    now = datetime.now(timezone.utc)
    exp = stored.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp <= now:
        stored.revoked = True
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired.")

    user_res = await db.execute(select(User).where(User.id == stored.user_id))
    user = user_res.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session.")

    # Revoke old token and issue rotated token in same family
    stored.revoked = True
    new_access = create_access_token(subject=user.id, role=user.role)
    new_refresh, new_jti, new_exp = create_refresh_token(subject=user.id, token_family=payload.get("fam"))
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(new_refresh),
            jti=new_jti,
            family_id=stored.family_id,
            revoked=False,
            expires_at=new_exp,
        )
    )
    await db.commit()
    return user, new_access, new_refresh


async def revoke_refresh_token(db: AsyncSession, raw_token: Optional[str]) -> None:
    if not raw_token:
        return
    token_hash = hash_token(raw_token)
    await db.execute(
        update(RefreshToken).where(RefreshToken.token_hash == token_hash).values(revoked=True)
    )
    await db.commit()
