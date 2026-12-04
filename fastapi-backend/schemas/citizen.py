from pydantic import BaseModel, Field, AliasChoices, ConfigDict
from typing import Optional, Dict, Any, List
from datetime import date, datetime


class CitizenBase(BaseModel):
    full_name: str = Field(validation_alias=AliasChoices('full_name', 'fullName'))
    full_name_en: Optional[str] = Field(default=None, validation_alias=AliasChoices('full_name_en', 'fullNameEn'))
    citizenship_no: Optional[str] = Field(default=None, validation_alias=AliasChoices('citizenship_no', 'citizenshipNo'))
    national_id: Optional[str] = Field(default=None, validation_alias=AliasChoices('national_id', 'nationalId'))
    phone: Optional[str] = None
    email: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = Field(default=None, validation_alias=AliasChoices('date_of_birth', 'dateOfBirth'))
    ward_number: Optional[int] = Field(default=None, validation_alias=AliasChoices('ward_number', 'wardNumber'))
    address: Optional[str] = None
    tole: Optional[str] = None
    father_name: Optional[str] = Field(default=None, validation_alias=AliasChoices('father_name', 'fatherName'))
    mother_name: Optional[str] = Field(default=None, validation_alias=AliasChoices('mother_name', 'motherName'))
    spouse_name: Optional[str] = Field(default=None, validation_alias=AliasChoices('spouse_name', 'spouseName'))
    occupation: Optional[str] = None
    education: Optional[str] = None
    is_active: bool = True
    meta: Optional[Dict[str, Any]] = None

    model_config = ConfigDict(populate_by_name=True, extra='ignore')


class CitizenCreate(CitizenBase):
    dob_bs: Optional[str] = Field(default=None, validation_alias=AliasChoices('dob_bs', 'dobBs'))
    blood_group: Optional[str] = Field(default=None, validation_alias=AliasChoices('blood_group', 'bloodGroup'))
    marital_status: Optional[str] = Field(default=None, validation_alias=AliasChoices('marital_status', 'maritalStatus'))
    targeted_group: Optional[str] = Field(default=None, validation_alias=AliasChoices('targeted_group', 'targetedGroup'))
    insurance_number: Optional[str] = Field(default=None, validation_alias=AliasChoices('insurance_number', 'insuranceNumber'))
    service_purpose: Optional[str] = Field(default=None, validation_alias=AliasChoices('service_purpose', 'servicePurpose'))
    issued_district: Optional[str] = Field(default=None, validation_alias=AliasChoices('issued_district', 'issuedDistrict'))
    issued_date: Optional[str] = Field(default=None, validation_alias=AliasChoices('issued_date', 'issuedDate'))
    emergency_contact_name: Optional[str] = Field(default=None, validation_alias=AliasChoices('emergency_contact_name', 'emergencyContactName'))
    emergency_contact_relation: Optional[str] = Field(default=None, validation_alias=AliasChoices('emergency_contact_relation', 'emergencyContactRelation'))
    emergency_contact_phone: Optional[str] = Field(default=None, validation_alias=AliasChoices('emergency_contact_phone', 'emergencyContactPhone'))
    is_public: Optional[bool] = Field(default=True, validation_alias=AliasChoices('is_public', 'isPublic'))


class CitizenPublicRegister(CitizenCreate):
    pass


class CitizenQuickActivate(BaseModel):
    full_name: str = Field(validation_alias=AliasChoices('full_name', 'fullName'))
    phone: str = Field(validation_alias=AliasChoices('phone', 'mobile'))
    ward_number: int = Field(validation_alias=AliasChoices('ward_number', 'wardNumber'))
    gender: Optional[str] = 'OTHER'
    email: Optional[str] = None
    pin_or_password: Optional[str] = Field(default=None, validation_alias=AliasChoices('pin_or_password', 'pinOrPassword', 'password', 'pin'))
    tole: Optional[str] = None
    address: Optional[str] = None
    citizenship_no: Optional[str] = Field(default=None, validation_alias=AliasChoices('citizenship_no', 'citizenshipNo'))
    service_purpose: Optional[str] = Field(default=None, validation_alias=AliasChoices('service_purpose', 'servicePurpose'))

    model_config = ConfigDict(populate_by_name=True, extra='ignore')


class CitizenVerify(BaseModel):
    status: str = 'VERIFIED'  # 'VERIFIED' | 'REJECTED'
    is_public: Optional[bool] = Field(default=None, validation_alias=AliasChoices('is_public', 'isPublic'))
    remarks: Optional[str] = None

    model_config = ConfigDict(populate_by_name=True)

class CitizenSchema(CitizenBase):
    id: Any
    tenant_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class CitizenPublicSchema(BaseModel):
    id: Any

    citizen_code: Optional[str] = None
    full_name: str
    full_name_en: Optional[str] = None
    gender: Optional[str] = None
    ward_number: Optional[int] = None
    address: Optional[str] = None
    tole: Optional[str] = None
    occupation: Optional[str] = None
    targeted_group: Optional[str] = None
    phone: Optional[str] = None
    national_id: Optional[str] = None
    citizenship_no: Optional[str] = None
    verification_status: Optional[str] = 'VERIFIED'
    created_at: Optional[datetime] = None

class CitizenStats(BaseModel):
    total: int
    by_ward: List[Dict[str, Any]]
    by_gender: List[Dict[str, Any]]
