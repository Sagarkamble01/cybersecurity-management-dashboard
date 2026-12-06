import time
from typing import Callable, Optional

from fastapi import HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse, Response

from app.core.config import get_settings
from app.core.redis import get_redis
from app.core.security import decode_access_token


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


async def check_rate_limit(
    bucket_key: str,
    limit: int,
    window_seconds: int = 60,
) -> tuple[bool, int, int, int]:
    """Increment counter in Redis and return (allowed, limit, remaining, retry_after)."""
    redis = await get_redis()
    window_slot = int(time.time() // window_seconds)
    full_key = f"rl:{bucket_key}:{window_slot}"
    count = await redis.incr(full_key)
    if count == 1:
        await redis.expire(full_key, window_seconds + 2)
    ttl = await redis.ttl(full_key)
    retry_after = max(1, ttl if ttl > 0 else window_seconds)
    remaining = max(0, limit - count)
    allowed = count <= limit
    return allowed, limit, remaining, retry_after


def rate_limit_dependency(
    scope: str,
    max_requests: Optional[int] = None,
    window_seconds: int = 60,
) -> Callable:
    """Strict endpoint-level rate limit (e.g., login/register/forgot-password)."""

    async def _limiter(request: Request) -> None:
        settings = get_settings()
        limit = max_requests if max_requests is not None else settings.RATE_LIMIT_AUTH_PER_MINUTE
        ip = _client_ip(request)
        key = f"ep:{scope}:ip:{ip}"
        allowed, lim, _, retry_after = await check_rate_limit(key, limit, window_seconds)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please try again later.",
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(lim),
                    "X-RateLimit-Remaining": "0",
                },
            )

    return _limiter


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Global Redis-backed per-IP and per-user rate limiter."""

    EXEMPT_PATHS = {"/health", "/ready", "/api/v1/health", "/api/v1/ready"}

    async def dispatch(self, request: Request, call_next) -> Response:
        if request.url.path in self.EXEMPT_PATHS or request.method == "OPTIONS":
            return await call_next(request)

        settings = get_settings()
        ip = _client_ip(request)

        # Determine per-user subject if valid bearer token present; fallback to IP
        subject_key = f"ip:{ip}"
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            try:
                payload = decode_access_token(auth_header[7:].strip())
                subject_key = f"user:{payload['sub']}"
            except Exception:
                subject_key = f"ip:{ip}"

        # Per-IP global guard (2x default limit to protect against multi-account abuse from one IP)
        ip_allowed, ip_lim, ip_rem, ip_retry = await check_rate_limit(
            f"global:ip:{ip}",
            limit=settings.RATE_LIMIT_DEFAULT_PER_MINUTE * 2,
            window_seconds=60,
        )
        if not ip_allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Rate limit exceeded. Please slow down."},
                headers={
                    "Retry-After": str(ip_retry),
                    "X-RateLimit-Limit": str(ip_lim),
                    "X-RateLimit-Remaining": "0",
                },
            )

        allowed, lim, rem, retry_after = await check_rate_limit(
            f"global:{subject_key}",
            limit=settings.RATE_LIMIT_DEFAULT_PER_MINUTE,
            window_seconds=60,
        )
        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Rate limit exceeded. Please try again later."},
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(lim),
                    "X-RateLimit-Remaining": "0",
                },
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(lim)
        response.headers["X-RateLimit-Remaining"] = str(rem)
        return response
