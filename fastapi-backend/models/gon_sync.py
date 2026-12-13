from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

from core.database import Base

JsonType = JSONB().with_variant(JSON, "sqlite")


class GonConnectorConfig(Base):
    __tablename__ = "gon_connector_configs"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    system_code = Column(String(40), index=True, nullable=False)
    system_name_np = Column(String(160), nullable=False)
    system_name_en = Column(String(160), nullable=False)
    sync_mode = Column(String(30), default="dual")  # dual | excel_only | api_only
    api_base_url = Column(String(255), nullable=True)
    org_unit_or_palika_code = Column(String(120), nullable=True)
    auth_type = Column(String(30), default="none")  # none | api_key | bearer | basic
    auth_username = Column(String(120), nullable=True)
    secret_token_encrypted = Column(Text, nullable=True)
    field_mappings = Column(JsonType, default=dict)
    is_enabled = Column(Boolean, default=True)
    last_synced_at = Column(DateTime, nullable=True)
    last_sync_status = Column(String(40), nullable=True)
    last_sync_message = Column(Text, nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_safe_dict(self):
        token = self.secret_token_encrypted or ""
        masked = f"••••{token[-4:]}" if len(token) >= 4 else ("••••" if token else "")
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "systemCode": self.system_code,
            "systemNameNp": self.system_name_np,
            "systemNameEn": self.system_name_en,
            "syncMode": self.sync_mode or "dual",
            "apiBaseUrl": self.api_base_url or "",
            "orgUnitOrPalikaCode": self.org_unit_or_palika_code or "",
            "authType": self.auth_type or "none",
            "authUsername": self.auth_username or "",
            "hasApiToken": bool(token),
            "apiTokenMasked": masked,
            "fieldMappings": self.field_mappings or {},
            "isEnabled": bool(self.is_enabled),
            "lastSyncedAt": self.last_synced_at.isoformat() if self.last_synced_at else None,
            "lastSyncStatus": self.last_sync_status,
            "lastSyncMessage": self.last_sync_message,
            "updatedAt": self.updated_at.isoformat() if self.updated_at else None,
        }


class GonSyncLog(Base):
    __tablename__ = "gon_sync_logs"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    system_code = Column(String(40), index=True, nullable=False)
    direction = Column(String(30), default="import")  # import | export | api_push | api_pull
    channel = Column(String(20), default="excel")  # excel | api
    fiscal_year = Column(String(40), nullable=True)
    file_name = Column(String(255), nullable=True)
    total_rows = Column(Integer, default=0)
    inserted_count = Column(Integer, default=0)
    updated_count = Column(Integer, default=0)
    skipped_count = Column(Integer, default=0)
    error_count = Column(Integer, default=0)
    status = Column(String(30), default="success")  # preview | success | partial | failed
    summary_message = Column(Text, nullable=True)
    error_details = Column(JsonType, default=list)
    executed_by_user_id = Column(String(80), nullable=True)
    executed_by_name = Column(String(140), nullable=True)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "systemCode": self.system_code,
            "direction": self.direction,
            "channel": self.channel,
            "fiscalYear": self.fiscal_year,
            "fileName": self.file_name,
            "totalRows": self.total_rows,
            "insertedCount": self.inserted_count,
            "updatedCount": self.updated_count,
            "skippedCount": self.skipped_count,
            "errorCount": self.error_count,
            "status": self.status,
            "summaryMessage": self.summary_message,
            "errorDetails": self.error_details or [],
            "executedByUserId": self.executed_by_user_id,
            "executedByName": self.executed_by_name,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
