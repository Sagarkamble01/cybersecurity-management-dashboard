from datetime import datetime
from typing import Any, Dict, Literal, Optional

from pydantic import Field

from app.schemas.common import StrictSchema

SeverityType = Literal["Critical", "High", "Medium", "Low"]
AlertStatusType = Literal["New", "Investigating", "Resolved"]
IncidentStatusType = Literal["Open", "Contained", "Resolved"]


class AlertOut(StrictSchema):
    id: str
    title: str
    description: str
    severity: SeverityType
    status: AlertStatusType
    category: str
    source_ip: str
    source_country: str
    source_lat: float
    source_lon: float
    target_endpoint: str
    asset_id: str
    asset_name: Optional[str] = None
    incident_id: Optional[str] = None
    assigned_to: Optional[str] = None
    risk_score: int
    raw_payload: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class AlertStatusUpdate(StrictSchema):
    status: AlertStatusType
    note: Optional[str] = Field(default=None, max_length=500)


class TimelineEventOut(StrictSchema):
    id: str
    incident_id: str
    actor_name: str
    event_type: str
    message: str
    created_at: datetime


class TimelineNoteCreate(StrictSchema):
    event_type: Literal["Triage", "Containment", "Note", "Resolved"] = "Note"
    message: str = Field(min_length=3, max_length=1000)


class IncidentStatusUpdate(StrictSchema):
    status: IncidentStatusType


class IncidentAssetSummary(StrictSchema):
    id: str
    name: str
    hostname: str
    asset_type: str
    environment: str
    status: str
    region: str


class IncidentOut(StrictSchema):
    id: str
    reference_code: str
    title: str
    summary: str
    severity: SeverityType
    status: IncidentStatusType
    affected_asset_id: str
    affected_asset: Optional[IncidentAssetSummary] = None
    lead_analyst_id: Optional[str] = None
    mitre_tactic: str
    created_at: datetime
    updated_at: datetime


class IncidentDetailOut(IncidentOut):
    timeline: list[TimelineEventOut] = Field(default_factory=list)
    linked_alerts: list[AlertOut] = Field(default_factory=list)
