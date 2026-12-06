"""Locust high-concurrency load test for AegisVault Security API.

Simulates 1,000+ concurrent SOC operators & telemetry readers hitting:
- /health and /ready probes
- /api/v1/dashboard/summary (Redis-cached aggregates)
- /api/v1/alerts (cursor-paginated indexed queries)
- /api/v1/assets & /api/v1/incidents
"""

import itertools
import os

from locust import FastHttpUser, between, events, task

_IP_COUNTER = itertools.count(1)
_SHARED_TOKEN: str | None = None


def _next_synthetic_ip() -> str:
    idx = next(_IP_COUNTER)
    octet3 = (idx // 250) % 250 + 1
    octet4 = (idx % 250) + 1
    return f"198.51.{octet3}.{octet4}"


@events.test_start.add_listener
def _bootstrap_auth(environment, **kwargs) -> None:
    """Authenticate once at test start so 1,000+ virtual users reuse valid JWTs without triggering auth lockout."""
    global _SHARED_TOKEN
    import urllib.request
    import json

    base = environment.host.rstrip("/")
    email = os.environ.get("LOADTEST_EMAIL", "viewer@aegisvault.demo")
    password = os.environ.get("LOADTEST_PASSWORD", "AegisDemo!2026")
    req = urllib.request.Request(
        f"{base}/api/v1/auth/login",
        data=json.dumps({"email": email, "password": password}).encode("utf-8"),
        headers={"Content-Type": "application/json", "X-Forwarded-For": "198.51.100.250"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        _SHARED_TOKEN = data["access_token"]


class AegisVaultUser(FastHttpUser):
    wait_time = between(0.2, 0.8)

    def on_start(self) -> None:
        self.client_ip = _next_synthetic_ip()
        self.headers = {
            "Authorization": f"Bearer {_SHARED_TOKEN}",
            "X-Forwarded-For": self.client_ip,
        }

    @task(4)
    def dashboard_summary(self) -> None:
        self.client.get("/api/v1/dashboard/summary", headers=self.headers, name="GET /dashboard/summary")

    @task(4)
    def list_alerts(self) -> None:
        self.client.get("/api/v1/alerts?limit=30", headers=self.headers, name="GET /alerts")

    @task(2)
    def list_assets(self) -> None:
        self.client.get("/api/v1/assets?limit=25", headers=self.headers, name="GET /assets")

    @task(2)
    def list_incidents(self) -> None:
        self.client.get("/api/v1/incidents?limit=10", headers=self.headers, name="GET /incidents")

    @task(1)
    def health_probe(self) -> None:
        self.client.get("/health", name="GET /health")
