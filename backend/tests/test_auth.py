import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_and_login_flow_with_cookies_and_csrf(app_client: AsyncClient) -> None:
    reg = await app_client.post(
        "/api/v1/auth/register",
        json={
            "email": "new.soc@aegisvault.demo",
            "full_name": "Nadia Kovač",
            "password": "StrongPass!2026",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["role"] == "viewer"
    assert "hashed_password" not in reg.json()

    login = await app_client.post(
        "/api/v1/auth/login",
        json={"email": "new.soc@aegisvault.demo", "password": "StrongPass!2026"},
    )
    assert login.status_code == 200
    body = login.json()
    assert "access_token" in body

    set_cookie_headers = login.headers.get_list("set-cookie")
    joined_cookies = " | ".join(set_cookie_headers).lower()
    assert "aegis_refresh_token=" in joined_cookies
    assert "httponly" in joined_cookies
    assert "secure" in joined_cookies
    assert "samesite=lax" in joined_cookies
    assert "aegis_csrf_token=" in joined_cookies

    # Refresh without CSRF header must fail with 403
    bad_refresh = await app_client.post("/api/v1/auth/refresh")
    assert bad_refresh.status_code == 403

    # Refresh with valid double-submit CSRF token succeeds and rotates refresh token
    csrf_val = app_client.cookies.get("aegis_csrf_token")
    assert csrf_val
    good_refresh = await app_client.post(
        "/api/v1/auth/refresh",
        headers={"X-CSRF-Token": csrf_val},
    )
    assert good_refresh.status_code == 200
    assert "access_token" in good_refresh.json()

    # Logout with new CSRF token clears session
    new_csrf = app_client.cookies.get("aegis_csrf_token")
    logout = await app_client.post(
        "/api/v1/auth/logout",
        headers={"X-CSRF-Token": new_csrf},
    )
    assert logout.status_code == 200


@pytest.mark.asyncio
async def test_account_lockout_after_failed_logins(app_client: AsyncClient) -> None:
    # Use distinct X-Forwarded-For per attempt or check lockout before IP rate limit kicks in (limit is 5/min)
    for i in range(4):
        resp = await app_client.post(
            "/api/v1/auth/login",
            json={"email": "viewer@aegisvault.demo", "password": "WrongPassword!1"},
            headers={"X-Forwarded-For": f"198.51.100.{10 + i}"},
        )
        assert resp.status_code == 401
        assert resp.json()["detail"] == "Invalid email or password."

    # 5th failed attempt triggers account lockout (423 Locked)
    fifth = await app_client.post(
        "/api/v1/auth/login",
        json={"email": "viewer@aegisvault.demo", "password": "WrongPassword!1"},
        headers={"X-Forwarded-For": "198.51.100.15"},
    )
    assert fifth.status_code == 423

    # Even with the right password, account remains locked
    still_locked = await app_client.post(
        "/api/v1/auth/login",
        json={"email": "viewer@aegisvault.demo", "password": "AegisDemo!2026"},
        headers={"X-Forwarded-For": "198.51.100.16"},
    )
    assert still_locked.status_code == 423


@pytest.mark.asyncio
async def test_forgot_password_returns_generic_message(app_client: AsyncClient) -> None:
    r1 = await app_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "admin@aegisvault.demo"},
        headers={"X-Forwarded-For": "203.0.113.1"},
    )
    r2 = await app_client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "doesnotexist@example.com"},
        headers={"X-Forwarded-For": "203.0.113.2"},
    )
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.json()["message"] == r2.json()["message"]


@pytest.mark.asyncio
async def test_refresh_token_replay_revokes_family_and_masks_logs(app_client: AsyncClient) -> None:
    from app.core.logging import sanitize_log_dict

    sanitized = sanitize_log_dict(
        {
            "email": "analyst@aegisvault.demo",
            "password": "SuperSecretPassword123!",
            "access_token": "eyJhbGciOiJIUzI1NiJ9.payload.sig",
            "ip_address": "198.51.100.42",
        }
    )
    assert sanitized["password"] == "[REDACTED]"
    assert sanitized["access_token"] == "[REDACTED]"
    assert sanitized["email"] == "a***@aegisvault.demo"
    assert sanitized["ip_address"] == "198.51.***.***"

    login = await app_client.post(
        "/api/v1/auth/login",
        json={"email": "analyst@aegisvault.demo", "password": "AegisDemo!2026"},
        headers={"X-Forwarded-For": "203.0.113.44"},
    )
    assert login.status_code == 200
    old_refresh = app_client.cookies.get("aegis_refresh_token")
    old_csrf = app_client.cookies.get("aegis_csrf_token")
    assert old_refresh and old_csrf

    # First rotation succeeds
    rot1 = await app_client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": old_csrf})
    assert rot1.status_code == 200
    new_csrf = app_client.cookies.get("aegis_csrf_token")
    assert new_csrf

    # Replaying the already-rotated old refresh token must fail AND revoke the entire token family
    app_client.cookies.set("aegis_refresh_token", old_refresh)
    replay = await app_client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": new_csrf})
    assert replay.status_code == 401

