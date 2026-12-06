import os
import random
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import get_logger, mask_email, mask_ip
from app.core.security import hash_password, hash_token
from app.models import Alert, ApiKey, Asset, AuditLog, Incident, IncidentTimelineEvent, User

logger = get_logger(__name__)

GEO_LOCATIONS = [
    ("US", 37.7749, -122.4194, "198.51.100.42"),
    ("DE", 50.1109, 8.6821, "203.0.113.78"),
    ("GB", 51.5074, -0.1278, "192.0.2.114"),
    ("SG", 1.3521, 103.8198, "198.51.100.199"),
    ("JP", 35.6762, 139.6503, "203.0.113.210"),
    ("BR", -23.5505, -46.6333, "192.0.2.88"),
    ("IN", 19.0760, 72.8777, "198.51.100.65"),
    ("FR", 48.8566, 2.3522, "203.0.113.14"),
    ("CA", 43.6532, -79.3832, "192.0.2.201"),
    ("AU", -33.8688, 151.2093, "198.51.100.131"),
]

ENDPOINTS = [
    "/api/v1/auth/token",
    "/api/v2/payments/settlement",
    "/api/v1/treasury/wire-export",
    "/api/v1/admin/iam/roles",
    "/graphql",
    "/api/v1/vault/keys",
    "/oauth2/authorize",
    "/api/v1/webhooks/stripe",
]

ALERT_TEMPLATES = [
    ("Credential Stuffing Burst Detected", "Brute Force", "Critical", 94),
    ("Anomalous SQL Predicate on Settlement API", "SQL Injection", "Critical", 92),
    ("Cross-Region IAM Role Assumption", "Privilege Escalation", "High", 81),
    ("Unusual TLS Egress to Unverified ASN", "Anomalous Egress", "High", 76),
    ("JWT Signature Algorithm Mismatch Probe", "API Abuse", "High", 79),
    ("High-Rate GraphQL Introspection Sweep", "API Abuse", "Medium", 58),
    ("Deprecated TLS 1.1 Handshake Attempt", "Policy Violation", "Low", 28),
    ("DNS Tunneling Entropy Spike", "Malware Beacon", "Critical", 96),
    ("Automated Card-Testing Velocity Spike", "API Abuse", "Medium", 63),
    ("Container Breakout Syscall Anomaly", "Privilege Escalation", "Critical", 98),
]


