import asyncio
import json
from dataclasses import dataclass
from typing import AsyncGenerator, Dict, Set

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)


@dataclass(eq=False)
class Subscriber:
    queue: asyncio.Queue
    dropped: int = 0


class AlertStreamHub:
    """In-process async pub/sub hub with bounded queues for SSE backpressure."""

    def __init__(self) -> None:
        self._subscribers: Set[Subscriber] = set()
        self._lock = asyncio.Lock()

    async def subscribe(self) -> Subscriber:
        settings = get_settings()
        sub = Subscriber(queue=asyncio.Queue(maxsize=settings.SSE_QUEUE_MAXSIZE))
        async with self._lock:
            self._subscribers.add(sub)
        return sub

    async def unsubscribe(self, sub: Subscriber) -> None:
        async with self._lock:
            self._subscribers.discard(sub)

    async def publish(self, event_type: str, data: Dict) -> None:
        payload = json.dumps({"type": event_type, "data": data}, default=str)
        async with self._lock:
            subscribers = list(self._subscribers)

        for sub in subscribers:
            if sub.queue.full():
                # Backpressure policy: drop oldest queued item so slow consumer never OOMs worker
                try:
                    sub.queue.get_nowait()
                    sub.dropped += 1
                except asyncio.QueueEmpty:
                    pass
            try:
                sub.queue.put_nowait(payload)
            except asyncio.QueueFull:
                sub.dropped += 1

    async def event_generator(self, sub: Subscriber) -> AsyncGenerator[str, None]:
        try:
            yield f"event: connected\ndata: {json.dumps({'status': 'connected'})}\n\n"
            while True:
                try:
                    payload = await asyncio.wait_for(sub.queue.get(), timeout=15.0)
                    if sub.dropped > 0:
                        dropped = sub.dropped
                        sub.dropped = 0
                        yield f"event: backpressure\ndata: {json.dumps({'dropped_events': dropped})}\n\n"
                    yield f"event: alert\ndata: {payload}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            await self.unsubscribe(sub)


alert_stream_hub = AlertStreamHub()
