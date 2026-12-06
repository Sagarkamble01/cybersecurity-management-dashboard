from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, asc, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import decode_cursor, encode_cursor, get_client_ip, get_current_user, require_roles
from app.core.logging import mask_ip
from app.core.redis import cache_delete
from app.db.session import get_db
from app.models import Alert, Asset, User
from app.schemas.alert import AlertOut, AlertStatusUpdate
from app.schemas.common import CursorPage
from app.services.auth_service import record_audit_log
from app.services.dashboard_service import DASHBOARD_CACHE_KEY
from app.services.stream_service import alert_stream_hub

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("", response_model=CursorPage[AlertOut])
async def list_alerts(
    cursor: Optional[str] = Query(default=None, max_length=200),
    limit: int = Query(default=30, ge=1, le=100),
    severity: Optional[Literal["Critical", "High", "Medium", "Low"]] = Query(default=None),
    alert_status: Optional[Literal["New", "Investigating", "Resolved"]] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, max_length=120),
    sort_by: Literal["created_at", "risk_score", "severity"] = Query(default="created_at"),
    sort_dir: Literal["asc", "desc"] = Query(default="desc"),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CursorPage[AlertOut]:
    filters = []
    if severity:
        filters.append(Alert.severity == severity)
    if alert_status:
        filters.append(Alert.status == alert_status)
    if search:
        term = f"%{search.strip()}%"
        filters.append(
            or_(
                Alert.title.ilike(term),
                Alert.target_endpoint.ilike(term),
                Alert.category.ilike(term),
                Alert.source_country.ilike(term),
            )
        )

    total_stmt = select(func.count(Alert.id))
    if filters:
        total_stmt = total_stmt.where(and_(*filters))
    total_estimate = int((await db.execute(total_stmt)).scalar_one() or 0)

    if cursor is not None:
        c_ts, c_id = decode_cursor(cursor)
        if sort_dir == "desc":
            filters.append(or_(Alert.created_at < c_ts, and_(Alert.created_at == c_ts, Alert.id < c_id)))
        else:
            filters.append(or_(Alert.created_at > c_ts, and_(Alert.created_at == c_ts, Alert.id > c_id)))

    order_col = Alert.created_at if sort_by == "created_at" else (Alert.risk_score if sort_by == "risk_score" else Alert.severity)
    direction = desc if sort_dir == "desc" else asc

    stmt = (
        select(Alert, Asset.name)
        .join(Asset, Alert.asset_id == Asset.id)
        .order_by(direction(order_col), direction(Alert.created_at), direction(Alert.id))
        .limit(limit + 1)
    )
    if filters:
        stmt = stmt.where(and_(*filters))

    rows = (await db.execute(stmt)).all()
    has_more = len(rows) > limit
    page_rows = rows[:limit]

    items = []
    for alert, asset_name in page_rows:
        out = AlertOut.model_validate(alert)
        out.source_ip = mask_ip(alert.source_ip)
        out.asset_name = asset_name
        items.append(out)

    next_cursor = None
    if has_more and page_rows:
        last_alert = page_rows[-1][0]
        next_cursor = encode_cursor(last_alert.created_at, last_alert.id)

    return CursorPage[AlertOut](
        items=items,
        next_cursor=next_cursor,
        has_more=has_more,
        total_estimate=total_estimate,
    )


@router.get("/{alert_id}", response_model=AlertOut)
async def get_alert(
    alert_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AlertOut:
    res = await db.execute(
        select(Alert, Asset.name).join(Asset, Alert.asset_id == Asset.id).where(Alert.id == alert_id)
    )
    row = res.first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    alert, asset_name = row
    out = AlertOut.model_validate(alert)
    out.source_ip = mask_ip(alert.source_ip)
    out.asset_name = asset_name
    return out


@router.patch("/{alert_id}/status", response_model=AlertOut)
async def update_alert_status(
    alert_id: str,
    payload: AlertStatusUpdate,
    request: Request,
    current_user: User = Depends(require_roles(["admin", "analyst"])),
    db: AsyncSession = Depends(get_db),
) -> AlertOut:
    res = await db.execute(
        select(Alert, Asset.name).join(Asset, Alert.asset_id == Asset.id).where(Alert.id == alert_id)
    )
    row = res.first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    alert, asset_name = row

    prev_status = alert.status
    alert.status = payload.status
    alert.assigned_to = current_user.id

    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="ALERT_STATUS_UPDATED",
        resource_type="alert",
        resource_id=alert.id,
        details={"from": prev_status, "to": payload.status},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(alert)
    await cache_delete(DASHBOARD_CACHE_KEY)

    out = AlertOut.model_validate(alert)
    out.source_ip = mask_ip(alert.source_ip)
    out.asset_name = asset_name

    await alert_stream_hub.publish(
        "alert_updated",
        {
            "id": out.id,
            "title": out.title,
            "severity": out.severity,
            "status": out.status,
            "target_endpoint": out.target_endpoint,
            "created_at": out.created_at.isoformat(),
        },
    )
    return out
