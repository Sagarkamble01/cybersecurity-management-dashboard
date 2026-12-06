import pytest
from httpx import AsyncClient

from tests.conftest import login_and_get_headers


@pytest.mark.asyncio
async def test_input_validation_and_headers(app_client: AsyncClient) -> None:
    # Weak password rejected
    weak_reg = await app_client.post(
        "/api/v1/auth/register",
        json={"email": "weak@aegisvault.demo", "full_name": "Test User", "password": "password123"},
    )
    assert weak_reg.status_code == 422

    # Extra unallowed fields rejected (extra="forbid")
    extra_field = await app_client.post(
        "/api/v1/auth/register",
        json={
            "email": "extra@aegisvault.demo",
            "full_name": "Test User",
            "password": "StrongPass!2026",
            "role": "admin",
        },
    )
    assert extra_field.status_code == 422

    headers = await login_and_get_headers(app_client, "admin@aegisvault.demo")

    # Invalid cursor returns clean 400
    bad_cursor = await app_client.get("/api/v1/alerts?cursor=not_valid_base64!!!", headers=headers)
    assert bad_cursor.status_code == 400

    # SQL injection attempt in search query handled safely by parameterized ORM query
    sqli_search = await app_client.get(
        "/api/v1/alerts?search=' OR 1=1 --",
        headers=headers,
    )
    assert sqli_search.status_code == 200
    assert sqli_search.json()["items"] == []

    # Verify OWASP security headers on response
    assert "content-security-policy" in sqli_search.headers
    assert sqli_search.headers["x-frame-options"] == "DENY"
    assert sqli_search.headers["x-content-type-options"] == "nosniff"
    assert "strict-transport-security" in sqli_search.headers
    assert sqli_search.headers["referrer-policy"] == "strict-origin-when-cross-origin"


@pytest.mark.asyncio
async def test_cors_blocks_untrusted_origin(app_client: AsyncClient) -> None:
    untrusted = await app_client.options(
        "/api/v1/health",
        headers={
            "Origin": "https://evil.attacker.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert untrusted.headers.get("access-control-allow-origin") is None

    trusted = await app_client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert trusted.headers.get("access-control-allow-origin") == "http://localhost:5173"
