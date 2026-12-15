from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid
from datetime import datetime

from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
from models.cooperative import Cooperative, CooperativeFinancialReport, CooperativeInspection, CooperativeMember, CooperativeRegulatoryNotice
from schemas.cooperative import (
    CooperativeOut, 
    CooperativeCreate, 
    CooperativeUpdate, 
    CooperativeFinancialReportCreate, 
    CooperativeInspectionCreate,
    CooperativeAnalyticsSummary,
    CooperativeMemberCreate,
    CooperativeMemberOut,
    CooperativeNoticeCreate,
    CooperativeNoticeOut,
    DualBorrowerCrossCheckResponse
)
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/cooperatives",
    tags=["Cooperative Regulation & COPOMIS"]
)


@router.get('/stats')
def get_cooperatives_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    total = ctx.filter_query(db.query(Cooperative), Cooperative).count()
    return {'total': total}

@router.get("", response_model=List[CooperativeOut])
def list_cooperatives(
    ward: Optional[int] = None,
    coop_type: Optional[str] = None,
    risk_level: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    query = ctx.filter_query(db.query(Cooperative), Cooperative)
    if ward:
        query = query.filter(Cooperative.ward_number == ward)
    if coop_type:
        query = query.filter(Cooperative.coop_type == coop_type)
    if risk_level:
        query = query.filter(Cooperative.risk_level == risk_level)
    if status:
        query = query.filter(Cooperative.status == status)
    return query.order_by(Cooperative.ward_number, Cooperative.name).all()


@router.get("/analytics/summary", response_model=CooperativeAnalyticsSummary)
def get_cooperative_analytics(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coops = ctx.filter_query(db.query(Cooperative), Cooperative).all()
    
    total = len(coops)
    active = sum(1 for c in coops if c.status == "सञ्चालनमा")
    problematic = sum(1 for c in coops if "समस्याग्रस्त" in (c.status or "") or "उच्च" in (c.risk_level or ""))
    
    total_m = sum(c.total_members_male or 0 for c in coops)
    total_f = sum(c.total_members_female or 0 for c in coops)
    total_members = sum(c.total_members or (c.total_members_male or 0) + (c.total_members_female or 0) for c in coops)
    
    total_share = float(sum(c.share_capital or 0 for c in coops))
    total_dep = float(sum(c.total_deposit or 0 for c in coops))
    total_loans = float(sum(c.total_loan_outstanding or 0 for c in coops))
    
    avg_liquidity = float(sum(c.liquidity_ratio or 0 for c in coops) / total) if total > 0 else 0.0
    avg_npl = float(sum(c.npl_ratio or 0 for c in coops) / total) if total > 0 else 0.0
    
    by_type = {}
    by_ward = {}
    by_risk = {}
    
    for c in coops:
        by_type[c.coop_type] = by_type.get(c.coop_type, 0) + 1
        w_key = f"वडा नं {c.ward_number}"
        by_ward[w_key] = by_ward.get(w_key, 0) + 1
        by_risk[c.risk_level or "अज्ञात"] = by_risk.get(c.risk_level or "अज्ञात", 0) + 1
        
    return {
        "total_cooperatives": total,
        "active_cooperatives": active,
        "problematic_cooperatives": problematic,
        "total_members": total_members,
        "total_male_members": total_m,
        "total_female_members": total_f,
        "total_share_capital": total_share,
        "total_deposits": total_dep,
        "total_loans": total_loans,
        "average_liquidity_ratio": round(avg_liquidity, 2),
        "average_npl_ratio": round(avg_npl, 2),
        "by_type": by_type,
        "by_ward": by_ward,
        "by_risk": by_risk
    }


@router.get("/gis/geojson")
def get_cooperatives_geojson(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coops = ctx.filter_query(db.query(Cooperative), Cooperative).all()
    features = []
    
    for c in coops:
        if c.latitude and c.longitude:
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [c.longitude, c.latitude]
                },
                "properties": {
                    "id": c.id,
                    "name": c.name,
                    "registration_no": c.registration_no,
                    "copomis_code": c.copomis_code,
                    "coop_type": c.coop_type,
                    "ward_number": c.ward_number,
                    "tole_address": c.tole_address,
                    "status": c.status,
                    "risk_level": c.risk_level,
                    "chairperson_name": c.chairperson_name,
                    "chairperson_phone": c.chairperson_phone,
                    "total_members": c.total_members,
                    "total_deposit": float(c.total_deposit or 0),
                    "total_loan": float(c.total_loan_outstanding or 0),
                    "liquidity_ratio": c.liquidity_ratio,
                    "npl_ratio": c.npl_ratio,
                    "last_agm_date_bs": c.last_agm_date_bs
                }
            })
            
    return {
        "type": "FeatureCollection",
        "features": features
    }


