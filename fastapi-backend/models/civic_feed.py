from datetime import datetime
import uuid
from sqlalchemy import Column, DateTime, Integer, JSON, String, Text
from core.database import Base


class CivicPost(Base):
    """Persistent civic dialogue posts, budget suggestions, development feedback, and polls."""
    __tablename__ = "civic_posts"

    tenant_id = Column(String, index=True, nullable=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))

    author_name = Column(String, nullable=False)
    author_role = Column(String, default="नागरिक सदस्य")
    author_type = Column(String, default="citizen")  # citizen, official, representative, organization
    author_user_id = Column(String, nullable=True)
    ward_number = Column(Integer, default=0)  # 0 = Palika-wide

    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String, default="विकास निर्माण सुझाव")
    sector = Column(String, default="पूर्वाधार विकास")
    fiscal_year = Column(String, nullable=True)
    estimated_budget_hint = Column(String, nullable=True)
    related_project_name = Column(String, nullable=True)

    official_status = Column(String, default="विचाराधीन")  # विचाराधीन, समीक्षाधीन, योजनामा समावेश, कार्यान्वयनमा, जवाफ दिइयो
    official_response = Column(Text, nullable=True)
    reviewed_by = Column(String, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    likes_count = Column(Integer, default=0)
    poll_question = Column(String, nullable=True)
    poll_options_json = Column(JSON, nullable=True)
    tags_json = Column(JSON, nullable=True)
    action_label = Column(String, nullable=True)
    action_url = Column(String, nullable=True)

    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        poll_data = None
        if self.poll_question and isinstance(self.poll_options_json, list):
            total_votes = sum(int(opt.get("votes", 0) or 0) for opt in self.poll_options_json)
            poll_data = {
                "question": self.poll_question,
                "totalVotes": total_votes,
                "options": [
                    {"text": str(opt.get("text", "")), "votes": int(opt.get("votes", 0) or 0)}
                    for opt in self.poll_options_json
                ],
            }
        return {
            "id": self.id,
            "tenantId": self.tenant_id,
            "author": self.author_name,
            "authorRole": self.author_role,
            "authorType": self.author_type,
            "authorUserId": self.author_user_id,
            "wardNo": int(self.ward_number or 0),
            "title": self.title,
            "content": self.content,
            "category": self.category,
            "sector": self.sector or "अन्य",
            "fiscalYear": self.fiscal_year or "",
            "estimatedBudgetHint": self.estimated_budget_hint or "",
            "relatedProjectName": self.related_project_name or "",
            "officialStatus": self.official_status or "विचाराधीन",
            "officialResponse": self.official_response or "",
            "reviewedBy": self.reviewed_by or "",
            "likesCount": int(self.likes_count or 0),
            "pollData": poll_data,
            "tags": self.tags_json if isinstance(self.tags_json, list) else [],
            "actionLink": (
                {"label": self.action_label, "url": self.action_url}
                if self.action_label and self.action_url
                else None
            ),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class CivicComment(Base):
    """Comments & official replies on civic dialogue posts."""
    __tablename__ = "civic_comments"

    tenant_id = Column(String, index=True, nullable=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    post_id = Column(String, index=True, nullable=False)

    author_name = Column(String, nullable=False)
    author_role = Column(String, default="नागरिक सदस्य")
    ward_number = Column(Integer, default=1)
    role_type = Column(String, default="citizen")  # citizen, official, representative
    content = Column(Text, nullable=False)

    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "postId": self.post_id,
            "author": self.author_name,
            "authorRole": self.author_role,
            "wardNo": int(self.ward_number or 0),
            "role": self.role_type or "citizen",
            "text": self.content,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class CivicPostVote(Base):
    """Persistent likes and poll votes keyed by user ID or visitor client key."""
    __tablename__ = "civic_post_votes"

    tenant_id = Column(String, index=True, nullable=True)
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    post_id = Column(String, index=True, nullable=False)
    voter_key = Column(String, index=True, nullable=False)
    vote_type = Column(String, nullable=False)  # like | poll
    option_index = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
