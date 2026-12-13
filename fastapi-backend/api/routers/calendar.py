from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
import models.calendar as models
import schemas.calendar as schemas
from datetime import datetime
from core.permissions import require_staff_access

router = APIRouter(
    prefix="/api/v1/calendar",
    tags=["Event Calendar"]
)

@router.get("/events", response_model=List[schemas.EventCalendarResponse])
def get_events(
    month: str | None = None,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    q = ctx.filter_query(db.query(models.EventCalendar), models.EventCalendar)
    if month:
        q = q.filter(models.EventCalendar.month == month)
    return q.order_by(models.EventCalendar.date.asc(), models.EventCalendar.created_at.desc()).all()


@router.post("/events", response_model=schemas.EventCalendarResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_staff_access)])
def create_event(event: schemas.EventCalendarCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    payload = event.model_dump()
    payload["tenant_id"] = ctx.write_tenant_id
    db_event = models.EventCalendar(**payload)
    db.add(db_event)
    try:
        db.commit()
        db.refresh(db_event)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_event


@router.put("/events/{event_id}", response_model=schemas.EventCalendarResponse, dependencies=[Depends(require_staff_access)])
def update_event(
    event_id: str,
    event: schemas.EventCalendarCreate,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    db_event = (
        ctx.filter_query(db.query(models.EventCalendar), models.EventCalendar)
        .filter(models.EventCalendar.id == event_id)
        .first()
    )
    if not db_event:
        raise HTTPException(status_code=404, detail="कार्यक्रम फेला परेन।")
    for k, v in event.model_dump().items():
        if hasattr(db_event, k):
            setattr(db_event, k, v)
    db.commit()
    db.refresh(db_event)
    return db_event


@router.delete("/events/{event_id}", dependencies=[Depends(require_staff_access)])
def delete_event(
    event_id: str,
    db: Session = Depends(get_db),
    ctx: TenantContext = Depends(get_tenant_context),
):
    db_event = (
        ctx.filter_query(db.query(models.EventCalendar), models.EventCalendar)
        .filter(models.EventCalendar.id == event_id)
        .first()
    )
    if not db_event:
        raise HTTPException(status_code=404, detail="कार्यक्रम फेला परेन।")
    db.delete(db_event)
    db.commit()
    return {"success": True, "id": event_id}
