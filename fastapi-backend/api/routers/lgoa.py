from fastapi import APIRouter, Depends, Body
from sqlalchemy.orm import Session
from typing import Dict, Any
import json
import logging
import uuid

logger = logging.getLogger(__name__)

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.ward import Ward
from models.project import Project
from models.health import HealthFacility
from models.education import School
from models.cooperative import Cooperative
from models.judicial import JudicialCase
from models.darta_chalani import Darta, Chalani
from models.circular import OfficialCircular, CircularDeliveryReceipt, SubordinateUnit
from models.setting import SystemSetting
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/lgoa",
    tags=["LGOA 2074 Compliance (स्थानीय सरकार सञ्चालन ऐन, २०७४)"]
)

DEFAULT_CHECKLIST: Dict[str, bool] = {
    "sec12_ward_services": True,
    "sec24_resource_ceiling": True,
    "sec24_ward_prioritization": True,
    "sec24_asar10_budget": True,
    "sec24_asar30_approval": False,
    "sec47_judicial_classification": True,
    "sec47_ward_mediation": False,
    "sec65_revenue_committee": True,
    "sec77_internal_audit": False,
    "sec78_public_hearing": True,
    "sec102_local_gazette": True,
    "sch9_grant_deduplication": True,
    "sch9_mining_royalty_60_40": True,
    "sch9_hmis_iemis_sync": True,
    "sch9_bipad_sync": True,
}


def _safe_count(fn, default: int = 0) -> int:
    try:
        return int(fn() or 0)
    except Exception:
        return default


@router.get("/compliance-summary")
def get_lgoa_compliance_summary(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    wards_cnt = _safe_count(lambda: ctx.filter_query(db.query(Ward), Ward).count())
    projects = []
    try:
        projects = ctx.filter_query(db.query(Project), Project).all()
    except Exception:
        projects = []

    internal_projects = 0
    conditional_grant_projects = 0
    matching_grant_projects = 0
    special_grant_projects = 0
    ward_level_projects = 0
    for p in projects:
        src = f"{p.budget_source or ''} {p.funding_source or ''}".lower()
        if "सशर्त" in src or "conditional" in src:
            conditional_grant_projects += 1
        elif "समपूरक" in src or "matching" in src:
            matching_grant_projects += 1
        elif "विशेष" in src or "special" in src:
            special_grant_projects += 1
        else:
            internal_projects += 1
        if "वडा" in (p.level or ""):
            ward_level_projects += 1

    health_cnt = _safe_count(lambda: ctx.filter_query(db.query(HealthFacility).filter(HealthFacility.deleted_at.is_(None)), HealthFacility).count())
    school_cnt = _safe_count(lambda: ctx.filter_query(db.query(School).filter(School.deleted_at.is_(None)), School).count())
    coop_cnt = _safe_count(lambda: ctx.filter_query(db.query(Cooperative), Cooperative).count())
    judicial_cnt = _safe_count(lambda: ctx.filter_query(db.query(JudicialCase), JudicialCase).count())
    darta_cnt = _safe_count(lambda: ctx.filter_query(db.query(Darta), Darta).count())
    chalani_cnt = _safe_count(lambda: ctx.filter_query(db.query(Chalani), Chalani).count())
    circular_cnt = _safe_count(lambda: ctx.filter_query(db.query(OfficialCircular), OfficialCircular).count())
    unit_cnt = _safe_count(lambda: ctx.filter_query(db.query(SubordinateUnit).filter(SubordinateUnit.is_active.is_(True)), SubordinateUnit).count())
    receipt_cnt = _safe_count(lambda: ctx.filter_query(db.query(CircularDeliveryReceipt), CircularDeliveryReceipt).count())
    read_cnt = _safe_count(lambda: ctx.filter_query(db.query(CircularDeliveryReceipt).filter(CircularDeliveryReceipt.delivery_status.in_(["read", "acknowledged", "replied"])), CircularDeliveryReceipt).count())

    # Load tenant checklist state
    checklist = dict(DEFAULT_CHECKLIST)
    setting = db.query(SystemSetting).filter(
        SystemSetting.tenant_id == ctx.effective_tenant_id,
        SystemSetting.key == "lgoa_2074_checklist",
    ).first()
    if setting and setting.value:
        try:
            checklist.update(json.loads(setting.value))
        except Exception as exc:
            logger.warning("Failed to parse lgoa_2074_checklist setting for tenant %s: %s", ctx.effective_tenant_id, exc)

    completed = sum(1 for v in checklist.values() if v)
    total_items = len(checklist)
    readiness_score = round((completed / total_items) * 100, 1) if total_items else 0

    return {
        "readinessScore": readiness_score,
        "completedMilestones": completed,
        "totalMilestones": total_items,
        "checklist": checklist,
        "metrics": {
            "wardsCount": wards_cnt,
            "totalProjects": len(projects),
            "wardLevelProjects": ward_level_projects,
            "internalProjects": internal_projects,
            "conditionalGrantProjects": conditional_grant_projects,
            "matchingGrantProjects": matching_grant_projects,
            "specialGrantProjects": special_grant_projects,
            "healthFacilitiesCount": health_cnt,
            "schoolsCount": school_cnt,
            "cooperativesCount": coop_cnt,
            "judicialCasesCount": judicial_cnt,
            "dartaCount": darta_cnt,
            "chalaniCount": chalani_cnt,
            "circularsCount": circular_cnt,
            "subordinateUnitsCount": unit_cnt,
            "circularCompliancePercent": round((read_cnt / receipt_cnt) * 100, 1) if receipt_cnt > 0 else 100.0,
        },
    }


@router.post("/checklist", dependencies=[Depends(require_staff_access)])
def update_lgoa_checklist(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    checklist = dict(DEFAULT_CHECKLIST)
    setting = db.query(SystemSetting).filter(
        SystemSetting.tenant_id == ctx.effective_tenant_id,
        SystemSetting.key == "lgoa_2074_checklist",
    ).first()
    if setting and setting.value:
        try:
            checklist.update(json.loads(setting.value))
        except Exception as exc:
            logger.warning("Failed to parse lgoa_2074_checklist setting for tenant %s: %s", ctx.effective_tenant_id, exc)

    updates = payload.get("checklist") if isinstance(payload.get("checklist"), dict) else payload
    for k, v in updates.items():
        if k in checklist:
            checklist[k] = bool(v)

    if not setting:
        setting = SystemSetting(
            id=str(uuid.uuid4()),
            tenant_id=ctx.effective_tenant_id,
            key="lgoa_2074_checklist",
            value=json.dumps(checklist),
            description="LGOA 2074 Statutory Compliance Checklist",
        )
    else:
        setting.value = json.dumps(checklist)
    db.add(setting)
    db.commit()

    completed = sum(1 for v in checklist.values() if v)
    return {
        "status": "ok",
        "checklist": checklist,
        "readinessScore": round((completed / len(checklist)) * 100, 1),
    }
