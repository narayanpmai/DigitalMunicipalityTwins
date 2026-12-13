"""Unified PostgreSQL model for multi-tenant sectoral registries (Roads, WASH, Environment, Social Audit, CFLG/Sports, Market Inspection, Legal Repository, Meetings)."""
from datetime import datetime
import uuid
from sqlalchemy import Column, DateTime, Index, Integer, JSON, String, Text
from sqlalchemy.dialects.postgresql import JSONB

from core.database import Base


class SectoralModuleRecord(Base):
    __tablename__ = "municipal_sectoral_records"
    __table_args__ = (
        Index("ix_sectoral_tenant_mod_type", "tenant_id", "module_key", "record_type"),
    )

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True)
    module_key = Column(String(60), nullable=False, index=True)
    record_type = Column(String(60), nullable=False, index=True)
    ward_number = Column(Integer, nullable=True)
    fiscal_year = Column(String(40), nullable=True)
    title = Column(Text, nullable=True)
    status = Column(String(60), nullable=True)
    payload = Column(JSONB().with_variant(JSON(), "sqlite"), nullable=False, default=dict)
    created_by = Column(String(140), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, name="createdAt")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name="updatedAt")
    deleted_at = Column(DateTime, nullable=True, name="deletedAt")

    def to_item_dict(self) -> dict:
        data = dict(self.payload) if isinstance(self.payload, dict) else {}
        data["id"] = self.id
        data["moduleKey"] = self.module_key
        data["recordType"] = self.record_type
        if self.fiscal_year and "fiscalYear" not in data:
            data["fiscalYear"] = self.fiscal_year
        if self.created_at:
            data["createdAt"] = self.created_at.isoformat()
        if self.updated_at:
            data["updatedAt"] = self.updated_at.isoformat()
        return data
