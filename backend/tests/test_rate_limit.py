import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_strict_auth_rate_limit_returns_429_with_retry_after(app_client: AsyncClient) -> None:
    for i in range(5):
        resp = await app_client.post(
            "/api/v1/auth/forgot-password",
            json={"email": f"probe{i}@aegisvault.demo"},
            headers={"X-Forwarded-For": "198.51.100.250"},
        )
        assert resp.status_code == 200

    blocked = await app_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "probe6@aegisvault.demo"},
        headers={"X-Forwarded-For": "198.51.100.250"},
    )
    assert blocked.status_code == 429
    assert "retry-after" in blocked.headers
    assert int(blocked.headers["retry-after"]) >= 1
