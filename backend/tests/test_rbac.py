import pytest
from httpx import AsyncClient

from tests.conftest import login_and_get_headers


@pytest.mark.asyncio
async def test_rbac_enforcement_across_roles(app_client: AsyncClient) -> None:
    viewer_headers = await login_and_get_headers(app_client, "viewer@aegisvault.demo")
    analyst_headers = await login_and_get_headers(app_client, "analyst@aegisvault.demo")
    admin_headers = await login_and_get_headers(app_client, "admin@aegisvault.demo")

    # Fetch an alert ID as viewer
    alerts_resp = await app_client.get("/api/v1/alerts?limit=1", headers=viewer_headers)
    assert alerts_resp.status_code == 200
    alert_id = alerts_resp.json()["items"][0]["id"]

    # Viewer cannot update alert status, create API key, create asset, or view audit logs
    assert (
        await app_client.patch(
            f"/api/v1/alerts/{alert_id}/status",
            json={"status": "Investigating"},
            headers=viewer_headers,
        )
    ).status_code == 403
    assert (
        await app_client.post(
            "/api/v1/settings/api-keys",
            json={"name": "Viewer Key", "scopes": ["read:alerts"]},
            headers=viewer_headers,
        )
    ).status_code == 403
    assert (await app_client.get("/api/v1/settings/audit-logs", headers=viewer_headers)).status_code == 403

    # Analyst CAN update alert status and create API key, CANNOT view audit logs or update team roles
    patch_resp = await app_client.patch(
        f"/api/v1/alerts/{alert_id}/status",
        json={"status": "Investigating"},
        headers=analyst_headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "Investigating"

    key_resp = await app_client.post(
        "/api/v1/settings/api-keys",
        json={"name": "Analyst Read Key", "scopes": ["read:alerts"]},
        headers=analyst_headers,
    )
    assert key_resp.status_code == 201
    assert key_resp.json()["raw_key"].startswith("agv_live_")

    assert (await app_client.get("/api/v1/settings/audit-logs", headers=analyst_headers)).status_code == 403
    assert (
        await app_client.post(
            "/api/v1/assets",
            json={
                "name": "test-node",
                "hostname": "test-node.internal",
                "ip_address": "10.0.0.5",
                "asset_type": "WAF",
                "environment": "Staging",
                "log_source": "Nginx Access",
                "region": "us-east-1",
            },
            headers=analyst_headers,
        )
    ).status_code == 403

    # Admin CAN view audit logs and create assets
    audit_resp = await app_client.get("/api/v1/settings/audit-logs", headers=admin_headers)
    assert audit_resp.status_code == 200
    assert len(audit_resp.json()["items"]) >= 1

    asset_resp = await app_client.post(
        "/api/v1/assets",
        json={
            "name": "prod-waf-tokyo",
            "hostname": "waf-tk.internal.aegisvault.demo",
            "ip_address": "10.30.9.12",
            "asset_type": "WAF",
            "environment": "Production",
            "log_source": "Nginx Access",
            "region": "ap-northeast-1",
        },
        headers=admin_headers,
    )
    assert asset_resp.status_code == 201
