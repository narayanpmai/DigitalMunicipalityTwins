import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

# Load environment configuration (.env)
env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
if os.path.exists(env_path):
    load_dotenv(env_path)
else:
    load_dotenv()

from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session
from core.database import get_db
from core.db_init import init_and_sync_db

is_prod = os.getenv("ENVIRONMENT", "").lower() == "production"
run_db_sync_on_start = os.getenv("RUN_DB_SYNC_ON_START", "false").lower() in ("true", "1")
# Avoid automatic schema mutation on startup in production unless explicitly opted in.
if not is_prod or run_db_sync_on_start:
    init_and_sync_db()


from api.routers import demographics, gis, health, agriculture, education, business, vital_registration, revenue, complaint, citizen_services, infrastructure, budget, project, employee_task, darta_chalani, employee, employee_evaluation, ward, tourism, organization, document, report, fiscal_year, waste_management, judicial, livestock, asset, disaster, contract, building_permit, audit, planning, social_security, social_inclusion, senior_citizen, women_children, disability, dalit, employment, recruitment, heritage, rti, branch, citizen, representative, badapatra, notification, open_data, visitor, library, camera, sensor, media, tenant, setting, municipality, auth, users, dashboard, analytics, it_branch, cooperative, citizen_360, calendar, weather, gon_sync, action_plan, open_training, public_notices, tts
from api.routers.engineer_payment import engineer_router, payment_router
from api.routers.odk_service_router import odk_router, service_router_api
from api.routers.extra_stubs import extra_router

enable_docs = os.getenv("ENABLE_DOCS", "false").lower() in ("true", "1")


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    from api.routers.backup import start_daily_backup_scheduler, stop_daily_backup_scheduler
    start_daily_backup_scheduler()
    try:
        yield
    finally:
        await stop_daily_backup_scheduler()


app = FastAPI(
    title="Municipal Digital Twins API",
    description="FastAPI Backend for Integrated Municipal Digital Twin & Survey Engine",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/v1/docs" if (not is_prod or enable_docs) else None,
    redoc_url="/api/v1/redoc" if (not is_prod or enable_docs) else None,
    openapi_url="/api/v1/openapi.json" if (not is_prod or enable_docs) else None,
)

# Multi-Tenant Subdomain Extractor Middleware
@app.middleware("http")
async def tenant_middleware(request: Request, call_next):
    # 1. Try to get tenant from explicit header (best for frontend/backend separated domains)
    tenant_header = request.headers.get("x-tenant-id")
    if tenant_header and tenant_header.strip():
        request.state.tenant = tenant_header.strip()
        return await call_next(request)

    # 2. Fallback to Host header
    raw_host = request.headers.get("host", "")
    host = raw_host.split(":")[0].strip()
    subdomain = "default"
    if host:
        import re
        is_ip = bool(re.match(r"^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$", host)) or host in ("localhost", "127.0.0.1")
        if not is_ip:
            parts = host.split(".")
            is_subdomain_host = len(parts) > 2 or (len(parts) == 2 and parts[1].lower() == "localhost")
            if is_subdomain_host and parts[0].lower() not in ["www", "api", "app", "digitaltwin", "portal", "admin", "dev", "stage", "smartptrm"]:
                subdomain = parts[0].lower()
        else:
            subdomain = "default"
            
    request.state.tenant = subdomain
    return await call_next(request)


_BLOCKED_UPLOAD_EXTS = (".svg", ".html", ".htm", ".js", ".mjs", ".xhtml", ".xml", ".exe", ".bat", ".ps1", ".php")
_PRIVATE_UPLOAD_PREFIXES = (
    "/uploads/private",
    "/uploads/documents",
    "/uploads/recruitment",
    "/uploads/applicants",
    "/uploads/sifaris",
    "/uploads/citizens",
    "/uploads/darta",
    "/uploads/eoffice",
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    from urllib.parse import unquote
    raw_path_lower = request.url.path.lower()
    decoded_path_lower = unquote(raw_path_lower).replace("\\", "/")
    if raw_path_lower.startswith("/uploads") or decoded_path_lower.startswith("/uploads"):
        if ".." in decoded_path_lower or any(decoded_path_lower.endswith(ext) for ext in _BLOCKED_UPLOAD_EXTS):
            return JSONResponse({"detail": "File type not permitted"}, status_code=403)
        if any(decoded_path_lower == p or decoded_path_lower.startswith(p + "/") for p in _PRIVATE_UPLOAD_PREFIXES):
            return JSONResponse(
                {"detail": "Direct public access to private documents is forbidden. Use authenticated download endpoint."},
                status_code=403,
            )
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "geolocation=(self), camera=(), microphone=()")
    if decoded_path_lower.startswith("/uploads"):
        response.headers["Content-Security-Policy"] = "default-src 'none'; sandbox"
    if request.url.path.startswith("/api/v1/auth"):
        response.headers["Cache-Control"] = "no-store"
    if is_prod and request.url.scheme == "https":
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response

