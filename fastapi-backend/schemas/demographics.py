from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from datetime import datetime
from decimal import Decimal

def to_camel(string: str) -> str:
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

class FamilyMemberSchema(BaseModel):
    id: Optional[str] = None
    name: str
    relation: Optional[str] = "परिवार सदस्य"
    isHead: Optional[bool] = False
    gender: Optional[str] = "male"
    age: Optional[int] = None
    education: Optional[str] = None
    occupation: Optional[str] = None
    nid: Optional[str] = None
    citizenshipNo: Optional[str] = None
    citizenshipDistrict: Optional[str] = None
    disabilityStatus: Optional[str] = "none"
    disabilityCard: Optional[str] = None
    hasChronicIllness: Optional[bool] = False
    chronicIllness: Optional[str] = None
    isSeniorCitizen: Optional[bool] = False
    socialSecurityAllowance: Optional[str] = None
    maritalStatus: Optional[str] = None

    class Config:
        extra = "allow"

class HouseholdBase(BaseModel):
    matrix_house_no: str = Field(alias="matrixHouseNo")
    legacy_house_no: Optional[str] = Field(None, alias="legacyHouseNo")
    former_vdc: Optional[str] = Field(None, alias="formerVdc")
    ward_number: int = Field(alias="wardNumber")
    sequence: Optional[int] = 1
    tole: Optional[str] = Field(None, alias="tole")
    household_name: str = Field(alias="householdName")
    contact_phone: Optional[str] = Field(None, alias="contactPhone")
    head_gender: Optional[str] = Field('female', alias="headGender")
    ethnicity: Optional[str] = None
    house_type: Optional[str] = Field(None, alias="houseType")
    storeys: Optional[int] = 2
    drinking_water_source: Optional[str] = Field(None, alias="drinkingWaterSource")
    water_purification: Optional[str] = Field(None, alias="waterPurification")
    toilet_type: Optional[str] = Field(None, alias="toiletType")
    cooking_fuel: Optional[str] = Field(None, alias="cookingFuel")
    cadastral_parcel_no: Optional[str] = Field(None, alias="cadastralParcelNo")
    land_ownership: Optional[str] = Field(None, alias="landOwnership")
    building_permit_status: Optional[str] = Field(None, alias="buildingPermitStatus")
    reconstruction_status: Optional[str] = Field(None, alias="reconstructionStatus")
    safe_shelter_distance_mins: Optional[int] = Field(15, alias="safeShelterDistanceMins")
    family_members: List[Dict[str, Any]] = Field([], alias="familyMembers")
    gps_lat: Optional[Decimal] = Field(None, alias="gpsLat")
    gps_lon: Optional[Decimal] = Field(None, alias="gpsLon")
    google_plus_code: Optional[str] = Field(None, alias="googlePlusCode")
    address: Optional[str] = 'पाँचपोखरी थाङपाल गाउँपालिका'
    is_at_risk: bool = Field(False, alias="isAtRisk")
    risk_level: Optional[str] = Field('low', alias="riskLevel")
    risk_score: Optional[int] = Field(1, alias="riskScore")
    risk_details: Optional[str] = Field(None, alias="riskDetails")
    disability_count: Optional[int] = Field(0, alias="disabilityCount")
    disability_card_type: Optional[str] = Field(None, alias="disabilityCardType")
    social_security_count: Optional[int] = Field(0, alias="socialSecurityCount")
    senior_citizen_count: Optional[int] = Field(0, alias="seniorCitizenCount")
    foreign_migrants_count: Optional[int] = Field(0, alias="foreignMigrantsCount")
    qr_token: Optional[str] = Field(None, alias="qrToken")
    verification_status: Optional[str] = Field('approved', alias="verificationStatus")
    verification_remarks: Optional[str] = Field(None, alias="verificationRemarks")
    submitted_by_public: Optional[bool] = Field(False, alias="submittedByPublic")
    meta_data: Optional[Dict[str, Any]] = Field(None, alias="meta")
    familySize: Optional[int] = None
    maleCount: Optional[int] = None
    femaleCount: Optional[int] = None

    class Config:
        populate_by_name = True

class HouseholdCreate(HouseholdBase):
    pass

class HouseholdResponse(HouseholdBase):
    id: Any
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    class Config:
        from_attributes = True
        populate_by_name = True


class DashboardStats(BaseModel):
    total_households: int
    total_population: int
    male_count: int
    female_count: int
    at_risk_households: int
    safe_households: int
