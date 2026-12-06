import pytest
from httpx import AsyncClient

from tests.conftest import login_and_get_headers


@pytest.mark.asyncio
async def test_alerts_pagination_incidents_assets_and_exports(app_client: AsyncClient) -> None:
    headers = await login_and_get_headers(app_client, "analyst@aegisvault.demo")

    # Cursor pagination across alerts
    page1 = await app_client.get("/api/v1/alerts?limit=25", headers=headers)
    assert page1.status_code == 200
    d1 = page1.json()
    assert len(d1["items"]) == 25
    assert d1["has_more"] is True
    assert d1["next_cursor"] is not None
    # Verify source IP masking
    assert "***" in d1["items"][0]["source_ip"]

    page2 = await app_client.get(f"/api/v1/alerts?limit=25&cursor={d1['next_cursor']}", headers=headers)
    assert page2.status_code == 200
    d2 = page2.json()
    assert len(d2["items"]) == 25
    assert d1["items"][0]["id"] != d2["items"][0]["id"]

    # Dashboard summary caching
    dash1 = await app_client.get("/api/v1/dashboard/summary", headers=headers)
    assert dash1.status_code == 200
    assert dash1.json()["cached"] is False
    dash2 = await app_client.get("/api/v1/dashboard/summary", headers=headers)
    assert dash2.status_code == 200
    assert dash2.json()["cached"] is True

    # Incidents list -> detail -> timeline note -> linked asset
    inc_list = await app_client.get("/api/v1/incidents", headers=headers)
    assert inc_list.status_code == 200
    inc_id = inc_list.json()["items"][0]["id"]

    inc_detail = await app_client.get(f"/api/v1/incidents/{inc_id}", headers=headers)
    assert inc_detail.status_code == 200
    detail_data = inc_detail.json()
    assert detail_data["affected_asset"] is not None
    assert len(detail_data["timeline"]) >= 2

    note_resp = await app_client.post(
        f"/api/v1/incidents/{inc_id}/timeline",
        json={"event_type": "Note", "message": "Verified WAF signature block rules on edge node."},
        headers=headers,
    )
    assert note_resp.status_code == 201

    # CSV and PDF exports
    csv_resp = await app_client.get("/api/v1/reports/export/csv", headers=headers)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert "Alert ID" in csv_resp.text

    pdf_resp = await app_client.get("/api/v1/reports/export/pdf", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")

    # Health & readiness
    assert (await app_client.get("/health")).status_code == 200
    ready = await app_client.get("/ready")
    assert ready.status_code == 200
    assert ready.json()["status"] == "ready"


@pytest.mark.asyncio
async def test_sse_stream_hub_subscription_and_backpressure() -> None:
    from app.services.stream_service import AlertStreamHub

    hub = AlertStreamHub()
    sub = await hub.subscribe()
    try:
        for i in range(105):
            await hub.publish("alert_created", {"id": f"al-{i}", "title": f"Alert {i}"})
        # Queue maxsize defaults to 100, so 5 oldest events should be dropped
        assert sub.queue.qsize() == 100
        assert sub.dropped == 5
    finally:
        await hub.unsubscribe(sub)
