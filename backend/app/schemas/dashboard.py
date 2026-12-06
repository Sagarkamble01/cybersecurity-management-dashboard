from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.common import StrictSchema


class SeverityPoint(BaseModel):
    severity: str
    count: int


class TimeSeriesPoint(BaseModel):
    bucket: str
    critical: int
    high: int
    medium: int
    low: int
    total: int


class TopEndpointPoint(BaseModel):
    endpoint: str
    hits: int
    critical_hits: int


class GeoIpPoint(BaseModel):
    country: str
    lat: float
    lon: float
    count: int
    severity: str


class SystemHealthMetrics(BaseModel):
    api_latency_ms: float
    ingestion_eps: int
    active_sensors: int
    total_sensors: int
    uptime_pct: float
    redis_status: str
    database_status: str


class DashboardSummaryOut(BaseModel):
    total_alerts_24h: int
    open_critical_alerts: int
    active_incidents: int
    mean_time_to_ack_min: float
    severity_breakdown: List[SeverityPoint]
    alerts_over_time: List[TimeSeriesPoint]
    top_attacked_endpoints: List[TopEndpointPoint]
    geo_ip_origins: List[GeoIpPoint]
    system_health: SystemHealthMetrics
    cached: bool = False


class ProfileUpdate(StrictSchema):
    full_name: str = Field(min_length=2, max_length=120)


class NotificationPrefsUpdate(StrictSchema):
    email_critical: bool
    email_daily_digest: bool
    slack_alerts: bool
    weekly_executive_pdf: bool


class ApiKeyCreate(StrictSchema):
    name: str = Field(min_length=2, max_length=100)
    scopes: List[Literal["read:alerts", "write:alerts", "read:assets", "read:reports"]] = Field(
        default_factory=lambda: ["read:alerts"]
    )


class ApiKeyOut(StrictSchema):
    id: str
    name: str
    key_prefix: str
    scopes: List[str]
    is_active: bool
    last_used_at: Optional[datetime] = None
    created_at: datetime


class ApiKeyCreatedOut(ApiKeyOut):
    raw_key: str


class TeamMemberOut(StrictSchema):
    id: str
    email_masked: str
    full_name: str
    role: Literal["admin", "analyst", "viewer"]
    is_active: bool
    created_at: datetime


class TeamRoleUpdate(StrictSchema):
    role: Literal["admin", "analyst", "viewer"]
    is_active: Optional[bool] = None


class AuditLogOut(StrictSchema):
    id: str
    actor_email_masked: str
    action: str
    resource_type: str
    resource_id: str
    details: Dict[str, object]
    ip_masked: str
    created_at: datetime
