# ==============================================================================
# Municipal Digital Twins -- Production & Local Stack Healthcheck
# Usage: powershell -ExecutionPolicy Bypass -File scripts/healthcheck.ps1
# ==============================================================================

$ErrorActionPreference = "Continue"
$baseDir = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $baseDir "fastapi-backend"
$pythonExe = Join-Path $backendDir "venv\Scripts\python.exe"
$alembicExe = Join-Path $backendDir "venv\Scripts\alembic.exe"

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host " Municipal Digital Twins -- Stack Health Check" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "Timestamp: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Write-Host ""

$AllHealthy = $true

$Services = @(
    @{ Name = "FastAPI Backend (/health)"; Url = "http://127.0.0.1:3002/health"; Required = $true },
    @{ Name = "FastAPI Proxy Endpoint (/api/v1/health)"; Url = "http://127.0.0.1:3002/api/v1/health"; Required = $true },
    @{ Name = "Dashboard Public API"; Url = "http://127.0.0.1:3002/api/v1/dashboard/stats"; Required = $true },
    @{ Name = "IIS HTTPS Public API (/api/v1/health)"; Url = "https://digitaltwin.smartptrm.com/api/v1/health"; Required = $false }
)

foreach ($svc in $Services) {
    try {
        $headers = @{ "X-Tenant-Id" = "panchpokhari" }
        $response = Invoke-WebRequest -Uri $svc.Url -Headers $headers -Method Get -TimeoutSec 6 -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host " [PASS] $($svc.Name) -> HTTP 200 OK" -ForegroundColor Green
        } else {
            Write-Host " [WARN] $($svc.Name) -> HTTP $($response.StatusCode)" -ForegroundColor Yellow
            if ($svc.Required) { $AllHealthy = $false }
        }
    } catch {
        if ($svc.Required) {
            Write-Host " [FAIL] $($svc.Name) -> Unreachable ($($_.Exception.Message))" -ForegroundColor Red
            $AllHealthy = $false
        } else {
            Write-Host " [WARN] $($svc.Name) -> Unavailable ($($_.Exception.Message))" -ForegroundColor Yellow
        }
    }
}

# Check PostgreSQL / PostGIS via application virtualenv + .env
if (Test-Path $pythonExe) {
    Push-Location $backendDir
    try {
        $pyCheck = @'
import os
from dotenv import load_dotenv
load_dotenv(os.path.join(os.getcwd(), ".env"))
from core.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    conn.execute(text("SELECT 1"))
    try:
        ver = conn.execute(text("SELECT PostGIS_Version()")).scalar()
        print("POSTGIS_OK:" + str(ver))
    except Exception:
        print("POSTGRES_OK_NO_POSTGIS")
'@
        $dbOut = ($pyCheck | & $pythonExe - 2>&1) | Out-String
        if ($dbOut -match "POSTGIS_OK:") {
            $pgLine = ($dbOut -split "`r?`n" | Where-Object { $_ -match "POSTGIS_OK:" } | Select-Object -First 1).Trim()
            Write-Host " [PASS] PostgreSQL + PostGIS -> $pgLine" -ForegroundColor Green
        } elseif ($dbOut -match "POSTGRES_OK") {
            Write-Host " [PASS] PostgreSQL Connected (PostGIS extension not active)" -ForegroundColor Green
        } else {
            Write-Host " [FAIL] PostgreSQL check failed: $dbOut" -ForegroundColor Red
            $AllHealthy = $false
        }
    } catch {
        Write-Host " [FAIL] PostgreSQL check errored: $($_.Exception.Message)" -ForegroundColor Red
        $AllHealthy = $false
    } finally {
        Pop-Location
    }
} else {
    Write-Host " [WARN] Backend venv python not found at $pythonExe" -ForegroundColor Yellow
}

# Check Alembic Schema Head
if (Test-Path $alembicExe) {
    Push-Location $backendDir
    try {
        $alembicOut = (& $alembicExe current 2>&1) | Out-String
        if ($alembicOut -match "\(head\)") {
            $revLine = ($alembicOut -split "`r?`n" | Where-Object { $_ -match "\(head\)" } | Select-Object -First 1).Trim()
            Write-Host " [PASS] Alembic Migration State -> $revLine" -ForegroundColor Green
        } else {
            Write-Host " [WARN] Alembic is not stamped at head: $alembicOut" -ForegroundColor Yellow
        }
    } finally {
        Pop-Location
    }
}

Write-Host "----------------------------------------------------------------------"
if ($AllHealthy) {
    Write-Host " ALL REQUIRED CHECKS PASSED: System operational." -ForegroundColor Green
    exit 0
} else {
    Write-Host " ATTENTION REQUIRED: One or more required checks failed." -ForegroundColor Red
    exit 1
}