@router.get("/export/copomis-format")
def export_copomis_standard(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Exports municipal cooperative records conforming to National COPOMIS schema
    (Department of Cooperatives / सहकारी विभाग ढाँचा).
    """
    coops = ctx.filter_query(db.query(Cooperative), Cooperative).all()
    copomis_records = []
    from core.tenant import get_tenant_identity
    ident = get_tenant_identity(db, ctx)
    local_body_code = f"PALIKA-{ident['subdomain'].upper()}"
    
    for c in coops:
        copomis_records.append({
            "COPOMIS_REGISTRATION_ID": c.copomis_code or f"COP-{c.registration_no}",
            "LOCAL_BODY_CODE": local_body_code,
            "INSTITUTION_NAME_NP": c.name,
            "INSTITUTION_NAME_EN": c.name_en or "",
            "REGISTRATION_NO": c.registration_no,
            "REGISTRATION_DATE_BS": c.registration_date_bs,
            "CATEGORY": c.coop_type,
            "OPERATING_STATUS": c.status,
            "WARD_NO": c.ward_number,
            "ADDRESS_TOLE": c.tole_address or "",
            "PAN_NO": c.pan_number or "",
            "CONTACT_PHONE": c.phone or c.chairperson_phone or "",
            "MEMBERSHIP": {
                "MALE": c.total_members_male,
                "FEMALE": c.total_members_female,
                "TOTAL": c.total_members
            },
            "FINANCIAL_SUMMARY_NPR": {
                "SHARE_CAPITAL": float(c.share_capital or 0),
                "TOTAL_DEPOSIT": float(c.total_deposit or 0),
                "TOTAL_LOAN": float(c.total_loan_outstanding or 0),
                "RESERVE_FUND": float(c.reserve_fund or 0),
                "LIQUIDITY_PCT": c.liquidity_ratio,
                "NPL_PCT": c.npl_ratio
            },
            "GOVERNANCE": {
                "CHAIRPERSON": c.chairperson_name,
                "MANAGER": c.manager_name,
                "LAST_AGM_BS": c.last_agm_date_bs,
                "AUDIT_FISCAL_YEAR": c.last_audit_fiscal_year
            },
            "EXPORT_TIMESTAMP": datetime.utcnow().isoformat()
        })
        
    return {
        "source": "Municipal Digital Twins - Cooperative Regulation System",
        "copomis_specification_version": "2.4-NEPAL",
        "total_records": len(copomis_records),
        "cooperatives": copomis_records
    }


@router.post("", response_model=CooperativeOut, dependencies=[Depends(require_staff_access)])
def register_cooperative(
    coop_in: CooperativeCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    reg_suffix = uuid.uuid4().hex[:4].upper()
    prefix = "RM" if ctx.tenant_subdomain == "ramechhap" else "PPK"
    reg_no = f"{prefix}-COOP-2081-{reg_suffix}"
    copomis_code = f"COP-{prefix}-{reg_suffix}"
    
    # Calculate initial total members if not explicitly set
    tot_members = coop_in.total_members
    if tot_members == 0 and (coop_in.total_members_male + coop_in.total_members_female > 0):
        tot_members = coop_in.total_members_male + coop_in.total_members_female

    db_coop = Cooperative(
        id=str(uuid.uuid4()),
        tenant_id=ctx.effective_tenant_id,
        registration_no=reg_no,
        copomis_code=copomis_code,
        name=coop_in.name,
        name_en=coop_in.name_en,
        coop_type=coop_in.coop_type,
        status=coop_in.status,
        ward_number=coop_in.ward_number,
        tole_address=coop_in.tole_address,
        working_area=coop_in.working_area,
        registration_date_bs=coop_in.registration_date_bs,
        pan_number=coop_in.pan_number,
        phone=coop_in.phone,
        email=coop_in.email,
        latitude=coop_in.latitude,
        longitude=coop_in.longitude,
        chairperson_name=coop_in.chairperson_name,
        chairperson_phone=coop_in.chairperson_phone,
        manager_name=coop_in.manager_name,
        manager_phone=coop_in.manager_phone,
        total_members_male=coop_in.total_members_male,
        total_members_female=coop_in.total_members_female,
        total_members=tot_members,
        share_capital=coop_in.share_capital,
        total_deposit=coop_in.total_deposit,
        total_loan_outstanding=coop_in.total_loan_outstanding,
        reserve_fund=coop_in.reserve_fund,
        risk_level=coop_in.risk_level,
        liquidity_ratio=coop_in.liquidity_ratio,
        npl_ratio=coop_in.npl_ratio,
        last_agm_date_bs=coop_in.last_agm_date_bs,
        last_audit_fiscal_year=coop_in.last_audit_fiscal_year,
        copomis_sync_status=coop_in.copomis_sync_status or "प्रमाणीकरण बाँकी"
    )
    db.add(db_coop)
    db.commit()
    db.refresh(db_coop)
    return db_coop


@router.get("/{id}", response_model=CooperativeOut)
def get_cooperative(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter((Cooperative.id == id) | (Cooperative.registration_no == id)).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
    return coop


@router.put("/{id}", response_model=CooperativeOut, dependencies=[Depends(require_staff_access)])
def update_cooperative(
    id: str,
    coop_in: CooperativeUpdate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
    
    update_data = coop_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(coop, field, value)
        
    db.commit()
    db.refresh(coop)
    return coop


@router.delete("/{id}", dependencies=[Depends(require_staff_access)])
def delete_cooperative(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
    db.delete(coop)
    db.commit()
    return {"message": "Cooperative deleted successfully"}


@router.post("/{id}/financial-reports", dependencies=[Depends(require_staff_access)])
def submit_financial_report(
    id: str,
    report_in: CooperativeFinancialReportCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
        
    # Automatic PEARLS calculation
    liquidity_pct = 0.0
    if report_in.total_deposits > 0:
        liquidity_pct = round((report_in.liquid_assets / report_in.total_deposits) * 100, 2)
        
    npl_pct = 0.0
    if report_in.total_loans > 0:
        npl_pct = round((report_in.non_performing_loans / report_in.total_loans) * 100, 2)
        
    # Risk Level evaluation according to Cooperative Act & PEARLS criteria
    risk = "न्यून जोखिम (Low Risk)"
    if npl_pct > 10.0 or liquidity_pct < 10.0:
        risk = "उच्च जोखिम (High Risk / Alert)"
    elif npl_pct > 5.0 or liquidity_pct < 15.0:
        risk = "मध्यम जोखिम (Moderate Risk)"
        
    report = CooperativeFinancialReport(
        id=str(uuid.uuid4()),
        cooperative_id=coop.id,
        fiscal_year=report_in.fiscal_year,
        period_type=report_in.period_type,
        period_name=report_in.period_name,
        report_date_bs=report_in.report_date_bs,
        share_capital=report_in.share_capital,
        reserve_funds=report_in.reserve_funds,
        total_deposits=report_in.total_deposits,
        total_loans=report_in.total_loans,
        performing_loans=report_in.performing_loans,
        non_performing_loans=report_in.non_performing_loans,
        liquid_assets=report_in.liquid_assets,
        total_assets=report_in.total_assets,
        net_profit_loss=report_in.net_profit_loss,
        liquidity_ratio=liquidity_pct,
        npl_ratio=npl_pct,
        submitted_by=report_in.submitted_by
    )
    
    # Update current cooperative snapshot
    coop.share_capital = report_in.share_capital
    coop.total_deposit = report_in.total_deposits
    coop.total_loan_outstanding = report_in.total_loans
    coop.reserve_fund = report_in.reserve_funds
    coop.liquidity_ratio = liquidity_pct
    coop.npl_ratio = npl_pct
    coop.risk_level = risk
    
    db.add(report)
    db.commit()
    db.refresh(report)
    
    return {
        "status": "success",
        "message": "Financial report submitted and PEARLS ratios successfully computed",
        "pearls_metrics": {
            "liquidity_ratio": f"{liquidity_pct}%",
            "npl_ratio": f"{npl_pct}%",
            "risk_assessment": risk
        },
        "report_id": report.id
    }


@router.get("/{id}/financial-reports")
def get_cooperative_financial_reports(id: str, db: Session = Depends(get_db)):
    return db.query(CooperativeFinancialReport).filter(CooperativeFinancialReport.cooperative_id == id).order_by(CooperativeFinancialReport.created_at.desc()).all()


@router.post("/{id}/inspections", dependencies=[Depends(require_staff_access)])
def submit_cooperative_inspection(
    id: str,
    insp_in: CooperativeInspectionCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
        
    insp = CooperativeInspection(
        id=str(uuid.uuid4()),
        cooperative_id=coop.id,
        inspection_date_bs=insp_in.inspection_date_bs,
        inspector_name=insp_in.inspector_name,
        inspector_designation=insp_in.inspector_designation,
        inspection_type=insp_in.inspection_type,
        compliance_score=insp_in.compliance_score,
        findings_summary=insp_in.findings_summary,
        directives_issued=insp_in.directives_issued,
        status=insp_in.status
    )
    db.add(insp)
    db.commit()
    db.refresh(insp)
    return insp


@router.get("/{id}/inspections")
def get_cooperative_inspections(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        return []
    return db.query(CooperativeInspection).filter(CooperativeInspection.cooperative_id == id).order_by(CooperativeInspection.created_at.desc()).all()


# ── MEMBER & HOUSEHOLD CROSS-CHECKING ─────────────────────────────────

@router.get("/{id}/members", response_model=List[CooperativeMemberOut])
def get_cooperative_members(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        return []
    return db.query(CooperativeMember).filter(CooperativeMember.cooperative_id == id).all()


@router.post("/{id}/members", response_model=CooperativeMemberOut, dependencies=[Depends(require_staff_access)])
def add_cooperative_member(
    id: str,
    member_in: CooperativeMemberCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
        
    # Check if this citizen already has active loans in other cooperatives within same tenant
    tenant_coop_ids = [c.id for c in ctx.filter_query(db.query(Cooperative.id), Cooperative).all()]
    is_dual = False
    if member_in.citizenship_no and member_in.loan_balance > 0:
        other_loans = db.query(CooperativeMember).filter(
            CooperativeMember.citizenship_no == member_in.citizenship_no,
            CooperativeMember.cooperative_id.in_(tenant_coop_ids),
            CooperativeMember.cooperative_id != id,
            CooperativeMember.loan_balance > 0
        ).count()
        if other_loans > 0:
            is_dual = True

    member = CooperativeMember(
        id=str(uuid.uuid4()),
        cooperative_id=coop.id,
        member_name=member_in.member_name,
        citizenship_no=member_in.citizenship_no,
        phone=member_in.phone,
        gender=member_in.gender,
        ward_number=member_in.ward_number or coop.ward_number,
        tole_address=member_in.tole_address,
        household_matrix_no=member_in.household_matrix_no,
        shares_count=member_in.shares_count,
        savings_balance=member_in.savings_balance,
        loan_balance=member_in.loan_balance,
        loan_status=member_in.loan_status,
        is_dual_borrower=is_dual
    )
    db.add(member)
    
    # Increment total members on cooperative
    coop.total_members = (coop.total_members or 0) + 1
    if member_in.gender == 'महिला':
        coop.total_members_female = (coop.total_members_female or 0) + 1
    else:
        coop.total_members_male = (coop.total_members_male or 0) + 1
        
    db.commit()
    db.refresh(member)
    return member


@router.get("/cross-check/dual-borrowers", response_model=DualBorrowerCrossCheckResponse)
def get_dual_borrowers_cross_check(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """
    Scans cooperative members across the municipality to identify dual/multi-cooperative
    borrowers to prevent over-indebtedness and evaluate financial inclusion gap.
    """
    tenant_coops = ctx.filter_query(db.query(Cooperative), Cooperative).all()
    coop_map = {c.id: c.name for c in tenant_coops}
    tenant_coop_ids = list(coop_map.keys())
    members_with_loans = (
        db.query(CooperativeMember)
        .filter(CooperativeMember.cooperative_id.in_(tenant_coop_ids), CooperativeMember.loan_balance > 0)
        .all()
        if tenant_coop_ids
        else []
    )
    
    # Group by citizenship_no or phone
    grouped = {}
    for m in members_with_loans:
        key = m.citizenship_no or m.phone or m.member_name
        if key not in grouped:
            grouped[key] = {
                "name": m.member_name,
                "citizenship": m.citizenship_no,
                "phone": m.phone,
                "ward": m.ward_number,
                "coops": [],
                "total_loan": 0.0
            }
        grouped[key]["coops"].append(coop_map.get(m.cooperative_id, "अज्ञात सहकारी"))
        grouped[key]["total_loan"] += float(m.loan_balance or 0)

    flagged = []
    total_exposure = 0.0
    for key, val in grouped.items():
        if len(val["coops"]) >= 2:
            total_exposure += val["total_loan"]
            flagged.append({
                "member_name": val["name"],
                "citizenship_no": val["citizenship"],
                "phone": val["phone"],
                "ward_number": val["ward"],
                "total_loans_taken": round(val["total_loan"], 2),
                "cooperatives_involved": list(set(val["coops"])),
                "cooperative_count": len(set(val["coops"])),
                "risk_level": "उच्च जोखिम (Multi-loan Alert)" if val["total_loan"] > 500000 else "मध्यम जोखिम"
            })

    from core.tenant import get_tenant_ward_numbers
    from models.demographics import Household

    np_digits = str.maketrans("0123456789", "०१२३४५६७८९")
    ward_nums = get_tenant_ward_numbers(db, ctx)
    hh_by_ward: Dict[int, int] = {w: 0 for w in ward_nums}
    for h_ward, h_cnt in (
        ctx.filter_query(db.query(Household.ward_number, func.count(Household.id)), Household)
        .group_by(Household.ward_number)
        .all()
    ):
        if h_ward is not None:
            hh_by_ward[int(h_ward)] = int(h_cnt or 0)

    members_by_ward: Dict[int, int] = {w: 0 for w in ward_nums}
    for m in members:
        wn = int(getattr(m, "ward_number", None) or 0)
        if wn in members_by_ward:
            members_by_ward[wn] += 1

    inclusion_by_ward: Dict[str, Any] = {}
    for w in ward_nums:
        tot_hh = hh_by_ward.get(w, 0)
        m_cnt = members_by_ward.get(w, 0)
        pct = round((m_cnt / tot_hh) * 100, 1) if tot_hh > 0 else 0.0
        inclusion_by_ward[f"वडा नं {str(w).translate(np_digits)}"] = {
            "total_households": tot_hh,
            "coop_members": m_cnt,
            "coverage_pct": f"{str(pct).translate(np_digits)}%",
        }

    return {
        "total_flagged_individuals": len(flagged),
        "total_dual_loan_exposure": total_exposure,
        "flagged_members": flagged,
        "financial_inclusion_by_ward": inclusion_by_ward,
    }


# ── REGULATORY DIRECTIVES & NOTICES (ताकेता पत्र र SMS) ────────────────

@router.get("/notices/all", response_model=List[CooperativeNoticeOut])
def get_all_regulatory_notices(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    tenant_coop_ids = [c.id for c in ctx.filter_query(db.query(Cooperative.id), Cooperative).all()]
    if not tenant_coop_ids:
        return []
    return db.query(CooperativeRegulatoryNotice).filter(CooperativeRegulatoryNotice.cooperative_id.in_(tenant_coop_ids)).order_by(CooperativeRegulatoryNotice.created_at.desc()).all()


@router.get("/{id}/notices", response_model=List[CooperativeNoticeOut])
def get_cooperative_notices(
    id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        return []
    return db.query(CooperativeRegulatoryNotice).filter(CooperativeRegulatoryNotice.cooperative_id == id).order_by(CooperativeRegulatoryNotice.created_at.desc()).all()


@router.post("/{id}/notices", response_model=CooperativeNoticeOut, dependencies=[Depends(require_staff_access)])
def issue_regulatory_notice(
    id: str,
    notice_in: CooperativeNoticeCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    coop = ctx.filter_query(db.query(Cooperative), Cooperative).filter(Cooperative.id == id).first()
    if not coop:
        raise HTTPException(status_code=404, detail="Cooperative not found")
        
    seq = db.query(CooperativeRegulatoryNotice).count() + 1
    prefix = "RM" if ctx.tenant_subdomain == "ramechhap" else "PPK"
    notice_no = f"{prefix}-COOP-DIR-2081-{seq:03d}"
    
    notice = CooperativeRegulatoryNotice(
        id=str(uuid.uuid4()),
        cooperative_id=coop.id,
        notice_no=notice_no,
        notice_type=notice_in.notice_type,
        issue_date_bs=notice_in.issue_date_bs,
        deadline_date_bs=notice_in.deadline_date_bs,
        title=notice_in.title,
        content=notice_in.content,
        directives=notice_in.directives,
        recipient_phone=notice_in.recipient_phone or coop.chairperson_phone or coop.phone,
        sms_sent=notice_in.sms_sent,
        status="जारी गरिएको"
    )
    db.add(notice)
    db.commit()
    db.refresh(notice)
    return notice

