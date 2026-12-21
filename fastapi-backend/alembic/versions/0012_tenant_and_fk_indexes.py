"""Idempotent Alembic migration adding missing indexes on tenant_id and foreign key columns."""
from alembic import context, op
from sqlalchemy import text
import hashlib

revision = "0012_tenant_and_fk_indexes"
down_revision = "0011_eoffice_branch_tracking"
branch_labels = None
depends_on = None


def _safe_index_name(prefix: str, table_name: str, column_name: str) -> str:
    raw = f"{prefix}_{table_name}_{column_name}"
    if len(raw) <= 60:
        return raw.lower()
    digest = hashlib.sha1(raw.encode("utf-8")).hexdigest()[:8]
    return f"{raw[:51].lower()}_{digest}"


def _quote_ident(ident: str) -> str:
    return '"' + ident.replace('"', '""') + '"'


def apply_missing_indexes(conn) -> int:
    created = 0

    tenant_rows = conn.execute(text("""
        SELECT c.table_name, c.column_name
        FROM information_schema.columns c
        JOIN information_schema.tables t
          ON t.table_schema = c.table_schema AND t.table_name = c.table_name
        WHERE c.table_schema = 'public'
          AND t.table_type = 'BASE TABLE'
          AND c.column_name = 'tenant_id'
          AND NOT EXISTS (
              SELECT 1
              FROM pg_class tbl
              JOIN pg_namespace ns ON ns.oid = tbl.relnamespace AND ns.nspname = 'public'
              JOIN pg_index ix ON ix.indrelid = tbl.oid
              JOIN pg_attribute a ON a.attrelid = tbl.oid AND a.attnum = ix.indkey[0]
              WHERE tbl.relname = c.table_name AND a.attname = c.column_name
          )
        ORDER BY c.table_name
    """)).fetchall()

    fk_rows = conn.execute(text("""
        SELECT tc.table_name, kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
          AND NOT EXISTS (
              SELECT 1
              FROM pg_class tbl
              JOIN pg_namespace ns ON ns.oid = tbl.relnamespace AND ns.nspname = 'public'
              JOIN pg_index ix ON ix.indrelid = tbl.oid
              JOIN pg_attribute a ON a.attrelid = tbl.oid AND a.attnum = ix.indkey[0]
              WHERE tbl.relname = tc.table_name AND a.attname = kcu.column_name
          )
        ORDER BY tc.table_name, kcu.column_name
    """)).fetchall()

    for prefix, rows in (("ix_t", tenant_rows), ("ix_fk", fk_rows)):
        for table_name, column_name in rows:
            idx_name = _safe_index_name(prefix, table_name, column_name)
            conn.execute(text(
                f"CREATE INDEX IF NOT EXISTS {_quote_ident(idx_name)} "
                f"ON public.{_quote_ident(table_name)} ({_quote_ident(column_name)})"
            ))
            created += 1

    return created


def upgrade() -> None:
    if context.is_offline_mode():
        return
    apply_missing_indexes(op.get_bind())


def downgrade() -> None:
    # Indexes are non-destructive performance optimizations; leave intact on downgrade.
    pass
