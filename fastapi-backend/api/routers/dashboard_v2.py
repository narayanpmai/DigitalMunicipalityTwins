from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from core.database import get_db
from core.tenant import TenantContext, get_tenant_context
import models.dashboard_analytics as models
import schemas.dashboard_analytics as schemas
import logging
import json
from core.permissions import require_admin_access

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/dashboard-v2",
    tags=["Analytics and Executive Dashboard"]
)

@router.post("/cache/", response_model=schemas.DashboardAnalyticsCacheResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin_access)])
def create_cache(cache_data: schemas.DashboardAnalyticsCacheCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    payload = cache_data.model_dump()
    payload["tenant_id"] = ctx.write_tenant_id
    db_cache = models.DashboardAnalyticsCache(**payload)
    db.add(db_cache)
    try:
        db.commit()
        db.refresh(db_cache)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_cache

@router.get("/cache/", response_model=List[schemas.DashboardAnalyticsCacheResponse])
def read_cache(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    return ctx.filter_query(db.query(models.DashboardAnalyticsCache), models.DashboardAnalyticsCache).offset(skip).limit(limit).all()

# --- Open Data ---
@router.post("/open-data/", response_model=schemas.OpenDataPublicationResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin_access)])
def create_open_data(data: schemas.OpenDataPublicationCreate, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    payload = data.model_dump()
    payload["tenant_id"] = ctx.write_tenant_id
    db_data = models.OpenDataPublication(**payload)
    db.add(db_data)
    try:
        db.commit()
        db.refresh(db_data)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    return db_data

@router.get("/open-data/", response_model=List[schemas.OpenDataPublicationResponse])
def read_open_data(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    return ctx.filter_query(db.query(models.OpenDataPublication), models.OpenDataPublication).offset(skip).limit(limit).all()

# --- Executive KPIs ---
@router.get("/kpis/")
def get_kpis(db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    from sqlalchemy import text

    def _cnt(tbl: str, extra: str = "") -> int:
        try:
            parts = []
            p: Dict[str, Any] = {}
            if not ctx.is_all:
                if ctx.is_panchpokhari:
                    parts.append("(tenant_id = ANY(:t_ids) OR tenant_id IS NULL)")
                else:
                    parts.append("tenant_id = ANY(:t_ids)")
                p["t_ids"] = list(ctx.allowed_tenant_ids)
            if extra:
                parts.append(f"({extra})")
            where_sql = ("WHERE " + " AND ".join(parts)) if parts else ""
            row = db.execute(text(f"SELECT COUNT(*) FROM {tbl} {where_sql}"), p).fetchone()
            return int(row[0]) if row else 0
        except Exception:
            db.rollback()
            return 0

    def _sum(tbl: str, col_expr: str, extra: str = "") -> float:
        try:
            parts = []
            p: Dict[str, Any] = {}
            if not ctx.is_all:
                if ctx.is_panchpokhari:
                    parts.append("(tenant_id = ANY(:t_ids) OR tenant_id IS NULL)")
                else:
                    parts.append("tenant_id = ANY(:t_ids)")
                p["t_ids"] = list(ctx.allowed_tenant_ids)
            if extra:
                parts.append(f"({extra})")
            where_sql = ("WHERE " + " AND ".join(parts)) if parts else ""
            row = db.execute(text(f"SELECT COALESCE(SUM({col_expr}), 0) FROM {tbl} {where_sql}"), p).fetchone()
            return float(row[0]) if row and row[0] is not None else 0.0
        except Exception:
            db.rollback()
            return 0.0

    default_kpis = [
        {"id": "1", "metric_key": "total_citizens", "metric_value": _cnt("citizens", '"deletedAt" IS NULL'), "trend_percentage": 0.0, "last_updated": ""},
        {"id": "2", "metric_key": "total_households", "metric_value": int(_sum("wards", "households")), "trend_percentage": 0.0, "last_updated": ""},
        {"id": "3", "metric_key": "active_projects", "metric_value": _cnt("projects", '"deletedAt" IS NULL'), "trend_percentage": 0.0, "last_updated": ""},
        {"id": "4", "metric_key": "budget_utilization", "metric_value": _sum("budgets", '"spentAmount"', '"deletedAt" IS NULL'), "trend_percentage": 0.0, "last_updated": ""},
        {"id": "5", "metric_key": "sifaris_issued", "metric_value": _cnt("citizen_service_applications"), "trend_percentage": 0.0, "last_updated": ""},
        {"id": "6", "metric_key": "ebps_applications", "metric_value": _cnt("building_permits", '"deletedAt" IS NULL'), "trend_percentage": 0.0, "last_updated": ""},
    ]
    try:
        cached = ctx.filter_query(db.query(models.DashboardAnalyticsCache), models.DashboardAnalyticsCache).all()
        if cached:
            for c in cached:
                for item in default_kpis:
                    if item["metric_key"] == c.metric_key:
                        item["metric_value"] = c.metric_value
                        if getattr(c, "trend_percentage", None) is not None:
                            item["trend_percentage"] = c.trend_percentage
                        if getattr(c, "updated_at", None):
                            item["last_updated"] = c.updated_at.strftime("%Y-%m-%d")
    except Exception as exc:
        logger.warning("Failed to load cached dashboard_v2 KPIs: %s", exc)
    return default_kpis

@router.post("/kpis/", dependencies=[Depends(require_admin_access)])
def save_kpi(data: Dict[str, Any], db: Session = Depends(get_db), ctx: TenantContext = Depends(get_tenant_context)):
    key = data.get("metric_key")
    val = data.get("metric_value")
    if key and val is not None:
        try:
            cached = ctx.filter_query(db.query(models.DashboardAnalyticsCache), models.DashboardAnalyticsCache).filter(models.DashboardAnalyticsCache.metric_key == key).first()
            if cached:
                cached.metric_value = val
            else:
                db.add(models.DashboardAnalyticsCache(tenant_id=ctx.write_tenant_id, metric_key=key, metric_value=val))
            db.commit()
        except Exception:
            db.rollback()
    return {"status": "success", "data": data}
