"""Pharmacy / inventory endpoints: e-LMIS, suppliers, GRN, batches, POS, transfers."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from core.database import get_db
from core.permissions import require_staff_access
from core.tenant import TenantContext, get_tenant_context
from models.health import (
    HealthPosReturn,
    HealthPosSale,
    HealthPurchase,
    HealthStockTransfer,
    HealthSupplier,
    MedicineBatch,
    MedicineStockItem,
)

from .helpers import (
    actor_name,
    generate_id,
    now_dt,
    require_finance_roles,
    require_pharmacy_roles,
    tenant_name,
)

router = APIRouter(prefix="/api/v1/health", tags=["Pharmacy & Inventory"])


# ══════════════════════════════════════════════════════════════════════════════
# MEDICINE STOCK (e-LMIS)
# ══════════════════════════════════════════════════════════════════════════════
def _medicine_payload(m: MedicineStockItem) -> Dict[str, Any]:
    return {
        "id": m.id,
        "medicine_name": m.medicine_name,
        "medicineName": m.medicine_name,
        "generic_name": m.generic_name,
        "genericName": m.generic_name,
        "category": m.category,
        "health_facility_name": m.health_facility_name,
        "healthFacilityName": m.health_facility_name,
        "ward_number": m.ward_number,
        "wardNumber": m.ward_number,
        "batch_no": m.batch_no,
        "batchNo": m.batch_no,
        "unit": m.unit or "",
        "stock_quantity": m.stock_quantity or 0,
        "stockQuantity": m.stock_quantity or 0,
        "minimum_required_stock": m.minimum_required_stock or 0,
        "minimumRequiredStock": m.minimum_required_stock or 0,
        "expiry_date": m.expiry_date,
        "expiryDate": m.expiry_date,
        "status": m.status or "sufficient",
        "created_at": m.created_at.isoformat() if m.created_at else None,
        "updated_at": m.updated_at.isoformat() if m.updated_at else None,
    }


@router.get("/medicines", dependencies=[Depends(require_staff_access)])
def get_medicine_stock(
    ward: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem).filter(
        MedicineStockItem.deleted_at == None
    )
    if ward:
        q = q.filter(MedicineStockItem.ward_number == ward)
    if status and status != "all":
        q = q.filter(MedicineStockItem.status == status)
    if search:
        q = q.filter(MedicineStockItem.medicine_name.ilike(f"%{search}%"))
    items = q.order_by(MedicineStockItem.created_at.desc()).limit(500).all()
    return [_medicine_payload(m) for m in items]


@router.post("/medicines", status_code=201, dependencies=[Depends(require_pharmacy_roles())])
def create_medicine(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    med = MedicineStockItem(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        medicine_name=data.get("medicineName", ""),
        generic_name=data.get("genericName"),
        category=data.get("category", "essential"),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        ward_number=int(data.get("wardNumber", 0)),
        batch_no=data.get("batchNo"),
        unit=data.get("unit") or "",
        stock_quantity=int(data.get("stockQuantity", 0)),
        minimum_required_stock=int(data.get("minimumRequiredStock", 0)),
        expiry_date=data.get("expiryDate"),
        status=data.get("status", "sufficient"),
    )
    db.add(med)
    db.commit()
    db.refresh(med)
    return med


@router.put("/medicines/{med_id}", dependencies=[Depends(require_pharmacy_roles())])
def update_medicine(
    med_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    med = (
        ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem)
        .filter(MedicineStockItem.id == med_id)
        .first()
    )
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    field_map = {
        "medicineName": "medicine_name",
        "genericName": "generic_name",
        "healthFacilityName": "health_facility_name",
        "wardNumber": "ward_number",
        "batchNo": "batch_no",
        "stockQuantity": "stock_quantity",
        "minimumRequiredStock": "minimum_required_stock",
        "expiryDate": "expiry_date",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if hasattr(med, attr):
            setattr(med, attr, v)
    med.updated_at = now_dt()
    db.commit()
    db.refresh(med)
    return med


@router.delete("/medicines/{med_id}", dependencies=[Depends(require_pharmacy_roles())])
def delete_medicine(
    med_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    med = (
        ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem)
        .filter(MedicineStockItem.id == med_id)
        .first()
    )
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    med.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ══════════════════════════════════════════════════════════════════════════════
# SUPPLIERS
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/suppliers", dependencies=[Depends(require_staff_access)])
def get_suppliers(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthSupplier), HealthSupplier).filter(
        HealthSupplier.deleted_at == None
    )
    if search:
        q = q.filter(HealthSupplier.supplier_name.ilike(f"%{search}%"))
    return q.order_by(HealthSupplier.supplier_name).all()


@router.post("/suppliers", status_code=201, dependencies=[Depends(require_finance_roles())])
def create_supplier(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    supplier = HealthSupplier(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        supplier_name=data.get("supplierName", ""),
        contact_person=data.get("contactPerson"),
        phone=data.get("phone"),
        email=data.get("email"),
        address=data.get("address"),
        pan_vat_number=data.get("panNumber") or data.get("panVatNumber"),
        bank_name=data.get("bankName"),
        bank_account_no=data.get("bankAccountNo"),
        status=data.get("status", "active"),
    )
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier


@router.put("/suppliers/{sup_id}", dependencies=[Depends(require_finance_roles())])
def update_supplier(
    sup_id: str,
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    supplier = (
        ctx.filter_query(db.query(HealthSupplier), HealthSupplier)
        .filter(HealthSupplier.id == sup_id)
        .first()
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    field_map = {
        "supplierName": "supplier_name",
        "contactPerson": "contact_person",
        "panNumber": "pan_vat_number",
        "panVatNumber": "pan_vat_number",
        "bankName": "bank_name",
        "bankAccountNo": "bank_account_no",
        "isActive": "status",
    }
    for k, v in data.items():
        attr = field_map.get(k, k)
        if attr == "status" and isinstance(v, bool):
            v = "active" if v else "inactive"
        if hasattr(supplier, attr):
            setattr(supplier, attr, v)
    supplier.updated_at = now_dt()
    db.commit()
    db.refresh(supplier)
    return supplier


@router.delete("/suppliers/{sup_id}", dependencies=[Depends(require_finance_roles())])
def delete_supplier(
    sup_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    supplier = (
        ctx.filter_query(db.query(HealthSupplier), HealthSupplier)
        .filter(HealthSupplier.id == sup_id)
        .first()
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    supplier.deleted_at = now_dt()
    db.commit()
    return {"success": True}


# ══════════════════════════════════════════════════════════════════════════════
# PURCHASES / GRN
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/purchases", dependencies=[Depends(require_staff_access)])
def get_purchases(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    return (
        ctx.filter_query(db.query(HealthPurchase), HealthPurchase)
        .order_by(HealthPurchase.created_at.desc())
        .all()
    )


@router.get("/purchases/{purchase_id}", dependencies=[Depends(require_staff_access)])
def get_purchase_by_id(
    purchase_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    purchase = (
        ctx.filter_query(db.query(HealthPurchase), HealthPurchase)
        .filter(HealthPurchase.id == purchase_id)
        .first()
    )
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    return purchase


@router.post("/purchases", status_code=201, dependencies=[Depends(require_finance_roles())])
def create_purchase(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    purchase = HealthPurchase(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        grn_no=data.get("grnNo"),
        invoice_no=data.get("invoiceNumber") or data.get("invoiceNo"),
        supplier_id=data.get("supplierId"),
        supplier_name=data.get("supplierName", ""),
        purchase_date_bs=data.get("purchaseDateBs"),
        purchase_date_ad=data.get("purchaseDateAd") or now_dt().strftime("%Y-%m-%d"),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        ward_number=int(data.get("wardNumber", 0)),
        sub_total=float(data.get("subTotal", 0)),
        discount_amount=float(data.get("discountAmount", 0)),
        tax_amount=float(data.get("taxAmount", 0)),
        total_amount=float(data.get("totalAmount", 0)),
        payment_status=data.get("paymentStatus", data.get("status", "paid")),
        received_by=data.get("receivedBy") or actor_name(ctx),
        remarks=data.get("remarks"),
    )
    db.add(purchase)

    # GRN items create / top-up FEFO batches.
    for item in data.get("items", []) or []:
        name = item.get("medicineName")
        batch_no = item.get("batchNo")
        qty = int(item.get("quantity", 0) or 0)
        if not name or not batch_no or qty <= 0:
            continue
        batch = (
            ctx.filter_query(db.query(MedicineBatch), MedicineBatch)
            .filter(
                MedicineBatch.medicine_name.ilike(name),
                MedicineBatch.batch_no == batch_no,
            )
            .first()
        )
        if batch:
            batch.stock_quantity = (batch.stock_quantity or 0) + qty
        else:
            batch = MedicineBatch(
                tenant_id=ctx.write_tenant_id,
                id=generate_id(),
                medicine_name=name,
                generic_name=item.get("genericName"),
                batch_no=batch_no,
                stock_quantity=qty,
                unit=item.get("unit") or "",
                purchase_rate=float(item.get("purchaseRate", 0) or 0),
                sales_rate=float(item.get("salesRate", 0) or 0),
                health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
                ward_number=int(data.get("wardNumber", 0)),
                expiry_date=item.get("expiryDate") or "",
                status="active",
            )
            db.add(batch)

        stock_item = (
            ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem)
            .filter(MedicineStockItem.medicine_name.ilike(name))
            .first()
        )
        if stock_item:
            stock_item.stock_quantity = (stock_item.stock_quantity or 0) + qty
        else:
            db.add(
                MedicineStockItem(
                    tenant_id=ctx.write_tenant_id,
                    id=generate_id(),
                    medicine_name=name,
                    generic_name=item.get("genericName"),
                    category="essential",
                    health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
                    ward_number=int(data.get("wardNumber", 0)),
                    batch_no=batch_no,
                    unit=item.get("unit") or "",
                    stock_quantity=qty,
                    minimum_required_stock=0,
                    expiry_date=item.get("expiryDate") or "",
                    status="sufficient",
                )
            )

    db.commit()
    db.refresh(purchase)
    return purchase


# ══════════════════════════════════════════════════════════════════════════════
# MEDICINE BATCHES (FEFO)
# ══════════════════════════════════════════════════════════════════════════════
def _batch_payload(b: MedicineBatch) -> Dict[str, Any]:
    return {
        "id": b.id,
        "medicine_name": b.medicine_name,
        "medicineName": b.medicine_name,
        "generic_name": b.generic_name,
        "genericName": b.generic_name,
        "batch_no": b.batch_no,
        "batchNo": b.batch_no,
        "stock_quantity": b.stock_quantity or 0,
        "stockQuantity": b.stock_quantity or 0,
        "unit": b.unit or "",
        "purchase_rate": float(b.purchase_rate or 0),
        "purchaseRate": float(b.purchase_rate or 0),
        "sales_rate": float(b.sales_rate or 0),
        "salesRate": float(b.sales_rate or 0),
        "health_facility_name": b.health_facility_name,
        "healthFacilityName": b.health_facility_name,
        "ward_number": b.ward_number or 0,
        "wardNumber": b.ward_number or 0,
        "expiry_date": b.expiry_date,
        "expiryDate": b.expiry_date,
        "status": b.status or "active",
        "created_at": b.created_at.isoformat() if b.created_at else None,
    }


@router.get("/batches", dependencies=[Depends(require_staff_access)])
def get_medicine_batches(
    medicine_name: Optional[str] = Query(None, alias="medicineName"),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(MedicineBatch), MedicineBatch).filter(MedicineBatch.deleted_at == None)
    if medicine_name:
        q = q.filter(MedicineBatch.medicine_name.ilike(f"%{medicine_name}%"))
    if status:
        q = q.filter(MedicineBatch.status == status)
    return [_batch_payload(b) for b in q.order_by(MedicineBatch.expiry_date).all()]


def _deduct_fefo(
    db: Session,
    ctx: TenantContext,
    medicine_name: str,
    quantity: int,
    batch_no: Optional[str] = None,
) -> None:
    """Deduct stock from earliest-expiring batches first (FEFO)."""
    if quantity <= 0:
        return
    q = ctx.filter_query(db.query(MedicineBatch), MedicineBatch).filter(
        MedicineBatch.medicine_name.ilike(medicine_name),
        MedicineBatch.deleted_at == None,
    )
    if batch_no:
        q = q.filter(MedicineBatch.batch_no == batch_no)
    batches: List[MedicineBatch] = q.order_by(MedicineBatch.expiry_date).all()
    remaining = quantity
    for batch in batches:
        if remaining <= 0:
            break
        available = int(batch.stock_quantity or 0)
        if available <= 0:
            continue
        take = min(available, remaining)
        batch.stock_quantity = available - take
        remaining -= take
    if remaining > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient FEFO stock for {medicine_name}. Short by {remaining}.",
        )


# ══════════════════════════════════════════════════════════════════════════════
# PHARMACY POS BILLING
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/pos/sales", dependencies=[Depends(require_staff_access)])
def get_pos_sales(
    ward: Optional[int] = Query(None),
    is_insured: Optional[bool] = Query(None, alias="isInsured"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthPosSale), HealthPosSale)
    if ward:
        q = q.filter(HealthPosSale.ward_number == ward)
    if is_insured is not None:
        q = q.filter(HealthPosSale.is_insured == is_insured)
    return q.order_by(HealthPosSale.created_at.desc()).limit(200).all()


@router.get("/pos/sales/search-by-bill", dependencies=[Depends(require_staff_access)])
def search_pos_sale_by_bill(
    bill_no: Optional[str] = Query(None, description="Bill number"),
    q: Optional[str] = Query(None, description="Search query"),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    query_str = (bill_no or q or "").strip()
    if not query_str:
        raise HTTPException(status_code=400, detail="Bill number or search query required")
    sale = (
        ctx.filter_query(db.query(HealthPosSale), HealthPosSale)
        .filter(
            (HealthPosSale.bill_no.ilike(f"%{query_str}%")) | (HealthPosSale.id == query_str)
        )
        .first()
    )
    if not sale:
        raise HTTPException(status_code=404, detail="Bill not found")

    items = sale.items if isinstance(sale.items, list) else []
    return {
        "id": sale.id,
        "billNumber": sale.bill_no or sale.id,
        "billNo": sale.bill_no or sale.id,
        "patientNo": sale.patient_no,
        "patientName": sale.patient_name,
        "wardNumber": sale.ward_number,
        "isInsured": sale.is_insured,
        "insuranceNumber": sale.insurance_number,
        "subTotal": float(sale.sub_total or sale.total_amount or 0),
        "discountAmount": float(sale.discount_amount or 0),
        "totalAmount": float(sale.total_amount or 0),
        "netAmount": float(sale.total_amount or 0),
        "paymentMode": sale.payment_mode or "cash",
        "billerName": sale.biller_name,
        "healthFacilityName": sale.health_facility_name,
        "status": sale.status,
        "createdAt": sale.created_at.isoformat() if sale.created_at else None,
        "items": items,
    }


@router.get("/pos/sales/{sale_id}", dependencies=[Depends(require_staff_access)])
def get_pos_sale_by_id(
    sale_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    sale = (
        ctx.filter_query(db.query(HealthPosSale), HealthPosSale)
        .filter(HealthPosSale.id == sale_id)
        .first()
    )
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale


@router.post("/pos/sales", status_code=201, dependencies=[Depends(require_finance_roles())])
def create_pos_sale(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    items = data.get("items", []) or []
    bill_no = (
        data.get("billNumber")
        or data.get("billNo")
        or f"BILL-{datetime.utcnow().strftime('%y%m%d%H%M%S')}"
    )
    total = float(data.get("totalAmount") or data.get("netAmount") or 0)

    # FEFO stock deduction is transactional with the sale.
    for item in items:
        name = item.get("medicineName") or item.get("medicine_name")
        qty = int(item.get("quantity", 0) or 0)
        if not name or qty <= 0:
            continue
        batch_no = item.get("batchNo") or item.get("batch_no")
        _deduct_fefo(db, ctx, str(name), qty, batch_no)

        stock_item = (
            ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem)
            .filter(MedicineStockItem.medicine_name.ilike(str(name)))
            .first()
        )
        if stock_item:
            stock_item.stock_quantity = max(0, int(stock_item.stock_quantity or 0) - qty)

    sale = HealthPosSale(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        bill_no=bill_no,
        patient_no=data.get("patientNo"),
        patient_name=data.get("patientName", ""),
        ward_number=int(data.get("wardNumber", 0)),
        items=items,
        sub_total=float(data.get("subTotal") or total),
        discount_amount=float(data.get("discountAmount", 0)),
        tax_amount=float(data.get("taxAmount", 0)),
        total_amount=total,
        copay_amount=float(data.get("copayAmount", 0)),
        is_insured=bool(data.get("isInsured", False)),
        insurance_number=data.get("insuranceNumber"),
        payment_mode=data.get("paymentMode", "cash"),
        biller_name=data.get("cashierName") or data.get("billerName") or actor_name(ctx),
        health_facility_name=data.get("healthFacilityName") or tenant_name(ctx),
        status="completed",
    )
    db.add(sale)
    db.commit()
    db.refresh(sale)
    return sale


@router.get("/pos/returns", dependencies=[Depends(require_staff_access)])
def get_pos_returns(
    ward: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthPosReturn), HealthPosReturn)
    if ward:
        q = q.filter(HealthPosReturn.ward_number == ward)
    return q.order_by(HealthPosReturn.created_at.desc()).limit(100).all()


@router.post("/pos/returns", status_code=201, dependencies=[Depends(require_finance_roles())])
def create_pos_return(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    orig_bill = str(data.get("originalBillNo", "")).strip()
    if not orig_bill:
        raise HTTPException(status_code=400, detail="Original bill number is required")

    orig_sale = (
        ctx.filter_query(db.query(HealthPosSale), HealthPosSale)
        .filter((HealthPosSale.bill_no == orig_bill) | (HealthPosSale.id == orig_bill))
        .first()
    )
    if not orig_sale:
        raise HTTPException(status_code=404, detail="Original bill not found for this tenant")

    return_no = f"RET-{datetime.utcnow().strftime('%y%m%d%H%M%S')}"
    items = data.get("items", []) or []
    total_refund = float(data.get("totalRefundAmount", 0))

    ret = HealthPosReturn(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        return_no=return_no,
        original_bill_no=orig_bill,
        patient_no=data.get("patientNo") or orig_sale.patient_no,
        patient_name=data.get("patientName") or orig_sale.patient_name,
        items=items,
        total_refund_amount=total_refund,
        refund_mode=data.get("refundMode", "cash"),
        return_reason=data.get("returnReason", ""),
        returned_by=data.get("returnedBy") or actor_name(ctx),
        health_facility_name=data.get("healthFacilityName") or orig_sale.health_facility_name,
        ward_number=int(data.get("wardNumber", orig_sale.ward_number or 0)),
    )
    db.add(ret)

    # Restore returned quantities to the original batch (or aggregate stock).
    for item in items:
        med_name = item.get("medicineName") or item.get("medicine_name")
        batch_no = item.get("batchNo") or item.get("batch_no")
        qty = int(item.get("quantity", 0) or 0)
        if not med_name or qty <= 0:
            continue

        stock_item = (
            ctx.filter_query(db.query(MedicineStockItem), MedicineStockItem)
            .filter(MedicineStockItem.medicine_name.ilike(str(med_name)))
            .first()
        )
        if stock_item:
            stock_item.stock_quantity = (stock_item.stock_quantity or 0) + qty

        if batch_no:
            batch = (
                ctx.filter_query(db.query(MedicineBatch), MedicineBatch)
                .filter(
                    MedicineBatch.medicine_name.ilike(str(med_name)),
                    MedicineBatch.batch_no == batch_no,
                )
                .first()
            )
            if batch:
                batch.stock_quantity = (batch.stock_quantity or 0) + qty

    orig_sale.status = "returned" if data.get("isFullReturn") else "partially_returned"
    db.commit()
    db.refresh(ret)
    return ret


# ══════════════════════════════════════════════════════════════════════════════
# STOCK TRANSFERS & DISPOSALS
# ══════════════════════════════════════════════════════════════════════════════
@router.get("/stock/transfers", dependencies=[Depends(require_staff_access)])
def get_stock_transfers(
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    from_location: Optional[str] = Query(None),
    to_location: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(HealthStockTransfer), HealthStockTransfer)
    if type and type != "all":
        q = q.filter(HealthStockTransfer.transfer_type == type)
    if status and status != "all":
        q = q.filter(HealthStockTransfer.status == status)
    if from_location and from_location != "all":
        q = q.filter(HealthStockTransfer.from_location.ilike(f"%{from_location}%"))
    if to_location and to_location != "all":
        q = q.filter(HealthStockTransfer.to_location.ilike(f"%{to_location}%"))
    if search:
        s = f"%{search}%"
        q = q.filter(
            (HealthStockTransfer.transfer_no.ilike(s))
            | (HealthStockTransfer.medicine_name.ilike(s))
            | (HealthStockTransfer.batch_no.ilike(s))
            | (HealthStockTransfer.from_location.ilike(s))
            | (HealthStockTransfer.to_location.ilike(s))
        )
    return [t.to_dict() for t in q.order_by(HealthStockTransfer.created_at.desc()).limit(200).all()]


@router.get("/stock/transfers/stats", dependencies=[Depends(require_staff_access)])
def get_stock_transfers_stats(
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    base = ctx.filter_query(db.query(HealthStockTransfer), HealthStockTransfer)
    total = base.count()
    completed = base.filter(HealthStockTransfer.status == "completed").count()
    pending = base.filter(HealthStockTransfer.status.in_(["pending", "in_transit"])).count()

    total_qty = (
        ctx.filter_query(
            db.query(func.coalesce(func.sum(HealthStockTransfer.quantity), 0)),
            HealthStockTransfer,
        ).scalar()
        or 0
    )
    types_breakdown = (
        ctx.filter_query(
            db.query(HealthStockTransfer.transfer_type, func.count(HealthStockTransfer.id)),
            HealthStockTransfer,
        )
        .group_by(HealthStockTransfer.transfer_type)
        .all()
    )
    return {
        "totalTransfers": total,
        "completedTransfers": completed,
        "pendingTransfers": pending,
        "totalQuantity": int(total_qty),
        "byType": {t[0]: t[1] for t in types_breakdown if t[0]},
    }


@router.get("/stock/transfers/{transfer_id}", dependencies=[Depends(require_staff_access)])
def get_stock_transfer_by_id(
    transfer_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    transfer = (
        ctx.filter_query(db.query(HealthStockTransfer), HealthStockTransfer)
        .filter(HealthStockTransfer.id == transfer_id)
        .first()
    )
    if not transfer:
        raise HTTPException(status_code=404, detail="Stock transfer not found")
    return transfer.to_dict()


@router.post("/stock/transfers", status_code=201, dependencies=[Depends(require_pharmacy_roles())])
def create_stock_transfer(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    transfer_no = (
        data.get("transferNo")
        or data.get("transfer_no")
        or f"TRF-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    )
    transfer = HealthStockTransfer(
        tenant_id=ctx.write_tenant_id,
        id=generate_id(),
        transfer_no=transfer_no,
        transfer_type=data.get("transferType") or data.get("transfer_type", "internal_issue"),
        from_location=data.get("fromLocation") or data.get("from_location") or data.get("fromFacility") or "",
        to_location=data.get("toLocation") or data.get("to_location") or data.get("toFacility") or "",
        medicine_name=data.get("medicineName") or data.get("medicine_name") or "",
        batch_no=data.get("batchNo") or data.get("batch_no"),
        quantity=int(data.get("quantity") or 0),
        unit=data.get("unit") or "",
        transfer_date_bs=data.get("transferDateBs") or data.get("transfer_date_bs"),
        requested_by=data.get("requestedBy") or data.get("requested_by"),
        issued_by=data.get("issuedBy") or data.get("issued_by") or actor_name(ctx),
        status=data.get("status", "completed"),
        remarks=data.get("remarks") or data.get("reason"),
    )
    db.add(transfer)
    db.commit()
    db.refresh(transfer)
    return transfer.to_dict()
