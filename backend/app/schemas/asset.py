from datetime import datetime
from typing import Literal, Optional

from pydantic import Field

from app.schemas.common import StrictSchema

AssetStatusType = Literal["Healthy", "Degraded", "Offline"]
EnvironmentType = Literal["Production", "Staging", "Corporate"]


class AssetOut(StrictSchema):
    id: str
    name: str
    hostname: str
    ip_address: str
    asset_type: str
    environment: EnvironmentType
    log_source: str
    status: AssetStatusType
    region: str
    events_per_min: int
    last_seen_at: datetime
    created_at: datetime


class AssetCreate(StrictSchema):
    name: str = Field(min_length=2, max_length=120)
    hostname: str = Field(min_length=3, max_length=255)
    ip_address: str = Field(min_length=7, max_length=64)
    asset_type: str = Field(min_length=2, max_length=64)
    environment: EnvironmentType = "Production"
    log_source: str = Field(min_length=2, max_length=64)
    region: str = Field(min_length=2, max_length=48)


class AssetUpdate(StrictSchema):
    status: Optional[AssetStatusType] = None
    events_per_min: Optional[int] = Field(default=None, ge=0, le=1000000)
