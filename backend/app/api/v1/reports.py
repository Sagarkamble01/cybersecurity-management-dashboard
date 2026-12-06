from typing import Literal, Optional

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.services.report_service import generate_alerts_csv, generate_executive_pdf

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/export/csv")
async def export_alerts_csv(
    severity: Optional[Literal["Critical", "High", "Medium", "Low"]] = Query(default=None),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    csv_bytes = await generate_alerts_csv(db, severity=severity)
    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="aegisvault-alerts-report.csv"'},
    )


@router.get("/export/pdf")
async def export_executive_pdf(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    pdf_bytes = await generate_executive_pdf(db)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="aegisvault-executive-report.pdf"'},
    )
