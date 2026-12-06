from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from app.api.deps import get_current_user
from app.core.security import decode_access_token
from app.models import User
from app.services.stream_service import alert_stream_hub

router = APIRouter(prefix="/stream", tags=["Live Stream"])


@router.get("/alerts")
async def stream_alerts(
    _: User = Depends(get_current_user),
) -> StreamingResponse:
    subscriber = await alert_stream_hub.subscribe()
    return StreamingResponse(
        alert_stream_hub.event_generator(subscriber),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-store",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/alerts/status")
async def stream_status(
    token: str | None = Query(default=None),
    _: User = Depends(get_current_user),
) -> dict:
    # Endpoint for diagnostic verification
    if token:
        decode_access_token(token)
    return {"stream": "ready", "protocol": "sse", "backpressure": "bounded_drop_oldest"}
