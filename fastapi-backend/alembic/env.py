from logging.config import fileConfig
import importlib
import os
import pkgutil
import sys

from alembic import context
from sqlalchemy import engine_from_config, pool

# Ensure fastapi-backend root is on sys.path
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from core.config import get_settings
from core.database import Base
import models

# Register all SQLAlchemy ORM models onto Base.metadata
for _, _mod_name, _ in pkgutil.iter_modules(models.__path__):
    importlib.import_module(f"models.{_mod_name}")

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def _normalize_pg_url(url: str) -> str:
    url = url.strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


def _get_url() -> str:
    env_url = os.getenv("DATABASE_URL")
    if env_url:
        return _normalize_pg_url(env_url)
    cfg_url = config.get_main_option("sqlalchemy.url")
    if cfg_url:
        return _normalize_pg_url(cfg_url)
    return get_settings().get_database_url


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode (--sql generation without live DB DDL)."""
    url = _get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode using the application database URL."""
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = _get_url()
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
