"""SQLAlchemy model for Municipality Public Notices, News, Press Releases & Activities CMS."""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

from core.database import Base

JsonType = JSONB().with_variant(JSON, "sqlite")


class PublicNoticeNews(Base):
    __tablename__ = "public_notices_news"

    id = Column(String, primary_key=True, index=True)
    tenant_id = Column(String, index=True, nullable=False)
    category = Column(String(40), index=True, default="notice")  # notice | news | press_release | activity | event
    reference_no = Column(String(80), nullable=True)
    title = Column(Text, nullable=False)
    summary = Column(Text, nullable=True)
    body_content = Column(Text, nullable=True)
    ward_no = Column(Integer, default=0)  # 0 = समग्र पालिका
    branch_name = Column(String(140), nullable=True)
    published_date_bs = Column(String(30), nullable=True)
    expiry_date_ad = Column(DateTime, nullable=True)
    attachment_url = Column(String(300), nullable=True)
    cover_image_url = Column(String(300), nullable=True)
    gallery_images_json = Column(JsonType, default=list)
    is_breaking_ticker = Column(Boolean, default=False)
    is_pinned = Column(Boolean, default=False)
    publish_status = Column(String(30), index=True, default="published")  # draft | published | archived
    view_count = Column(Integer, default=0)
    published_by = Column(String(140), nullable=True)
    published_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column("createdAt", DateTime, default=datetime.utcnow)
    updated_at = Column("updatedAt", DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def is_currently_visible(self) -> bool:
        if self.publish_status != "published":
            return False
        if self.expiry_date_ad and datetime.utcnow() > self.expiry_date_ad:
            return False
        return True

    def to_dict(self):
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "category": self.category,
            "referenceNo": self.reference_no or "",
            "title": self.title,
            "summary": self.summary or "",
            "bodyContent": self.body_content or "",
            "wardNo": int(self.ward_no or 0),
            "branchName": self.branch_name or "",
            "publishedDateBs": self.published_date_bs or "",
            "expiryDateAd": self.expiry_date_ad.isoformat() if self.expiry_date_ad else None,
            "attachmentUrl": self.attachment_url,
            "coverImageUrl": self.cover_image_url,
            "galleryImages": self.gallery_images_json or [],
            "isBreakingTicker": bool(self.is_breaking_ticker),
            "isPinned": bool(self.is_pinned),
            "publishStatus": self.publish_status,
            "viewCount": int(self.view_count or 0),
            "publishedBy": self.published_by or "",
            "publishedAt": self.published_at.isoformat() if self.published_at else None,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
