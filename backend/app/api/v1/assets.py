from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import decode_cursor, encode_cursor, get_client_ip, get_current_user, require_roles
from app.core.redis import cache_delete
from app.db.session import get_db
from app.models import Asset, User
from app.schemas.asset import AssetCreate, AssetOut, AssetUpdate
from app.schemas.common import CursorPage
from app.services.auth_service import record_audit_log
from app.services.dashboard_service import DASHBOARD_CACHE_KEY

router = APIRouter(prefix="/assets", tags=["Assets"])


@router.get("", response_model=CursorPage[AssetOut])
async def list_assets(
    cursor: Optional[str] = Query(default=None, max_length=200),
    limit: int = Query(default=25, ge=1, le=100),
    asset_status: Optional[Literal["Healthy", "Degraded", "Offline"]] = Query(default=None, alias="status"),
    environment: Optional[Literal["Production", "Staging", "Corporate"]] = Query(default=None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CursorPage[AssetOut]:
    filters = []
    if asset_status:
        filters.append(Asset.status == asset_status)
    if environment:
        filters.append(Asset.environment == environment)

    total_stmt = select(func.count(Asset.id))
    if filters:
        total_stmt = total_stmt.where(and_(*filters))
    total_estimate = int((await db.execute(total_stmt)).scalar_one() or 0)

    if cursor:
        c_ts, c_id = decode_cursor(cursor)
        filters.append(or_(Asset.created_at < c_ts, and_(Asset.created_at == c_ts, Asset.id < c_id)))

    stmt = select(Asset).order_by(desc(Asset.created_at), desc(Asset.id)).limit(limit + 1)
    if filters:
        stmt = stmt.where(and_(*filters))

    rows = list((await db.execute(stmt)).scalars().all())
    has_more = len(rows) > limit
    page_rows = rows[:limit]
    next_cursor = encode_cursor(page_rows[-1].created_at, page_rows[-1].id) if has_more and page_rows else None

    return CursorPage[AssetOut](
        items=[AssetOut.model_validate(a) for a in page_rows],
        next_cursor=next_cursor,
        has_more=has_more,
        total_estimate=total_estimate,
    )


@router.get("/{asset_id}", response_model=AssetOut)
async def get_asset(
    asset_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AssetOut:
    asset = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")
    return AssetOut.model_validate(asset)


@router.post("", response_model=AssetOut, status_code=status.HTTP_201_CREATED)
async def create_asset(
    payload: AssetCreate,
    request: Request,
    current_user: User = Depends(require_roles(["admin"])),
    db: AsyncSession = Depends(get_db),
) -> AssetOut:
    existing = (await db.execute(select(Asset).where(Asset.name == payload.name))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An asset with that name already exists.")

    asset = Asset(**payload.model_dump())
    db.add(asset)
    await db.flush()
    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="ASSET_CREATED",
        resource_type="asset",
        resource_id=asset.id,
        details={"name": asset.name, "environment": asset.environment},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(asset)
    await cache_delete(DASHBOARD_CACHE_KEY)
    return AssetOut.model_validate(asset)


@router.patch("/{asset_id}", response_model=AssetOut)
async def update_asset(
    asset_id: str,
    payload: AssetUpdate,
    request: Request,
    current_user: User = Depends(require_roles(["admin", "analyst"])),
    db: AsyncSession = Depends(get_db),
) -> AssetOut:
    asset = (await db.execute(select(Asset).where(Asset.id == asset_id))).scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")

    if payload.status is not None:
        asset.status = payload.status
    if payload.events_per_min is not None:
        asset.events_per_min = payload.events_per_min

    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="ASSET_UPDATED",
        resource_type="asset",
        resource_id=asset.id,
        details=payload.model_dump(exclude_none=True),
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(asset)
    await cache_delete(DASHBOARD_CACHE_KEY)
    return AssetOut.model_validate(asset)
