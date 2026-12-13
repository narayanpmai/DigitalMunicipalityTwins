"""Veterinary Hospital Management Router.

Provides multi-tenant, RBAC-protected REST endpoints for:
- Public sanitized KPI summary (zero owner/patient PII)
- Animal & Owner Registration (`vet_hospital_animals`)
- Daily OPD & Sequential Token/Queue Management (`vet_hospital_opd_visits`)
- Longitudinal Veterinary Electronic Health Records (`vet_hospital_ehr_records`)
- Vet Pharmacy Pricing Catalog & Atomic Stock-Deducting Billing (`vet_hospital_pharmacy_pricing`, `vet_hospital_bills`)
"""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.agriculture import (
    AgricultureVetDistribution,
    AgricultureVetMedicine,
    VetAiRecord,
    VetDiagnosisRecord,
    VetVaccinationRecord,
)
from models.vet_hospital import (
    VetBillingInvoice,
    VetClinicalRecord,
    VetOpdVisit,
    VetOwnerAnimal,
    VetPharmacyCatalog,
)
from schemas.vet_hospital import (
    VetAnimalCreate,
    VetAnimalUpdate,
    VetBillCreate,
    VetBillStatusUpdate,
    VetEhrCreate,
    VetEhrUpdate,
    VetOpdVisitCreate,
    VetOpdVisitUpdate,
    VetPharmacyCatalogUpsert,
)

router = APIRouter(prefix="/api/v1/vet-hospital", tags=["Veterinary Hospital"])


def _safe_date(val: Optional[str]) -> Optional[date]:
    if not val:
        return None
    try:
        return datetime.strptime(val.strip()[:10], "%Y-%m-%d").date()
    except ValueError:
        return None


def _get_or_404(db: Session, ctx: TenantContext, model, record_id: str, detail: str):
    q = ctx.filter_query(db.query(model), model).filter(model.id == record_id)
    if hasattr(model, "deleted_at"):
        q = q.filter(model.deleted_at.is_(None))
    row = q.first()
    if not row:
        raise HTTPException(status_code=404, detail=detail)
    return row


def _resolve_med_uuid(medicine_id: str) -> uuid.UUID:
    try:
        return uuid.UUID(str(medicine_id))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid medicine UUID format")


