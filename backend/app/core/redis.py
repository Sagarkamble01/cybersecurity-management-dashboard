import asyncio
import json
import time
from typing import Any, Dict, Optional

import redis.asyncio as aioredis

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)


class InMemoryRedis:
    """Thread-safe async in-memory Redis-compatible fallback for local dev/testing."""

    def __init__(self) -> None:
        self._store: Dict[str, tuple[Any, Optional[float]]] = {}
        self._lock = asyncio.Lock()

    def _purge_if_expired(self, key: str) -> None:
        entry = self._store.get(key)
        if entry is not None:
            _, exp = entry
            if exp is not None and time.monotonic() >= exp:
                self._store.pop(key, None)

    async def ping(self) -> bool:
        return True

    async def get(self, key: str) -> Optional[str]:
        async with self._lock:
            self._purge_if_expired(key)
            entry = self._store.get(key)
            return entry[0] if entry is not None else None

    async def set(self, key: str, value: str, ex: Optional[int] = None) -> bool:
        async with self._lock:
            exp = time.monotonic() + ex if ex is not None else None
            self._store[key] = (value, exp)
            return True

    async def delete(self, *keys: str) -> int:
        async with self._lock:
            removed = 0
            for key in keys:
                if key in self._store:
                    del self._store[key]
                    removed += 1
            return removed

    async def incr(self, key: str) -> int:
        async with self._lock:
            self._purge_if_expired(key)
            entry = self._store.get(key)
            if entry is None:
                self._store[key] = ("1", None)
                return 1
            val = int(entry[0]) + 1
            self._store[key] = (str(val), entry[1])
            return val

    async def expire(self, key: str, seconds: int) -> bool:
        async with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return False
            self._store[key] = (entry[0], time.monotonic() + seconds)
            return True

    async def ttl(self, key: str) -> int:
        async with self._lock:
            self._purge_if_expired(key)
            entry = self._store.get(key)
            if entry is None:
                return -2
            if entry[1] is None:
                return -1
            return max(0, int(entry[1] - time.monotonic()))

    async def close(self) -> None:
        self._store.clear()


_redis_client: Optional[Any] = None


async def get_redis() -> Any:
    global _redis_client
    if _redis_client is None:
        settings = get_settings()
        if settings.REDIS_URL.startswith("memory://"):
            _redis_client = InMemoryRedis()
        else:
            _redis_client = aioredis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                max_connections=50,
            )
    return _redis_client


async def reset_redis_client() -> None:
    global _redis_client
    if _redis_client is not None:
        await _redis_client.close()
        _redis_client = None


async def cache_get_json(key: str) -> Optional[Any]:
    client = await get_redis()
    raw = await client.get(key)
    if raw is None:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


async def cache_set_json(key: str, value: Any, ttl_seconds: int = 15) -> None:
    client = await get_redis()
    await client.set(key, json.dumps(value, default=str), ex=ttl_seconds)


async def cache_delete(key: str) -> None:
    client = await get_redis()
    await client.delete(key)
