"""Pydantic schemas for Veterinary Hospital Management endpoints."""
from typing import List, Optional
from pydantic import BaseModel, Field


class VetAnimalCreate(BaseModel):
    registrationNo: Optional[str] = None
    tagNumber: Optional[str] = None
    animalName: Optional[str] = None
    species: str = Field(..., min_length=1, max_length=80)
    breed: Optional[str] = ""
    ageDisplay: Optional[str] = ""
    ageMonths: int = 0
    gender: Optional[str] = "पोथी (Female)"
    colorMarkings: Optional[str] = ""
    weightKg: float = 0.0
    ownerName: str = Field(..., min_length=1, max_length=140)
    ownerPhone: Optional[str] = ""
    ownerCitizenshipNo: Optional[str] = ""
    ownerWard: int = 1
    ownerTole: Optional[str] = ""
    ownerAddress: Optional[str] = ""
    notes: Optional[str] = ""


class VetAnimalUpdate(BaseModel):
    tagNumber: Optional[str] = None
    animalName: Optional[str] = None
    species: Optional[str] = None
    breed: Optional[str] = None
    ageDisplay: Optional[str] = None
    ageMonths: Optional[int] = None
    gender: Optional[str] = None
    colorMarkings: Optional[str] = None
    weightKg: Optional[float] = None
    ownerName: Optional[str] = None
    ownerPhone: Optional[str] = None
    ownerCitizenshipNo: Optional[str] = None
    ownerWard: Optional[int] = None
    ownerTole: Optional[str] = None
    ownerAddress: Optional[str] = None
    notes: Optional[str] = None
    isActive: Optional[bool] = None


class VetOpdVisitCreate(BaseModel):
    animalId: Optional[str] = None
    visitDate: Optional[str] = None
    visitDateBs: Optional[str] = None
    ownerName: Optional[str] = None
    ownerPhone: Optional[str] = None
    ownerWard: Optional[int] = None
    animalSpecies: Optional[str] = None
    animalBreed: Optional[str] = None
    animalNameOrTag: Optional[str] = None
    chiefComplaint: str = Field(..., min_length=1)
    temperatureC: Optional[str] = ""
    pulseBpm: Optional[str] = ""
    respirationRpm: Optional[str] = ""
    weightKg: float = 0.0
    assignedVet: Optional[str] = ""
    consultationFee: float = 0.0
    priority: str = "normal"


class VetOpdVisitUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    assignedVet: Optional[str] = None
    chiefComplaint: Optional[str] = None
    temperatureC: Optional[str] = None
    pulseBpm: Optional[str] = None
    respirationRpm: Optional[str] = None
    weightKg: Optional[float] = None
    consultationFee: Optional[float] = None


class VetPrescriptionItemSchema(BaseModel):
    medicineId: Optional[str] = None
    medicineName: str
    dosage: Optional[str] = ""
    frequency: Optional[str] = ""
    duration: Optional[str] = ""
    quantity: int = 1
    instructions: Optional[str] = ""


class VetEhrCreate(BaseModel):
    animalId: str
    opdVisitId: Optional[str] = None
    visitDateBs: Optional[str] = None
    chiefComplaints: Optional[str] = ""
    clinicalFindings: Optional[str] = ""
    pastIllnessHistory: Optional[str] = ""
    diagnosis: str = Field(..., min_length=1, max_length=255)
    differentialDiagnosis: Optional[str] = ""
    treatmentGiven: str = Field(..., min_length=1)
    labTestsOrdered: Optional[str] = ""
    labResults: Optional[str] = ""
    prescriptions: List[VetPrescriptionItemSchema] = []
    vaccinationNote: Optional[str] = ""
    followUpDateBs: Optional[str] = ""
    attendingVet: Optional[str] = ""
    outcome: str = "under_treatment"
    markOpdCompleted: bool = True


class VetEhrUpdate(BaseModel):
    chiefComplaints: Optional[str] = None
    clinicalFindings: Optional[str] = None
    pastIllnessHistory: Optional[str] = None
    diagnosis: Optional[str] = None
    differentialDiagnosis: Optional[str] = None
    treatmentGiven: Optional[str] = None
    labTestsOrdered: Optional[str] = None
    labResults: Optional[str] = None
    prescriptions: Optional[List[VetPrescriptionItemSchema]] = None
    vaccinationNote: Optional[str] = None
    followUpDateBs: Optional[str] = None
    attendingVet: Optional[str] = None
    outcome: Optional[str] = None


class VetPharmacyCatalogUpsert(BaseModel):
    unitPriceNpr: float = Field(0.0, ge=0)
    taxPercent: float = Field(0.0, ge=0, le=100)
    reorderLevel: int = Field(10, ge=0)
    manufacturer: Optional[str] = ""
    category: Optional[str] = "essential"
    isFreeMunicipal: bool = False


class VetBillLineItemSchema(BaseModel):
    itemType: str = "service"  # consultation | lab | procedure | medicine | service
    medicineId: Optional[str] = None
    description: str
    quantity: int = Field(1, ge=1)
    unitPrice: float = Field(0.0, ge=0)
    batchNumber: Optional[str] = ""


class VetBillCreate(BaseModel):
    animalId: Optional[str] = None
    opdVisitId: Optional[str] = None
    ownerName: Optional[str] = None
    ownerPhone: Optional[str] = ""
    ownerWard: int = 1
    billDateBs: Optional[str] = None
    consultationFee: float = Field(0.0, ge=0)
    labFee: float = Field(0.0, ge=0)
    procedureFee: float = Field(0.0, ge=0)
    discountAmount: float = Field(0.0, ge=0)
    paymentMethod: str = "cash"
    paymentStatus: str = "paid"
    items: List[VetBillLineItemSchema] = []
    cashierName: Optional[str] = ""
    remarks: Optional[str] = ""


class VetBillStatusUpdate(BaseModel):
    paymentStatus: str
    paymentMethod: Optional[str] = None
    remarks: Optional[str] = None