# ══════════════════════════════════════════════════════════════════════════════
# PUBLIC SANITIZED KPI SUMMARY (no owner names/phones/PII)
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/public-summary")
def get_vet_public_summary(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    today = date.today()
    animals_q = ctx.filter_query(db.query(VetOwnerAnimal), VetOwnerAnimal).filter(
        VetOwnerAnimal.deleted_at.is_(None)
    )
    opd_q = ctx.filter_query(db.query(VetOpdVisit), VetOpdVisit).filter(
        VetOpdVisit.deleted_at.is_(None)
    )
    ehr_q = ctx.filter_query(db.query(VetClinicalRecord), VetClinicalRecord).filter(
        VetClinicalRecord.deleted_at.is_(None)
    )
    bills_q = ctx.filter_query(db.query(VetBillingInvoice), VetBillingInvoice).filter(
        VetBillingInvoice.deleted_at.is_(None)
    )
    medicines = ctx.filter_query(db.query(AgricultureVetMedicine), AgricultureVetMedicine).all()
    vaccinations_count = ctx.filter_query(db.query(VetVaccinationRecord), VetVaccinationRecord).count()
    ai_count = ctx.filter_query(db.query(VetAiRecord), VetAiRecord).count()

    exp_threshold = today + timedelta(days=45)
    low_stock_count = sum(1 for m in medicines if (m.stock_quantity or 0) < 10)
    expiring_count = sum(1 for m in medicines if m.expiry_date and m.expiry_date <= exp_threshold)

    species_rows = (
        ctx.filter_query(
            db.query(VetOwnerAnimal.species, func.count(VetOwnerAnimal.id)),
            VetOwnerAnimal,
        )
        .filter(VetOwnerAnimal.deleted_at.is_(None))
        .group_by(VetOwnerAnimal.species)
        .all()
    )

    return {
        "registeredAnimals": animals_q.count(),
        "opdTodayCount": opd_q.filter(VetOpdVisit.visit_date == today).count(),
        "opdWaitingCount": opd_q.filter(VetOpdVisit.visit_date == today, VetOpdVisit.status == "waiting").count(),
        "ehrTotalRecords": ehr_q.count(),
        "totalBillsCount": bills_q.count(),
        "vaccinationsCount": vaccinations_count,
        "aiRecordsCount": ai_count,
        "medicinesCount": len(medicines),
        "totalStockUnits": sum(int(m.stock_quantity or 0) for m in medicines),
        "lowStockMedicines": low_stock_count,
        "expiringSoonMedicines": expiring_count,
        "speciesBreakdown": [{"species": s, "count": int(c)} for s, c in species_rows],
    }


# ══════════════════════════════════════════════════════════════════════════════
# 1. ANIMAL & OWNER REGISTRATION
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/animals", dependencies=[Depends(require_staff_access)])
def list_vet_animals(
    ward: Optional[int] = Query(None),
    species: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(300, le=1000),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    q = ctx.filter_query(db.query(VetOwnerAnimal), VetOwnerAnimal).filter(
        VetOwnerAnimal.deleted_at.is_(None)
    )
    if ward:
        q = q.filter(VetOwnerAnimal.owner_ward == ward)
    if species and species != "all":
        q = q.filter(VetOwnerAnimal.species == species)
    if search:
        pat = f"%{search.strip()}%"
        q = q.filter(
            VetOwnerAnimal.registration_no.ilike(pat)
            | VetOwnerAnimal.tag_number.ilike(pat)
            | VetOwnerAnimal.animal_name.ilike(pat)
            | VetOwnerAnimal.owner_name.ilike(pat)
            | VetOwnerAnimal.owner_phone.ilike(pat)
        )
    rows = q.order_by(desc(VetOwnerAnimal.created_at)).limit(limit).all()
    return [r.to_dict() for r in rows]


@router.post("/animals", status_code=201, dependencies=[Depends(require_staff_access)])
def register_vet_animal(
    payload: VetAnimalCreate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    reg_no = (payload.registrationNo or "").strip() or f"VET-REG-{datetime.utcnow().strftime('%y%m')}-{uuid.uuid4().hex[:4].upper()}"
    animal = VetOwnerAnimal(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        registration_no=reg_no,
        tag_number=(payload.tagNumber or "").strip(),
        animal_name=(payload.animalName or "").strip(),
        species=payload.species.strip(),
        breed=(payload.breed or "").strip(),
        age_display=(payload.ageDisplay or "").strip(),
        age_months=max(0, payload.ageMonths or 0),
        gender=payload.gender or "पोथी (Female)",
        color_markings=(payload.colorMarkings or "").strip(),
        weight_kg=max(0.0, payload.weightKg or 0.0),
        owner_name=payload.ownerName.strip(),
        owner_phone=(payload.ownerPhone or "").strip(),
        owner_citizenship_no=(payload.ownerCitizenshipNo or "").strip(),
        owner_ward=max(1, int(payload.ownerWard or 1)),
        owner_tole=(payload.ownerTole or "").strip(),
        owner_address=(payload.ownerAddress or "").strip(),
        notes=(payload.notes or "").strip(),
        is_active=True,
    )
    db.add(animal)
    db.commit()
    db.refresh(animal)
    return animal.to_dict()


@router.put("/animals/{animal_id}", dependencies=[Depends(require_staff_access)])
def update_vet_animal(
    animal_id: str,
    payload: VetAnimalUpdate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    animal = _get_or_404(db, ctx, VetOwnerAnimal, animal_id, "Registered animal not found")
    field_map = {
        "tagNumber": "tag_number",
        "animalName": "animal_name",
        "species": "species",
        "breed": "breed",
        "ageDisplay": "age_display",
        "ageMonths": "age_months",
        "gender": "gender",
        "colorMarkings": "color_markings",
        "weightKg": "weight_kg",
        "ownerName": "owner_name",
        "ownerPhone": "owner_phone",
        "ownerCitizenshipNo": "owner_citizenship_no",
        "ownerWard": "owner_ward",
        "ownerTole": "owner_tole",
        "ownerAddress": "owner_address",
        "notes": "notes",
        "isActive": "is_active",
    }
    updates = payload.model_dump(exclude_unset=True)
    for k, v in updates.items():
        if k in field_map:
            setattr(animal, field_map[k], v)
    animal.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(animal)
    return animal.to_dict()


@router.delete("/animals/{animal_id}", dependencies=[Depends(require_staff_access)])
def delete_vet_animal(
    animal_id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    animal = _get_or_404(db, ctx, VetOwnerAnimal, animal_id, "Registered animal not found")
    animal.deleted_at = datetime.utcnow()
    db.commit()
    return {"deleted": True, "id": animal_id}


@router.get("/animals/{animal_id}/ehr-history", dependencies=[Depends(require_staff_access)])
def get_animal_ehr_history(
    animal_id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    animal = _get_or_404(db, ctx, VetOwnerAnimal, animal_id, "Registered animal not found")

    opd_visits = (
        ctx.filter_query(db.query(VetOpdVisit), VetOpdVisit)
        .filter(VetOpdVisit.deleted_at.is_(None), VetOpdVisit.animal_id == animal_id)
        .order_by(desc(VetOpdVisit.visit_date), desc(VetOpdVisit.created_at))
        .all()
    )
    ehr_records = (
        ctx.filter_query(db.query(VetClinicalRecord), VetClinicalRecord)
        .filter(VetClinicalRecord.deleted_at.is_(None), VetClinicalRecord.animal_id == animal_id)
        .order_by(desc(VetClinicalRecord.created_at))
        .all()
    )
    bills = (
        ctx.filter_query(db.query(VetBillingInvoice), VetBillingInvoice)
        .filter(VetBillingInvoice.deleted_at.is_(None), VetBillingInvoice.animal_id == animal_id)
        .order_by(desc(VetBillingInvoice.created_at))
        .all()
    )

    vaccinations = []
    if animal.tag_number:
        vaccinations = (
            ctx.filter_query(db.query(VetVaccinationRecord), VetVaccinationRecord)
            .filter(VetVaccinationRecord.ear_tag_number == animal.tag_number)
            .order_by(desc(VetVaccinationRecord.created_at))
            .all()
        )
    elif animal.owner_name:
        vaccinations = (
            ctx.filter_query(db.query(VetVaccinationRecord), VetVaccinationRecord)
            .filter(
                VetVaccinationRecord.farmer_name == animal.owner_name,
                VetVaccinationRecord.animal_type == animal.species,
            )
            .order_by(desc(VetVaccinationRecord.created_at))
            .all()
        )

    total_billed = sum(float(b.total_amount or 0) for b in bills if b.payment_status != "waived")
    return {
        "animal": animal.to_dict(),
        "opdVisits": [v.to_dict() for v in opd_visits],
        "ehrRecords": [r.to_dict() for r in ehr_records],
        "vaccinations": [v.to_dict() for v in vaccinations],
        "bills": [b.to_dict() for b in bills],
        "summary": {
            "totalOpdVisits": len(opd_visits),
            "totalClinicalRecords": len(ehr_records),
            "totalVaccinations": len(vaccinations),
            "totalBills": len(bills),
            "totalAmountPaidNpr": round(total_billed, 2),
        },
    }


# ══════════════════════════════════════════════════════════════════════════════
# 2. OPD REGISTRATION & QUEUE TOKEN MANAGEMENT
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/opd-visits", dependencies=[Depends(require_staff_access)])
def list_vet_opd_visits(
    visit_date: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    ward: Optional[int] = Query(None),
    animal_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(300, le=1000),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    q = ctx.filter_query(db.query(VetOpdVisit), VetOpdVisit).filter(
        VetOpdVisit.deleted_at.is_(None)
    )
    target_date = _safe_date(visit_date)
    if target_date:
        q = q.filter(VetOpdVisit.visit_date == target_date)
    if status and status != "all":
        q = q.filter(VetOpdVisit.status == status)
    if ward:
        q = q.filter(VetOpdVisit.owner_ward == ward)
    if animal_id:
        q = q.filter(VetOpdVisit.animal_id == animal_id)
    if search:
        pat = f"%{search.strip()}%"
        q = q.filter(
            VetOpdVisit.opd_no.ilike(pat)
            | VetOpdVisit.owner_name.ilike(pat)
            | VetOpdVisit.owner_phone.ilike(pat)
            | VetOpdVisit.chief_complaint.ilike(pat)
            | VetOpdVisit.animal_name_or_tag.ilike(pat)
        )
    rows = q.order_by(desc(VetOpdVisit.visit_date), VetOpdVisit.token_number.asc()).limit(limit).all()
    return [r.to_dict() for r in rows]


@router.post("/opd-visits", status_code=201, dependencies=[Depends(require_staff_access)])
def create_vet_opd_visit(
    payload: VetOpdVisitCreate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    animal: Optional[VetOwnerAnimal] = None
    if payload.animalId:
        animal = _get_or_404(db, ctx, VetOwnerAnimal, payload.animalId, "Referenced animal not found")

    owner_name = (payload.ownerName or (animal.owner_name if animal else "") or "").strip()
    animal_species = (payload.animalSpecies or (animal.species if animal else "") or "").strip()
    if not owner_name or not animal_species:
        raise HTTPException(status_code=400, detail="Owner name and animal species are required")

    visit_dt = _safe_date(payload.visitDate) or date.today()
    max_token = (
        ctx.filter_query(db.query(func.max(VetOpdVisit.token_number)), VetOpdVisit)
        .filter(VetOpdVisit.visit_date == visit_dt, VetOpdVisit.deleted_at.is_(None))
        .scalar()
    )
    next_token = int(max_token or 0) + 1
    opd_no = f"VET-OPD-{visit_dt.strftime('%y%m%d')}-{next_token:03d}"

    animal_label = payload.animalNameOrTag or (
        f"{animal.animal_name or animal.registration_no}" + (f" ({animal.tag_number})" if animal.tag_number else "")
        if animal
        else ""
    )

    visit = VetOpdVisit(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        opd_no=opd_no,
        token_number=next_token,
        visit_date=visit_dt,
        visit_date_bs=(payload.visitDateBs or "").strip(),
        animal_id=animal.id if animal else None,
        owner_name=owner_name,
        owner_phone=(payload.ownerPhone or (animal.owner_phone if animal else "") or "").strip(),
        owner_ward=int(payload.ownerWard or (animal.owner_ward if animal else 1) or 1),
        animal_species=animal_species,
        animal_breed=(payload.animalBreed or (animal.breed if animal else "") or "").strip(),
        animal_name_or_tag=animal_label.strip(),
        chief_complaint=payload.chiefComplaint.strip(),
        temperature_c=(payload.temperatureC or "").strip(),
        pulse_bpm=(payload.pulseBpm or "").strip(),
        respiration_rpm=(payload.respirationRpm or "").strip(),
        weight_kg=float(payload.weightKg or (animal.weight_kg if animal else 0) or 0),
        assigned_vet=(payload.assignedVet or "").strip(),
        consultation_fee=max(0.0, float(payload.consultationFee or 0)),
        priority=payload.priority or "normal",
        status="waiting",
    )
    db.add(visit)
    db.commit()
    db.refresh(visit)
    return visit.to_dict()


@router.patch("/opd-visits/{visit_id}", dependencies=[Depends(require_staff_access)])
def update_vet_opd_visit(
    visit_id: str,
    payload: VetOpdVisitUpdate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    visit = _get_or_404(db, ctx, VetOpdVisit, visit_id, "OPD visit not found")
    field_map = {
        "status": "status",
        "priority": "priority",
        "assignedVet": "assigned_vet",
        "chiefComplaint": "chief_complaint",
        "temperatureC": "temperature_c",
        "pulseBpm": "pulse_bpm",
        "respirationRpm": "respiration_rpm",
        "weightKg": "weight_kg",
        "consultationFee": "consultation_fee",
    }
    updates = payload.model_dump(exclude_unset=True)
    if "status" in updates and updates["status"] not in ("waiting", "in_consultation", "completed", "cancelled"):
        raise HTTPException(status_code=400, detail="Invalid OPD visit status")
    for k, v in updates.items():
        if k in field_map:
            setattr(visit, field_map[k], v)
    visit.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(visit)
    return visit.to_dict()


@router.delete("/opd-visits/{visit_id}", dependencies=[Depends(require_staff_access)])
def delete_vet_opd_visit(
    visit_id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    visit = _get_or_404(db, ctx, VetOpdVisit, visit_id, "OPD visit not found")
    visit.deleted_at = datetime.utcnow()
    db.commit()
    return {"deleted": True, "id": visit_id}


# ══════════════════════════════════════════════════════════════════════════════
# 3. VETERINARY ELECTRONIC HEALTH RECORD (EHR)
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/ehr-records", dependencies=[Depends(require_staff_access)])
def list_vet_ehr_records(
    animal_id: Optional[str] = Query(None),
    outcome: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(300, le=1000),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    q = ctx.filter_query(db.query(VetClinicalRecord), VetClinicalRecord).filter(
        VetClinicalRecord.deleted_at.is_(None)
    )
    if animal_id:
        q = q.filter(VetClinicalRecord.animal_id == animal_id)
    if outcome and outcome != "all":
        q = q.filter(VetClinicalRecord.outcome == outcome)
    if search:
        pat = f"%{search.strip()}%"
        q = q.filter(
            VetClinicalRecord.record_no.ilike(pat)
            | VetClinicalRecord.diagnosis.ilike(pat)
            | VetClinicalRecord.treatment_given.ilike(pat)
            | VetClinicalRecord.chief_complaints.ilike(pat)
        )
    rows = q.order_by(desc(VetClinicalRecord.created_at)).limit(limit).all()

    animal_ids = {r.animal_id for r in rows if r.animal_id}
    animal_map = {}
    if animal_ids:
        animals = (
            ctx.filter_query(db.query(VetOwnerAnimal), VetOwnerAnimal)
            .filter(VetOwnerAnimal.id.in_(animal_ids))
            .all()
        )
        animal_map = {a.id: a.to_dict() for a in animals}

    result = []
    for r in rows:
        item = r.to_dict()
        item["animal"] = animal_map.get(r.animal_id)
        result.append(item)
    return result


@router.post("/ehr-records", status_code=201, dependencies=[Depends(require_staff_access)])
def create_vet_ehr_record(
    payload: VetEhrCreate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    animal = _get_or_404(db, ctx, VetOwnerAnimal, payload.animalId, "Registered animal not found")
    if payload.opdVisitId:
        visit = _get_or_404(db, ctx, VetOpdVisit, payload.opdVisitId, "Linked OPD visit not found")
        if payload.markOpdCompleted:
            visit.status = "completed"
            visit.updated_at = datetime.utcnow()

    rec = VetClinicalRecord(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        record_no=f"VET-EHR-{datetime.utcnow().strftime('%y%m')}-{uuid.uuid4().hex[:4].upper()}",
        animal_id=animal.id,
        opd_visit_id=payload.opdVisitId,
        visit_date_bs=(payload.visitDateBs or "").strip(),
        chief_complaints=(payload.chiefComplaints or "").strip(),
        clinical_findings=(payload.clinicalFindings or "").strip(),
        past_illness_history=(payload.pastIllnessHistory or "").strip(),
        diagnosis=payload.diagnosis.strip(),
        differential_diagnosis=(payload.differentialDiagnosis or "").strip(),
        treatment_given=payload.treatmentGiven.strip(),
        lab_tests_ordered=(payload.labTestsOrdered or "").strip(),
        lab_results=(payload.labResults or "").strip(),
        prescriptions_json=[p.model_dump() for p in payload.prescriptions],
        vaccination_note=(payload.vaccinationNote or "").strip(),
        follow_up_date_bs=(payload.followUpDateBs or "").strip(),
        attending_vet=(payload.attendingVet or "").strip(),
        outcome=payload.outcome or "under_treatment",
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    out = rec.to_dict()
    out["animal"] = animal.to_dict()
    return out


@router.put("/ehr-records/{record_id}", dependencies=[Depends(require_staff_access)])
def update_vet_ehr_record(
    record_id: str,
    payload: VetEhrUpdate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    rec = _get_or_404(db, ctx, VetClinicalRecord, record_id, "EHR record not found")
    updates = payload.model_dump(exclude_unset=True)
    field_map = {
        "chiefComplaints": "chief_complaints",
        "clinicalFindings": "clinical_findings",
        "pastIllnessHistory": "past_illness_history",
        "diagnosis": "diagnosis",
        "differentialDiagnosis": "differential_diagnosis",
        "treatmentGiven": "treatment_given",
        "labTestsOrdered": "lab_tests_ordered",
        "labResults": "lab_results",
        "vaccinationNote": "vaccination_note",
        "followUpDateBs": "follow_up_date_bs",
        "attendingVet": "attending_vet",
        "outcome": "outcome",
    }
    for k, v in updates.items():
        if k == "prescriptions":
            rec.prescriptions_json = v
        elif k in field_map:
            setattr(rec, field_map[k], v)
    rec.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(rec)
    return rec.to_dict()


@router.delete("/ehr-records/{record_id}", dependencies=[Depends(require_staff_access)])
def delete_vet_ehr_record(
    record_id: str,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    rec = _get_or_404(db, ctx, VetClinicalRecord, record_id, "EHR record not found")
    rec.deleted_at = datetime.utcnow()
    db.commit()
    return {"deleted": True, "id": record_id}


# ══════════════════════════════════════════════════════════════════════════════
# 4. PHARMACY CATALOG PRICING & ATOMIC BILLING
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/pharmacy/catalog", dependencies=[Depends(require_staff_access)])
def get_vet_pharmacy_catalog(
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    meds = (
        ctx.filter_query(db.query(AgricultureVetMedicine), AgricultureVetMedicine)
        .order_by(AgricultureVetMedicine.medicine_name.asc())
        .all()
    )
    pricing_rows = ctx.filter_query(db.query(VetPharmacyCatalog), VetPharmacyCatalog).all()
    pricing_map = {str(p.medicine_id): p.to_dict() for p in pricing_rows}

    catalog = []
    for m in meds:
        mid = str(m.id)
        p = pricing_map.get(mid, {})
        catalog.append(
            {
                **m.to_dict(),
                "unitPriceNpr": p.get("unitPriceNpr", 0.0),
                "taxPercent": p.get("taxPercent", 0.0),
                "reorderLevel": p.get("reorderLevel", 10),
                "manufacturer": p.get("manufacturer", ""),
                "category": p.get("category", "essential"),
                "isFreeMunicipal": p.get("isFreeMunicipal", False),
            }
        )
    return catalog


@router.put("/pharmacy/catalog/{medicine_id}", dependencies=[Depends(require_staff_access)])
def upsert_vet_pharmacy_pricing(
    medicine_id: str,
    payload: VetPharmacyCatalogUpsert,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    med_uuid = _resolve_med_uuid(medicine_id)
    med = (
        ctx.filter_query(db.query(AgricultureVetMedicine), AgricultureVetMedicine)
        .filter(AgricultureVetMedicine.id == med_uuid)
        .first()
    )
    if not med:
        raise HTTPException(status_code=404, detail="Veterinary medicine not found")

    pricing = (
        ctx.filter_query(db.query(VetPharmacyCatalog), VetPharmacyCatalog)
        .filter(VetPharmacyCatalog.medicine_id == str(med_uuid))
        .first()
    )
    if not pricing:
        pricing = VetPharmacyCatalog(
            id=str(uuid.uuid4()),
            tenant_id=ctx.write_tenant_id,
            medicine_id=str(med_uuid),
        )
        db.add(pricing)

    pricing.unit_price_npr = payload.unitPriceNpr
    pricing.tax_percent = payload.taxPercent
    pricing.reorder_level = payload.reorderLevel
    pricing.manufacturer = (payload.manufacturer or "").strip()
    pricing.category = (payload.category or "essential").strip()
    pricing.is_free_municipal = payload.isFreeMunicipal
    pricing.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(pricing)
    return {**med.to_dict(), **pricing.to_dict()}


@router.get("/bills", dependencies=[Depends(require_staff_access)])
def list_vet_bills(
    animal_id: Optional[str] = Query(None),
    payment_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(300, le=1000),
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    q = ctx.filter_query(db.query(VetBillingInvoice), VetBillingInvoice).filter(
        VetBillingInvoice.deleted_at.is_(None)
    )
    if animal_id:
        q = q.filter(VetBillingInvoice.animal_id == animal_id)
    if payment_status and payment_status != "all":
        q = q.filter(VetBillingInvoice.payment_status == payment_status)
    if search:
        pat = f"%{search.strip()}%"
        q = q.filter(
            VetBillingInvoice.bill_no.ilike(pat)
            | VetBillingInvoice.owner_name.ilike(pat)
            | VetBillingInvoice.owner_phone.ilike(pat)
        )
    rows = q.order_by(desc(VetBillingInvoice.created_at)).limit(limit).all()
    return [r.to_dict() for r in rows]


@router.post("/bills", status_code=201, dependencies=[Depends(require_staff_access)])
def create_vet_bill(
    payload: VetBillCreate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    animal: Optional[VetOwnerAnimal] = None
    if payload.animalId:
        animal = _get_or_404(db, ctx, VetOwnerAnimal, payload.animalId, "Registered animal not found")

    owner_name = (payload.ownerName or (animal.owner_name if animal else "") or "").strip()
    if not owner_name:
        raise HTTPException(status_code=400, detail="Owner name is required for billing")

    owner_phone = (payload.ownerPhone or (animal.owner_phone if animal else "") or "").strip()
    owner_ward = int(payload.ownerWard or (animal.owner_ward if animal else 1) or 1)

    processed_items = []
    medicine_subtotal = 0.0
    extra_service_subtotal = 0.0

    for item in payload.items:
        qty = max(1, int(item.quantity))
        unit_price = max(0.0, float(item.unitPrice))
        line_total = round(qty * unit_price, 2)
        batch_no = (item.batchNumber or "").strip()

        if item.medicineId:
            med_uuid = _resolve_med_uuid(item.medicineId)
            med = (
                ctx.filter_query(db.query(AgricultureVetMedicine), AgricultureVetMedicine)
                .filter(AgricultureVetMedicine.id == med_uuid)
                .first()
            )
            if not med:
                raise HTTPException(status_code=404, detail=f"Medicine {item.medicineId} not found")
            current_stock = int(med.stock_quantity or 0)
            if current_stock < qty:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for {med.medicine_name}: available {current_stock}, requested {qty}",
                )
            med.stock_quantity = current_stock - qty
            med.updated_at = datetime.utcnow()
            batch_no = batch_no or (med.batch_number or "")

            # Also record an audit log entry in vet distributions
            db.add(
                AgricultureVetDistribution(
                    id=uuid.uuid4(),
                    tenant_id=ctx.write_tenant_id,
                    medicine_id=med.id,
                    farmer_id=owner_name,
                    animal_type=animal.species if animal else "अन्य",
                    quantity_given=qty,
                    distributed_date=date.today(),
                    remarks=f"Vet Pharmacy Billing ({owner_name})",
                    created_at=datetime.utcnow(),
                )
            )
            medicine_subtotal += line_total
        elif item.itemType == "medicine":
            medicine_subtotal += line_total
        else:
            extra_service_subtotal += line_total

        processed_items.append(
            {
                "itemType": item.itemType,
                "medicineId": item.medicineId or "",
                "description": item.description.strip(),
                "quantity": qty,
                "unitPrice": unit_price,
                "lineTotal": line_total,
                "batchNumber": batch_no,
            }
        )

    consultation_fee = max(0.0, float(payload.consultationFee or 0))
    lab_fee = max(0.0, float(payload.labFee or 0))
    procedure_fee = max(0.0, float(payload.procedureFee or 0)) + extra_service_subtotal
    discount_amount = max(0.0, float(payload.discountAmount or 0))
    gross_total = consultation_fee + lab_fee + procedure_fee + medicine_subtotal
    total_amount = round(max(0.0, gross_total - discount_amount), 2)

    bill = VetBillingInvoice(
        id=str(uuid.uuid4()),
        tenant_id=ctx.write_tenant_id,
        bill_no=f"VET-BILL-{datetime.utcnow().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}",
        animal_id=animal.id if animal else None,
        opd_visit_id=payload.opdVisitId,
        owner_name=owner_name,
        owner_phone=owner_phone,
        owner_ward=owner_ward,
        bill_date_bs=(payload.billDateBs or "").strip(),
        consultation_fee=round(consultation_fee, 2),
        lab_fee=round(lab_fee, 2),
        procedure_fee=round(procedure_fee, 2),
        medicine_subtotal=round(medicine_subtotal, 2),
        discount_amount=round(discount_amount, 2),
        total_amount=total_amount,
        payment_method=payload.paymentMethod or "cash",
        payment_status=payload.paymentStatus or "paid",
        items_json=processed_items,
        cashier_name=(payload.cashierName or "").strip(),
        remarks=(payload.remarks or "").strip(),
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill.to_dict()


@router.patch("/bills/{bill_id}/status", dependencies=[Depends(require_staff_access)])
def update_vet_bill_status(
    bill_id: str,
    payload: VetBillStatusUpdate,
    ctx: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    bill = _get_or_404(db, ctx, VetBillingInvoice, bill_id, "Billing invoice not found")
    if payload.paymentStatus not in ("paid", "pending", "waived"):
        raise HTTPException(status_code=400, detail="Invalid payment status")
    bill.payment_status = payload.paymentStatus
    if payload.paymentMethod:
        bill.payment_method = payload.paymentMethod
    if payload.remarks is not None:
        bill.remarks = payload.remarks
    bill.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(bill)
    return bill.to_dict()