# Robust CORS whitelist for production
raw_origins = os.getenv("CORS_ORIGINS", "")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
if not allowed_origins or "*" in allowed_origins:
    allowed_origins = (
        ["https://smartptrm.com", "https://www.smartptrm.com", "https://digitaltwin.smartptrm.com"]
        if is_prod
        else [
            "http://localhost:8080",
            "http://127.0.0.1:8080",
            "http://103.140.0.154:8080",
            "http://10.5.83.153:8080",
            "http://localhost:5173",
            "http://localhost:3000",
        ]
    )

cors_origin_regex = (
    r"https://([a-z0-9-]+\.)?smartptrm\.com"
    if is_prod
    else r"http(s)?://(localhost|127\.0\.0\.1|103\.140\.0\.154|10\.5\.83\.153|([a-z0-9-]+\.)?smartptrm\.com)(:[0-9]+)?"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Tenant-Id", "Accept", "Origin", "X-Requested-With", "Cache-Control"],
    allow_origin_regex=cors_origin_regex,
)

app.include_router(demographics.router)
app.include_router(gis.router)
app.include_router(health.router)
app.include_router(agriculture.router)
app.include_router(education.router)
app.include_router(business.router)
app.include_router(business.singular_router)
app.include_router(vital_registration.router)
app.include_router(revenue.router)
app.include_router(complaint.router)
app.include_router(citizen_services.router)
app.include_router(infrastructure.router)
app.include_router(budget.router)
app.include_router(project.router)
app.include_router(employee_task.router)
app.include_router(darta_chalani.router)
app.include_router(darta_chalani.legacy_darta_router)
app.include_router(darta_chalani.legacy_chalani_router)
app.include_router(employee.router)
app.include_router(employee_evaluation.router)
app.include_router(ward.router)
app.include_router(tourism.router)
app.include_router(organization.router)
app.include_router(document.router)
app.include_router(report.router)
app.include_router(fiscal_year.router)
app.include_router(waste_management.router)
app.include_router(judicial.router)
app.include_router(livestock.router)
app.include_router(asset.router)
app.include_router(disaster.router)
app.include_router(contract.router)
app.include_router(building_permit.router)
app.include_router(audit.router)
app.include_router(audit.logs_router)
app.include_router(planning.router)
app.include_router(social_security.router)
app.include_router(social_inclusion.router)
app.include_router(senior_citizen.router)
app.include_router(women_children.router)
app.include_router(disability.router)
app.include_router(dalit.router)
app.include_router(employment.router)
app.include_router(recruitment.router)
app.include_router(heritage.router)
app.include_router(rti.router)
app.include_router(branch.router)
app.include_router(citizen.router)
app.include_router(representative.router)
app.include_router(badapatra.router)
app.include_router(tts.router)
app.include_router(notification.router)
app.include_router(open_data.router)
app.include_router(visitor.router)
app.include_router(library.router)
app.include_router(camera.router)
app.include_router(sensor.router)
app.include_router(media.router)
app.include_router(tenant.router)
app.include_router(setting.router)
app.include_router(municipality.router)
app.include_router(calendar.router)
app.include_router(weather.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(dashboard.router)
app.include_router(analytics.router)
app.include_router(it_branch.router)
app.include_router(engineer_router)
app.include_router(payment_router)
app.include_router(odk_router)
app.include_router(service_router_api)
app.include_router(extra_router)
app.include_router(cooperative.router)
app.include_router(citizen_360.router)

from api.routers import master_data
app.include_router(master_data.router)
app.include_router(gon_sync.router)
app.include_router(action_plan.router)
app.include_router(open_training.router)
app.include_router(public_notices.router)

from api.routers import e_office
app.include_router(e_office.router)

from api.routers import project_lifecycle
app.include_router(project_lifecycle.router)

from api.routers import e_service
app.include_router(e_service.router)

from api.routers import ebps
app.include_router(ebps.router)

from api.routers import dashboard_v2
app.include_router(dashboard_v2.router)

from api.routers import digital_twin
app.include_router(digital_twin.router)

from api.routers import ai_assistant
app.include_router(ai_assistant.router)
app.include_router(ai_assistant.chat_alias_router)

from api.routers import land_classification
app.include_router(land_classification.router)

from api.routers import ossd
app.include_router(ossd.router)

from api.routers import backup
app.include_router(backup.router)
app.include_router(backup.settings_backup_router)

from api.routers import circular
app.include_router(circular.router)

from api.routers import lgoa
app.include_router(lgoa.router)

from api.routers import vet_hospital
app.include_router(vet_hospital.router)

from api.routers import sectoral_modules
app.include_router(sectoral_modules.router)

from api.routers import civic_feed
app.include_router(civic_feed.router)


uploads_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

@app.get("/")
def read_root():
    return {"message": "Welcome to Municipal Digital Twins API (FastAPI)"}


@app.get("/health")
@app.get("/api/v1/health")
def health_check(db: Session = Depends(get_db)):
    """Lightweight liveness & PostgreSQL connectivity probe for IIS/monitoring."""
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except Exception:
        return JSONResponse(status_code=503, content={"status": "degraded", "database": "unavailable"})
