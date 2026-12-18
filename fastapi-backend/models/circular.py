from sqlalchemy import Column, String, Integer, Boolean, DateTime, Text, JSON
from core.database import Base
from datetime import datetime
import uuid


class SubordinateUnit(Base):
    """अधीनस्थ निकायहरू: वडा कार्यालय, स्वास्थ्य चौकी, विद्यालय, सेवा केन्द्र र शाखा"""
    __tablename__ = 'subordinate_units'
    __table_args__ = {'extend_existing': True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True, name='tenant_id')
    unit_type = Column(String, nullable=False, default='ward_office', name='unitType')  # ward_office | health_post | school | service_center | branch
    unit_code = Column(String, nullable=False, name='unitCode')
    name_np = Column(String, nullable=False, name='nameNp')
    ward_number = Column(Integer, nullable=True, name='wardNumber')
    head_name = Column(String, nullable=True, name='headName')
    head_user_id = Column(String, nullable=True, name='headUserId')
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    source_id = Column(String, nullable=True, name='sourceId')
    is_active = Column(Boolean, default=True, name='isActive')
    created_at = Column(DateTime, default=datetime.utcnow, name='createdAt')
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name='updatedAt')

    def to_dict(self):
        return {
            "id": str(self.id),
            "tenantId": self.tenant_id,
            "unitType": self.unit_type,
            "unitCode": self.unit_code,
            "nameNp": self.name_np,
            "wardNumber": self.ward_number,
            "headName": self.head_name or "",
            "headUserId": self.head_user_id or "",
            "phone": self.phone or "",
            "email": self.email or "",
            "sourceId": self.source_id or "",
            "isActive": bool(self.is_active),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class OfficialCircular(Base):
    """पालिका केन्द्रबाट वडा, स्वास्थ्य चौकी तथा शाखामा जारी गरिने आधिकारिक परिपत्र र सूचना"""
    __tablename__ = 'official_circulars'
    __table_args__ = {'extend_existing': True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True, name='tenant_id')
    circular_no = Column(String, nullable=False, name='circularNo')
    chalani_no = Column(String, nullable=True, name='chalaniNo')
    fiscal_year = Column(String, default='२०८३/०८४', name='fiscalYear')
    issued_date_bs = Column(String, nullable=True, name='issuedDateBs')
    issued_date_ad = Column(String, nullable=True, name='issuedDateAd')
    circular_type = Column(String, default='circular', name='circularType')  # circular | urgent_directive | notice | report_request
    priority = Column(String, default='normal')  # normal | urgent | confidential
    subject = Column(String, nullable=False)
    body_html = Column(Text, nullable=True, name='bodyHtml')
    attachment_url = Column(String, nullable=True, name='attachmentUrl')
    target_audience = Column(String, default='all_units', name='targetAudience')  # all_units | all_wards | all_health_posts | all_schools | custom
    target_unit_ids = Column(JSON, nullable=True, name='targetUnitIds')
    sender_branch = Column(String, default='सामान्य प्रशासन शाखा', name='senderBranch')
    issued_by_user_id = Column(String, nullable=True, name='issuedByUserId')
    issued_by_name = Column(String, nullable=True, name='issuedByName')
    reply_required = Column(Boolean, default=False, name='replyRequired')
    reply_deadline_bs = Column(String, nullable=True, name='replyDeadlineBs')
    qr_token = Column(String, nullable=True, name='qrToken')
    target_user_ids = Column(JSON, nullable=True, name='targetUserIds')
    status = Column(String, default='published')  # draft | published | archived
    created_at = Column(DateTime, default=datetime.utcnow, name='createdAt')
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name='updatedAt')

    def to_dict(self):
        return {
            "id": str(self.id),
            "tenantId": self.tenant_id,
            "circularNo": self.circular_no,
            "chalaniNo": self.chalani_no or "",
            "fiscalYear": self.fiscal_year or "२०८३/०८४",
            "issuedDateBs": self.issued_date_bs or "",
            "issuedDateAd": self.issued_date_ad or "",
            "circularType": self.circular_type or "circular",
            "priority": self.priority or "normal",
            "subject": self.subject,
            "bodyHtml": self.body_html or "",
            "attachmentUrl": self.attachment_url or "",
            "targetAudience": self.target_audience or "all_units",
            "targetUnitIds": self.target_unit_ids or [],
            "targetUserIds": self.target_user_ids or [],
            "senderBranch": self.sender_branch or "सामान्य प्रशासन शाखा",
            "issuedByUserId": self.issued_by_user_id or "",
            "issuedByName": self.issued_by_name or "प्रमुख प्रशासकीय अधिकृत",
            "replyRequired": bool(self.reply_required),
            "replyDeadlineBs": self.reply_deadline_bs or "",
            "qrToken": self.qr_token or "",
            "status": self.status or "published",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class CircularDeliveryReceipt(Base):
    """परिपत्र प्राप्ति, अध्ययन (Read-Receipt) तथा जवाफ/प्रगति विवरण"""
    __tablename__ = 'circular_delivery_receipts'
    __table_args__ = {'extend_existing': True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True, name='tenant_id')
    circular_id = Column(String, nullable=False, index=True, name='circularId')
    unit_id = Column(String, nullable=True, index=True, name='unitId')
    unit_name = Column(String, nullable=False, name='unitName')
    unit_type = Column(String, nullable=False, name='unitType')
    ward_number = Column(Integer, nullable=True, name='wardNumber')
    recipient_user_id = Column(String, nullable=True, index=True, name='recipientUserId')
    recipient_email = Column(String, nullable=True, name='recipientEmail')
    is_starred = Column(Boolean, default=False, name='isStarred')
    is_archived = Column(Boolean, default=False, name='isArchived')
    delivery_status = Column(String, default='sent', name='deliveryStatus')  # sent | read | acknowledged | replied
    read_at = Column(DateTime, nullable=True, name='readAt')
    read_by_name = Column(String, nullable=True, name='readByName')
    acknowledged_at = Column(DateTime, nullable=True, name='acknowledgedAt')
    reply_text = Column(Text, nullable=True, name='replyText')
    reply_attachment_url = Column(String, nullable=True, name='replyAttachmentUrl')
    reply_chalani_no = Column(String, nullable=True, name='replyChalaniNo')
    replied_at = Column(DateTime, nullable=True, name='repliedAt')
    replied_by_name = Column(String, nullable=True, name='repliedByName')
    created_at = Column(DateTime, default=datetime.utcnow, name='createdAt')

    def to_dict(self):
        return {
            "id": str(self.id),
            "tenantId": self.tenant_id,
            "circularId": self.circular_id,
            "unitId": self.unit_id,
            "unitName": self.unit_name,
            "unitType": self.unit_type,
            "wardNumber": self.ward_number,
            "recipientUserId": self.recipient_user_id or "",
            "recipientEmail": self.recipient_email or "",
            "isStarred": bool(self.is_starred),
            "isArchived": bool(self.is_archived),
            "deliveryStatus": self.delivery_status or "sent",
            "readAt": self.read_at.isoformat() if self.read_at else None,
            "readByName": self.read_by_name or "",
            "acknowledgedAt": self.acknowledged_at.isoformat() if self.acknowledged_at else None,
            "replyText": self.reply_text or "",
            "replyAttachmentUrl": self.reply_attachment_url or "",
            "replyChalaniNo": self.reply_chalani_no or "",
            "repliedAt": self.replied_at.isoformat() if self.replied_at else None,
            "repliedByName": self.replied_by_name or "",
        }


class UnitToPalikaLetter(Base):
    """मातहतका वडा कार्यालय / स्वास्थ्य चौकीबाट पालिका केन्द्रमा पठाइने पत्र तथा प्रतिवेदन"""
    __tablename__ = 'unit_to_palika_letters'
    __table_args__ = {'extend_existing': True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True, name='tenant_id')
    unit_id = Column(String, nullable=False, index=True, name='unitId')
    unit_name = Column(String, nullable=False, name='unitName')
    unit_type = Column(String, nullable=False, name='unitType')
    ward_number = Column(Integer, nullable=True, name='wardNumber')
    letter_no = Column(String, nullable=True, name='letterNo')
    darta_no = Column(String, nullable=True, name='dartaNo')
    fiscal_year = Column(String, default='२०८३/०८४', name='fiscalYear')
    sent_date_bs = Column(String, nullable=True, name='sentDateBs')
    target_branch = Column(String, default='प्रमुख प्रशासकीय अधिकृत / प्रशासन शाखा', name='targetBranch')
    letter_category = Column(String, default='मासिक प्रतिवेदन', name='letterCategory')
    subject = Column(String, nullable=False)
    body_html = Column(Text, nullable=True, name='bodyHtml')
    attachment_url = Column(String, nullable=True, name='attachmentUrl')
    sent_by_name = Column(String, nullable=True, name='sentByName')
    status = Column(String, default='submitted')  # submitted | registered | in_review | resolved
    palika_remarks = Column(Text, nullable=True, name='palikaRemarks')
    created_at = Column(DateTime, default=datetime.utcnow, name='createdAt')
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, name='updatedAt')

    def to_dict(self):
        return {
            "id": str(self.id),
            "tenantId": self.tenant_id,
            "unitId": self.unit_id,
            "unitName": self.unit_name,
            "unitType": self.unit_type,
            "wardNumber": self.ward_number,
            "letterNo": self.letter_no or "",
            "dartaNo": self.darta_no or "",
            "fiscalYear": self.fiscal_year or "२०८३/०८४",
            "sentDateBs": self.sent_date_bs or "",
            "targetBranch": self.target_branch or "प्रमुख प्रशासकीय अधिकृत",
            "letterCategory": self.letter_category or "मासिक प्रतिवेदन",
            "subject": self.subject,
            "bodyHtml": self.body_html or "",
            "attachmentUrl": self.attachment_url or "",
            "sentByName": self.sent_by_name or "",
            "status": self.status or "submitted",
            "palikaRemarks": self.palika_remarks or "",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class CircularSmsDispatchLog(Base):
    """परिपत्र तथा अन्तर-निकाय SMS सम्प्रेषण अभिलेख"""
    __tablename__ = 'circular_sms_logs'
    __table_args__ = {'extend_existing': True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True, name='tenant_id')
    circular_id = Column(String, nullable=True, index=True, name='circularId')
    chat_message_id = Column(String, nullable=True, index=True, name='chatMessageId')
    delivery_mode = Column(String, default='circular_and_sms', name='deliveryMode')  # sms_only | circular_and_sms | reminder | chat_sms
    unit_name = Column(String, nullable=True, name='unitName')
    recipient_name = Column(String, nullable=True, name='recipientName')
    recipient_phone = Column(String, nullable=True, name='recipientPhone')
    message_text = Column(Text, nullable=False, name='messageText')
    status = Column(String, default='sent')  # sent | queued | skipped_no_phone
    sent_by_name = Column(String, nullable=True, name='sentByName')
    created_at = Column(DateTime, default=datetime.utcnow, name='createdAt')

    def to_dict(self):
        return {
            "id": str(self.id),
            "tenantId": self.tenant_id,
            "circularId": self.circular_id or "",
            "chatMessageId": self.chat_message_id or "",
            "deliveryMode": self.delivery_mode or "circular_and_sms",
            "unitName": self.unit_name or "",
            "recipientName": self.recipient_name or "",
            "recipientPhone": self.recipient_phone or "",
            "messageText": self.message_text or "",
            "status": self.status or "sent",
            "sentByName": self.sent_by_name or "",
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class CircularChatMessage(Base):
    """पालिका र मातहतका सबै सार्वजनिक निकायबीचको आधिकारिक Chat Box सन्देश"""
    __tablename__ = 'circular_chat_messages'
    __table_args__ = {'extend_existing': True}

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String, nullable=False, index=True, name='tenant_id')
    channel_type = Column(String, nullable=False, default='broadcast_all', name='channelType')  # broadcast_all | broadcast_wards | broadcast_health | broadcast_schools | broadcast_branches | direct_unit
    channel_id = Column(String, nullable=False, index=True, name='channelId')
    channel_name = Column(String, nullable=False, name='channelName')
    sender_user_id = Column(String, nullable=True, name='senderUserId')
    sender_name = Column(String, nullable=False, name='senderName')
    sender_role = Column(String, nullable=True, name='senderRole')
    sender_unit_name = Column(String, nullable=True, name='senderUnitName')
    message_text = Column(Text, nullable=False, name='messageText')
    attachment_url = Column(String, nullable=True, name='attachmentUrl')
    attachment_name = Column(String, nullable=True, name='attachmentName')
    is_urgent = Column(Boolean, default=False, name='isUrgent')
    also_sent_sms = Column(Boolean, default=False, name='alsoSentSms')
    sms_sent_count = Column(Integer, default=0, name='smsSentCount')
    converted_circular_id = Column(String, nullable=True, name='convertedCircularId')
    read_by_ids = Column(JSON, nullable=True, name='readByIds')
    created_at = Column(DateTime, default=datetime.utcnow, name='createdAt')

    def to_dict(self):
        return {
            "id": str(self.id),
            "tenantId": self.tenant_id,
            "channelType": self.channel_type,
            "channelId": self.channel_id,
            "channelName": self.channel_name,
            "senderUserId": self.sender_user_id or "",
            "senderName": self.sender_name,
            "senderRole": self.sender_role or "",
            "senderUnitName": self.sender_unit_name or "",
            "messageText": self.message_text,
            "attachmentUrl": self.attachment_url or "",
            "attachmentName": self.attachment_name or "",
            "isUrgent": bool(self.is_urgent),
            "alsoSentSms": bool(self.also_sent_sms),
            "smsSentCount": int(self.sms_sent_count or 0),
            "convertedCircularId": self.converted_circular_id or "",
            "readByIds": self.read_by_ids or [],
            "readCount": len(self.read_by_ids or []),
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
