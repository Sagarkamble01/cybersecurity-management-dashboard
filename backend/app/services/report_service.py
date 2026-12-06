import csv
import io
from datetime import datetime, timezone
from typing import List

from fpdf import FPDF
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import mask_ip
from app.models import Alert, Asset, Incident


async def generate_alerts_csv(db: AsyncSession, severity: str | None = None) -> bytes:
    stmt = select(Alert).order_by(desc(Alert.created_at)).limit(500)
    if severity:
        stmt = stmt.where(Alert.severity == severity)
    rows = (await db.execute(stmt)).scalars().all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Alert ID",
            "Title",
            "Severity",
            "Status",
            "Category",
            "Source IP (Masked)",
            "Country",
            "Target Endpoint",
            "Risk Score",
            "Created At (UTC)",
        ]
    )
    for a in rows:
        writer.writerow(
            [
                a.id,
                a.title,
                a.severity,
                a.status,
                a.category,
                mask_ip(a.source_ip),
                a.source_country,
                a.target_endpoint,
                a.risk_score,
                a.created_at.isoformat(),
            ]
        )
    return buf.getvalue().encode("utf-8")


async def generate_executive_pdf(db: AsyncSession) -> bytes:
    alerts: List[Alert] = list(
        (await db.execute(select(Alert).order_by(desc(Alert.created_at)).limit(25))).scalars().all()
    )
    incidents: List[Incident] = list(
        (await db.execute(select(Incident).order_by(desc(Incident.created_at)).limit(10))).scalars().all()
    )
    assets: List[Asset] = list((await db.execute(select(Asset))).scalars().all())

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Header band
    pdf.set_fill_color(29, 78, 216)
    pdf.rect(0, 0, 210, 28, style="F")
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_xy(12, 8)
    pdf.cell(0, 8, "AegisVault Security - Executive Threat & Compliance Report")
    pdf.set_font("Helvetica", "", 9)
    pdf.set_xy(12, 17)
    pdf.cell(
        0,
        6,
        f"Generated UTC: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')} | Classification: Internal Security Telemetry",
    )

    pdf.set_text_color(15, 23, 42)
    pdf.set_xy(12, 36)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "1. Executive Posture Summary", new_x="LMARGIN", new_y="NEXT")

    pdf.set_font("Helvetica", "", 10)
    crit_count = sum(1 for a in alerts if a.severity == "Critical")
    healthy_assets = sum(1 for s in assets if s.status == "Healthy")
    pdf.multi_cell(
        0,
        6,
        (
            f"Monitored Assets: {len(assets)} ({healthy_assets} Healthy) | "
            f"Recent Sampled Alerts: {len(alerts)} ({crit_count} Critical) | "
            f"Active Tracked Incidents: {len(incidents)}"
        ),
    )
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "2. Active & Recent Security Incidents", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 9)
    for inc in incidents:
        pdf.set_text_color(15, 23, 42)
        pdf.cell(
            0,
            6,
            f"[{inc.reference_code}] ({inc.severity} / {inc.status}) - {inc.title[:78]}",
            new_x="LMARGIN",
            new_y="NEXT",
        )

    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "3. Latest Alert Telemetry (Source IPs Masked)", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 8)
    for a in alerts[:15]:
        pdf.cell(
            0,
            5,
            f"{a.created_at.strftime('%Y-%m-%d %H:%M')} | {a.severity:<8} | {a.status:<13} | {mask_ip(a.source_ip):<16} | {a.target_endpoint[:36]}",
            new_x="LMARGIN",
            new_y="NEXT",
        )

    raw_bytes = pdf.output()
    return bytes(raw_bytes)
