from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import decode_cursor, encode_cursor, get_client_ip, get_current_user, require_roles
from app.core.logging import mask_email
from app.core.security import generate_api_key
from app.db.session import get_db
from app.models import ApiKey, AuditLog, User
from app.schemas.auth import UserOut
from app.schemas.common import CursorPage, MessageResponse
from app.schemas.dashboard import (
    ApiKeyCreate,
    ApiKeyCreatedOut,
    ApiKeyOut,
    AuditLogOut,
    NotificationPrefsUpdate,
    ProfileUpdate,
    TeamMemberOut,
    TeamRoleUpdate,
)
from app.services.auth_service import record_audit_log

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.patch("/profile", response_model=UserOut)
async def update_profile(
    payload: ProfileUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    current_user.full_name = payload.full_name
    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="PROFILE_UPDATED",
        resource_type="user",
        resource_id=current_user.id,
        details={"full_name": payload.full_name},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.patch("/notifications", response_model=UserOut)
async def update_notifications(
    payload: NotificationPrefsUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    current_user.notification_prefs = payload.model_dump()
    await db.commit()
    await db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.get("/api-keys", response_model=list[ApiKeyOut])
async def list_api_keys(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ApiKeyOut]:
    stmt = select(ApiKey).order_by(desc(ApiKey.created_at))
    if current_user.role != "admin":
        stmt = stmt.where(ApiKey.user_id == current_user.id)
    rows = (await db.execute(stmt)).scalars().all()
    return [ApiKeyOut.model_validate(k) for k in rows]


@router.post("/api-keys", response_model=ApiKeyCreatedOut, status_code=status.HTTP_201_CREATED)
async def create_api_key(
    payload: ApiKeyCreate,
    request: Request,
    current_user: User = Depends(require_roles(["admin", "analyst"])),
    db: AsyncSession = Depends(get_db),
) -> ApiKeyCreatedOut:
    raw_key, key_prefix, key_hash = generate_api_key()
    key_obj = ApiKey(
        user_id=current_user.id,
        name=payload.name,
        key_prefix=key_prefix,
        key_hash=key_hash,
        scopes=payload.scopes,
        is_active=True,
    )
    db.add(key_obj)
    await db.flush()
    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="API_KEY_CREATED",
        resource_type="api_key",
        resource_id=key_obj.id,
        details={"name": key_obj.name, "scopes": key_obj.scopes},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(key_obj)
    out = ApiKeyCreatedOut(
        id=key_obj.id,
        name=key_obj.name,
        key_prefix=key_obj.key_prefix,
        scopes=key_obj.scopes,
        is_active=key_obj.is_active,
        last_used_at=key_obj.last_used_at,
        created_at=key_obj.created_at,
        raw_key=raw_key,
    )
    return out


@router.delete("/api-keys/{key_id}", response_model=MessageResponse)
async def revoke_api_key(
    key_id: str,
    request: Request,
    current_user: User = Depends(require_roles(["admin", "analyst"])),
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    key_obj = (await db.execute(select(ApiKey).where(ApiKey.id == key_id))).scalar_one_or_none()
    if key_obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="API key not found.")
    if current_user.role != "admin" and key_obj.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions.")

    key_obj.is_active = False
    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="API_KEY_REVOKED",
        resource_type="api_key",
        resource_id=key_obj.id,
        details={"name": key_obj.name},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    return MessageResponse(message="API key revoked.")


@router.get("/team", response_model=list[TeamMemberOut])
async def list_team_members(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[TeamMemberOut]:
    users = (await db.execute(select(User).order_by(User.created_at.asc()))).scalars().all()
    return [
        TeamMemberOut(
            id=u.id,
            email_masked=mask_email(u.email),
            full_name=u.full_name,
            role=u.role,
            is_active=u.is_active,
            created_at=u.created_at,
        )
        for u in users
    ]


@router.patch("/team/{member_id}", response_model=TeamMemberOut)
async def update_team_member_role(
    member_id: str,
    payload: TeamRoleUpdate,
    request: Request,
    current_user: User = Depends(require_roles(["admin"])),
    db: AsyncSession = Depends(get_db),
) -> TeamMemberOut:
    member = (await db.execute(select(User).where(User.id == member_id))).scalar_one_or_none()
    if member is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team member not found.")
    if member.id == current_user.id and payload.is_active is False:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate your own account.")

    prev_role = member.role
    member.role = payload.role
    if payload.is_active is not None:
        member.is_active = payload.is_active

    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="TEAM_ROLE_UPDATED",
        resource_type="user",
        resource_id=member.id,
        details={"from_role": prev_role, "to_role": payload.role, "is_active": member.is_active},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(member)
    return TeamMemberOut(
        id=member.id,
        email_masked=mask_email(member.email),
        full_name=member.full_name,
        role=member.role,
        is_active=member.is_active,
        created_at=member.created_at,
    )


@router.get("/audit-logs", response_model=CursorPage[AuditLogOut])
async def list_audit_logs(
    cursor: Optional[str] = Query(default=None, max_length=200),
    limit: int = Query(default=25, ge=1, le=100),
    _: User = Depends(require_roles(["admin"])),
    db: AsyncSession = Depends(get_db),
) -> CursorPage[AuditLogOut]:
    total_estimate = int((await db.execute(select(func.count(AuditLog.id)))).scalar_one() or 0)
    filters = []
    if cursor:
        c_ts, c_id = decode_cursor(cursor)
        filters.append(or_(AuditLog.created_at < c_ts, and_(AuditLog.created_at == c_ts, AuditLog.id < c_id)))

    stmt = select(AuditLog).order_by(desc(AuditLog.created_at), desc(AuditLog.id)).limit(limit + 1)
    if filters:
        stmt = stmt.where(and_(*filters))

    rows = list((await db.execute(stmt)).scalars().all())
    has_more = len(rows) > limit
    page_rows = rows[:limit]
    next_cursor = encode_cursor(page_rows[-1].created_at, page_rows[-1].id) if has_more and page_rows else None
    return CursorPage[AuditLogOut](
        items=[AuditLogOut.model_validate(r) for r in page_rows],
        next_cursor=next_cursor,
        has_more=has_more,
        total_estimate=total_estimate,
    )