async def seed_demo_data(db: AsyncSession) -> None:
    existing = await db.execute(select(User.id).limit(1))
    if existing.scalar_one_or_none() is not None:
        return

    now = datetime.now(timezone.utc)
    demo_pass = os.environ.get("DEMO_USER_PASSWORD", "AegisDemo!2026")

    admin_user = User(
        id=str(uuid.uuid4()),
        email="admin@aegisvault.demo",
        full_name="Elena Vance (CISO)",
        hashed_password=hash_password(demo_pass),
        role="admin",
        is_active=True,
    )
    analyst_user = User(
        id=str(uuid.uuid4()),
        email="analyst@aegisvault.demo",
        full_name="Marcus Sterling (Lead SOC)",
        hashed_password=hash_password(demo_pass),
        role="analyst",
        is_active=True,
    )
    viewer_user = User(
        id=str(uuid.uuid4()),
        email="viewer@aegisvault.demo",
        full_name="Clara Lindqvist (Risk Auditor)",
        hashed_password=hash_password(demo_pass),
        role="viewer",
        is_active=True,
    )
    db.add_all([admin_user, analyst_user, viewer_user])
    await db.flush()

    assets_spec = [
        ("prod-auth-gateway-01", "auth-gw-01.internal.aegisvault.demo", "10.10.4.12", "IAM Controller", "Production", "CloudTrail", "Healthy", "us-east-1", 1420),
        ("prod-settlement-api-02", "settle-02.internal.aegisvault.demo", "10.10.8.44", "Cloud Gateway", "Production", "Nginx Access", "Degraded", "eu-central-1", 3180),
        ("prod-ledger-db-primary", "pg-ledger-01.internal.aegisvault.demo", "10.10.12.5", "Database Cluster", "Production", "Syslog TLS", "Healthy", "us-east-1", 890),
        ("prod-edge-waf-eu", "waf-eu-01.internal.aegisvault.demo", "10.20.1.9", "WAF", "Production", "Nginx Access", "Healthy", "eu-west-2", 5240),
        ("prod-k8s-worker-ap1", "k8s-ap1-node07.internal.aegisvault.demo", "10.30.6.17", "Kubernetes Node", "Production", "eBPF Sensor", "Healthy", "ap-southeast-1", 2150),
        ("stg-treasury-core", "stg-treasury.internal.aegisvault.demo", "10.40.2.23", "Cloud Gateway", "Staging", "CloudTrail", "Healthy", "us-west-2", 310),
        ("corp-idp-bridge", "idp-bridge.corp.aegisvault.demo", "10.50.0.14", "IAM Controller", "Corporate", "OSQuery", "Healthy", "eu-central-1", 460),
        ("prod-vault-hsm-01", "hsm-01.internal.aegisvault.demo", "10.10.99.2", "Database Cluster", "Production", "Syslog TLS", "Degraded", "us-east-1", 640),
    ]

    assets: list[Asset] = []
    for name, host, ip, atype, env, src, st, region, epm in assets_spec:
        asset = Asset(
            id=str(uuid.uuid4()),
            name=name,
            hostname=host,
            ip_address=ip,
            asset_type=atype,
            environment=env,
            log_source=src,
            status=st,
            region=region,
            events_per_min=epm,
            last_seen_at=now - timedelta(seconds=random.randint(5, 90)),
            created_at=now - timedelta(days=30),
        )
        assets.append(asset)
    db.add_all(assets)
    await db.flush()

    incidents_spec = [
        (
            "INC-2026-0412",
            "Coordinated Credential Stuffing on Auth Gateway",
            "High-velocity distributed authentication attempts targeting /api/v1/auth/token from rotating residential proxies.",
            "Critical",
            "Open",
            assets[0].id,
            "TA0006 - Credential Access",
        ),
        (
            "INC-2026-0411",
            "SQL Injection Probing Against Settlement API",
            "WAF and eBPF sensors flagged union-based SQL payloads targeting payment settlement query parameters.",
            "Critical",
            "Contained",
            assets[1].id,
            "TA0001 - Initial Access",
        ),
        (
            "INC-2026-0410",
            "Anomalous Cross-Region IAM Role Escalation",
            "Service principal assumed elevated KMS decryption permissions outside approved maintenance window.",
            "High",
            "Open",
            assets[6].id,
            "TA0004 - Privilege Escalation",
        ),
        (
            "INC-2026-0409",
            "Suspected DNS Beaconing from Kubernetes Node",
            "Elevated Shannon entropy detected on outbound TXT queries from isolated container namespace.",
            "High",
            "Contained",
            assets[4].id,
            "TA0011 - Command and Control",
        ),
        (
            "INC-2026-0408",
            "HSM Key Read Latency & Policy Alert",
            "Repeated unauthorized key-metadata enumeration attempts triggered HSM rate-limit quarantine.",
            "Medium",
            "Resolved",
            assets[7].id,
            "TA0007 - Discovery",
        ),
    ]

    incidents: list[Incident] = []
    for idx, (code, title, summary, sev, st, asset_id, tactic) in enumerate(incidents_spec):
        inc = Incident(
            id=str(uuid.uuid4()),
            reference_code=code,
            title=title,
            summary=summary,
            severity=sev,
            status=st,
            affected_asset_id=asset_id,
            lead_analyst_id=analyst_user.id,
            mitre_tactic=tactic,
            created_at=now - timedelta(hours=idx * 4 + 1),
            updated_at=now - timedelta(minutes=idx * 25 + 5),
        )
        incidents.append(inc)
    db.add_all(incidents)
    await db.flush()

    for inc in incidents:
        events = [
            IncidentTimelineEvent(
                id=str(uuid.uuid4()),
                incident_id=inc.id,
                actor_name="AegisVault Detection Engine",
                event_type="Detected",
                message=f"Automated correlation rule opened {inc.reference_code} with severity {inc.severity}.",
                created_at=inc.created_at,
            ),
            IncidentTimelineEvent(
                id=str(uuid.uuid4()),
                incident_id=inc.id,
                actor_name="Marcus Sterling (Lead SOC)",
                event_type="Triage",
                message="Validated telemetry signatures and isolated offending ASN prefixes at edge WAF.",
                created_at=inc.created_at + timedelta(minutes=12),
            ),
        ]
        if inc.status in ("Contained", "Resolved"):
            events.append(
                IncidentTimelineEvent(
                    id=str(uuid.uuid4()),
                    incident_id=inc.id,
                    actor_name="Marcus Sterling (Lead SOC)",
                    event_type="Containment",
                    message="Applied dynamic rate-limit blocklist and rotated short-lived session credentials.",
                    created_at=inc.created_at + timedelta(minutes=34),
                )
            )
        if inc.status == "Resolved":
            events.append(
                IncidentTimelineEvent(
                    id=str(uuid.uuid4()),
                    incident_id=inc.id,
                    actor_name="Elena Vance (CISO)",
                    event_type="Resolved",
                    message="Post-incident verification passed; zero data exfiltration confirmed.",
                    created_at=inc.created_at + timedelta(hours=2),
                )
            )
        db.add_all(events)

    rng = random.Random(42)
    statuses = ["New", "Investigating", "Resolved"]
    alerts: list[Alert] = []
    for i in range(140):
        tpl = ALERT_TEMPLATES[i % len(ALERT_TEMPLATES)]
        geo = GEO_LOCATIONS[i % len(GEO_LOCATIONS)]
        endpoint = ENDPOINTS[i % len(ENDPOINTS)]
        asset = assets[i % len(assets)]
        linked_inc = incidents[i % len(incidents)].id if i % 4 == 0 else None
        status_choice = statuses[0] if i < 38 else (statuses[1] if i < 78 else statuses[2])
        created = now - timedelta(minutes=i * 10 + rng.randint(0, 8))
        alerts.append(
            Alert(
                id=str(uuid.uuid4()),
                title=f"{tpl[0]} #{1000 + i}",
                description=f"Sensor {asset.log_source} on {asset.name} observed anomalous request pattern targeting {endpoint}.",
                severity=tpl[2],
                status=status_choice,
                category=tpl[1],
                source_ip=geo[3],
                source_country=geo[0],
                source_lat=geo[1],
                source_lon=geo[2],
                target_endpoint=endpoint,
                asset_id=asset.id,
                incident_id=linked_inc,
                assigned_to=analyst_user.id if status_choice != "New" else None,
                risk_score=min(99, max(12, tpl[3] + rng.randint(-5, 3))),
                raw_payload={
                    "rule_id": f"AGV-{200 + (i % 45)}",
                    "http_method": "POST" if "auth" in endpoint or "payments" in endpoint else "GET",
                    "waf_action": "BLOCKED" if tpl[2] in ("Critical", "High") else "MONITORED",
                    "tls_version": "TLSv1.3",
                },
                created_at=created,
                updated_at=created,
            )
        )
    db.add_all(alerts)

    # Demo API Key (hashed; never exposes raw key in DB)
    demo_api_key = ApiKey(
        id=str(uuid.uuid4()),
        user_id=admin_user.id,
        name="SIEM Export Connector (Prod)",
        key_prefix="agv_live_demo...8f2a",
        key_hash=hash_token("agv_live_demo_placeholder_key_do_not_use_in_prod"),
        scopes=["read:alerts", "read:assets", "read:reports"],
        is_active=True,
        last_used_at=now - timedelta(minutes=18),
        created_at=now - timedelta(days=14),
    )
    db.add(demo_api_key)

    audit_entries = [
        AuditLog(
            id=str(uuid.uuid4()),
            actor_id=admin_user.id,
            actor_email_masked=mask_email(admin_user.email),
            action="API_KEY_CREATED",
            resource_type="api_key",
            resource_id=demo_api_key.id,
            details={"name": "SIEM Export Connector (Prod)", "scopes": ["read:alerts", "read:assets"]},
            ip_masked=mask_ip("198.51.100.10"),
            created_at=now - timedelta(days=14),
        ),
        AuditLog(
            id=str(uuid.uuid4()),
            actor_id=analyst_user.id,
            actor_email_masked=mask_email(analyst_user.email),
            action="INCIDENT_CONTAINED",
            resource_type="incident",
            resource_id=incidents[1].id,
            details={"reference_code": incidents[1].reference_code, "status": "Contained"},
            ip_masked=mask_ip("198.51.100.22"),
            created_at=now - timedelta(hours=3),
        ),
    ]
    db.add_all(audit_entries)
    await db.commit()
    logger.info("Seeded AegisVault demo dataset successfully")
