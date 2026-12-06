from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import decode_cursor, encode_cursor, get_client_ip, get_current_user, require_roles
from app.core.logging import mask_ip
from app.core.redis import cache_delete
from app.db.session import get_db
from app.models import Alert, Asset, Incident, IncidentTimelineEvent, User
from app.schemas.alert import (
    AlertOut,
    IncidentAssetSummary,
    IncidentDetailOut,
    IncidentOut,
    IncidentStatusUpdate,
    TimelineEventOut,
    TimelineNoteCreate,
)
from app.schemas.common import CursorPage
from app.services.auth_service import record_audit_log
from app.services.dashboard_service import DASHBOARD_CACHE_KEY

router = APIRouter(prefix="/incidents", tags=["Incidents"])


@router.get("", response_model=CursorPage[IncidentOut])
async def list_incidents(
    cursor: Optional[str] = Query(default=None, max_length=200),
    limit: int = Query(default=20, ge=1, le=50),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CursorPage[IncidentOut]:
    total_estimate = int((await db.execute(select(func.count(Incident.id)))).scalar_one() or 0)
    filters = []
    if cursor:
        c_ts, c_id = decode_cursor(cursor)
        filters.append(or_(Incident.created_at < c_ts, and_(Incident.created_at == c_ts, Incident.id < c_id)))

    stmt = (
        select(Incident, Asset)
        .join(Asset, Incident.affected_asset_id == Asset.id)
        .order_by(desc(Incident.created_at), desc(Incident.id))
        .limit(limit + 1)
    )
    if filters:
        stmt = stmt.where(and_(*filters))

    rows = (await db.execute(stmt)).all()
    has_more = len(rows) > limit
    page_rows = rows[:limit]
    items = []
    for inc, asset in page_rows:
        out = IncidentOut.model_validate(inc)
        out.affected_asset = IncidentAssetSummary.model_validate(asset)
        items.append(out)

    next_cursor = encode_cursor(page_rows[-1][0].created_at, page_rows[-1][0].id) if has_more and page_rows else None
    return CursorPage[IncidentOut](
        items=items,
        next_cursor=next_cursor,
        has_more=has_more,
        total_estimate=total_estimate,
    )


@router.get("/{incident_id}", response_model=IncidentDetailOut)
async def get_incident_detail(
    incident_id: str,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> IncidentDetailOut:
    res = await db.execute(
        select(Incident, Asset)
        .join(Asset, Incident.affected_asset_id == Asset.id)
        .where(Incident.id == incident_id)
    )
    row = res.first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    inc, asset = row

    tl_rows = (
        await db.execute(
            select(IncidentTimelineEvent)
            .where(IncidentTimelineEvent.incident_id == inc.id)
            .order_by(IncidentTimelineEvent.created_at.asc())
        )
    ).scalars().all()

    alert_rows = (
        await db.execute(
            select(Alert).where(Alert.incident_id == inc.id).order_by(desc(Alert.created_at)).limit(25)
        )
    ).scalars().all()

    linked_alerts = []
    for a in alert_rows:
        ao = AlertOut.model_validate(a)
        ao.source_ip = mask_ip(a.source_ip)
        ao.asset_name = asset.name
        linked_alerts.append(ao)

    detail = IncidentDetailOut.model_validate(inc)
    detail.affected_asset = IncidentAssetSummary.model_validate(asset)
    detail.timeline = [TimelineEventOut.model_validate(t) for t in tl_rows]
    detail.linked_alerts = linked_alerts
    return detail


@router.post("/{incident_id}/timeline", response_model=TimelineEventOut, status_code=status.HTTP_201_CREATED)
async def add_timeline_event(
    incident_id: str,
    payload: TimelineNoteCreate,
    request: Request,
    current_user: User = Depends(require_roles(["admin", "analyst"])),
    db: AsyncSession = Depends(get_db),
) -> TimelineEventOut:
    inc = (await db.execute(select(Incident).where(Incident.id == incident_id))).scalar_one_or_none()
    if inc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    event = IncidentTimelineEvent(
        incident_id=inc.id,
        actor_name=current_user.full_name,
        event_type=payload.event_type,
        message=payload.message,
    )
    db.add(event)
    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="INCIDENT_TIMELINE_ADDED",
        resource_type="incident",
        resource_id=inc.id,
        details={"event_type": payload.event_type},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(event)
    return TimelineEventOut.model_validate(event)


@router.patch("/{incident_id}/status", response_model=IncidentOut)
async def update_incident_status(
    incident_id: str,
    payload: IncidentStatusUpdate,
    request: Request,
    current_user: User = Depends(require_roles(["admin", "analyst"])),
    db: AsyncSession = Depends(get_db),
) -> IncidentOut:
    res = await db.execute(
        select(Incident, Asset)
        .join(Asset, Incident.affected_asset_id == Asset.id)
        .where(Incident.id == incident_id)
    )
    row = res.first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    inc, asset = row
    inc.status = payload.status
    db.add(
        IncidentTimelineEvent(
            incident_id=inc.id,
            actor_name=current_user.full_name,
            event_type="Containment" if payload.status == "Contained" else ("Resolved" if payload.status == "Resolved" else "Triage"),
            message=f"Incident status transitioned to {payload.status}.",
        )
    )
    await record_audit_log(
        db,
        actor_id=current_user.id,
        actor_email=current_user.email,
        action="INCIDENT_STATUS_UPDATED",
        resource_type="incident",
        resource_id=inc.id,
        details={"status": payload.status},
        client_ip=get_client_ip(request),
    )
    await db.commit()
    await db.refresh(inc)
    await cache_delete(DASHBOARD_CACHE_KEY)

    out = IncidentOut.model_validate(inc)
    out.affected_asset = IncidentAssetSummary.model_validate(asset)
    return out
