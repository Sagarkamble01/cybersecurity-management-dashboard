from fastapi import APIRouter

from app.api.v1 import alerts, auth, dashboard, health, incidents, assets, reports, settings, stream

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(alerts.router)
api_router.include_router(incidents.router)
api_router.include_router(assets.router)
api_router.include_router(reports.router)
api_router.include_router(settings.router)
api_router.include_router(stream.router)
