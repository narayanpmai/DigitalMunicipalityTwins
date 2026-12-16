from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import StaticPool
from core.config import get_settings

settings = get_settings()


def create_configured_engine(database_url: str):
    """Build a SQLAlchemy engine compatible with both PostgreSQL and SQLite test URLs."""
    if database_url.startswith("sqlite"):
        kwargs = {
            "pool_pre_ping": True,
            "connect_args": {"check_same_thread": False},
        }
        if ":memory:" in database_url:
            kwargs["poolclass"] = StaticPool
        return create_engine(database_url, **kwargs)
    return create_engine(
        database_url,
        pool_pre_ping=True,
        pool_size=15,
        max_overflow=20,
        pool_recycle=1800,
    )


engine = create_configured_engine(settings.get_database_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
