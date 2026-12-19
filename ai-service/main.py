import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.rag import router as rag_router
from app.api.gis import router as gis_router
from app.api.analytics import router as analytics_router
from app.api.tts import router as tts_router
from app.api.odk import router as odk_router
from app.api.chat import router as chat_router

is_prod = os.getenv("ENVIRONMENT", "").lower() == "production"
enable_docs = os.getenv("ENABLE_DOCS", "false").lower() in ("true", "1")

app = FastAPI(
    title="Municipal Digital Twins — AI, GIS & TTS Microservice",
    description="Python FastAPI service for RAG utilities, satellite GIS processing, Nepali gTTS, and predictive analytics.",
    version="1.0.0",
    docs_url="/docs" if (not is_prod or enable_docs) else None,
    redoc_url="/redoc" if (not is_prod or enable_docs) else None,
    openapi_url="/openapi.json" if (not is_prod or enable_docs) else None,
)

# Restrict CORS origins in production (never leave wildcard with credentials)
raw_origins = os.getenv("CORS_ORIGINS", "")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]
if not allowed_origins or "*" in allowed_origins:
    allowed_origins = [
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:5173",
        "http://localhost:3000",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Tenant-Id", "Accept", "Origin"],
)

# Register Routers under /api/v1
app.include_router(rag_router, prefix="/api/v1")
app.include_router(gis_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")
app.include_router(tts_router, prefix="/api/v1")
app.include_router(odk_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")

@app.get("/")
def read_root():
    return {
        "service": "P5 Digital Twin AI & GIS Microservice",
        "status": "online",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "fastapi-ai-microservice"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
