# Municipal Digital Twins (पालिका डिजिटल जुम्ल्याहा)

An integrated multi-tenant **Municipal Digital Twin**, **E-Governance**, and **GIS Platform** built for Nepal's local governments.

## Core Modules
1. **Master Data Management & Citizen 360:** Wards, households, citizen master registry, digital house plates, and socio-economic analytics.
2. **E-Office & Digital Correspondence:** Darta-Chalani, circular correspondence, verification QR codes, and workflows.
3. **Budget, Planning & Project Lifecycle:** Proposals, contracts, physical/financial progress, and geo-tagged ward projects.
4. **GIS Spatial Twin & 3D Terrain:** Interactive Leaflet/MapLibre 2D/3D points, editable GPS locations, ward boundaries, and disaster/landslide risk buffers.
5. **E-Services, EBPS & e-Recruit:** Online sifaris, building permits, judicial committee, vital registration, and temporary/contract recruitment portal.
6. **Public Transparency Portal & Open Data:** Live municipal profile, public leadership matrix, open datasets, and citizen reporting without hardcoded mock data.

## Technology Stack
- **Backend:** Python, FastAPI (`127.0.0.1:3002`), SQLAlchemy, Alembic (`fastapi-backend/alembic/`), PostgreSQL + PostGIS
- **Frontend:** React, TypeScript, Vite (`frontend/dist`), React Query, Leaflet / MapLibre
- **Reverse Proxy:** Windows IIS (`https://digitaltwin.smartptrm.com`)

## Quick Start & Operations

### 1. Backend Setup & Database Sync
```powershell
cd fastapi-backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe scripts\sync_defaults_to_db.py
.\venv\Scripts\alembic.exe current
```
Start or restart the production FastAPI backend (`127.0.0.1:3002`):
```powershell
powershell -ExecutionPolicy Bypass -File scripts\restart_backend.ps1
```
Health endpoints:
- `GET http://127.0.0.1:3002/health` and `GET https://digitaltwin.smartptrm.com/api/v1/health` (verifies API + PostgreSQL `SELECT 1`)
- Note: Swagger `/docs` is automatically disabled when `ENVIRONMENT=production` unless `ENABLE_DOCS=true`.

### 2. Frontend Build & Development
```powershell
cd frontend
npm install
npm run build
```
For local Vite dev server: `npm run dev` (default port `8080`).

### 3. Automated Tests & Health Check
```powershell
cd fastapi-backend
.\venv\Scripts\pytest.exe -v
```
```powershell
powershell -ExecutionPolicy Bypass -File scripts\healthcheck.ps1
```

### 4. Backups & Recovery
```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup_db.ps1
powershell -ExecutionPolicy Bypass -File scripts\restore_db.ps1 -BackupFile backups\<dump_file>.dump
```

## Documentation
- **[System Architecture, Security, RBAC, Alembic & Maintenance Guide](docs/SYSTEM_ARCHITECTURE_AND_SECURITY.md)** — Detailed reference for developers and system administrators.
- **[e-Recruit Candidate User Manual](USER_MANUAL_RECRUITMENT.md)** / **[Application Guide](frontend/public/HOW_TO_APPLY_GUIDE.md)**

## Directory Layout
- `fastapi-backend/` — FastAPI app, modular routers, SQLAlchemy models, Alembic migrations, and `pytest` suite
- `frontend/` — React + TypeScript SPA
- `docs/` — Engineering architecture, security, and operational documentation
- `scripts/` — Windows IIS, backend lifecycle, healthcheck, backup, and restore scripts

## License
Proprietary / Government Use Only.
