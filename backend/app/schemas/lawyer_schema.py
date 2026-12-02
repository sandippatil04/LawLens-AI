from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List


class LawyerRegisterRequest(BaseModel):
    full_name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=6)
    phone: Optional[str] = None
    bar_council_id: str
    experience_years: int = Field(default=0, ge=0)
    bio: Optional[str] = None
    specialization: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    address: Optional[str] = None
    consultation_fee: float = Field(default=0, ge=0)
    languages: List[str] = []
    practice_areas: List[str] = []


class LawyerLoginRequest(BaseModel):
    email: EmailStr
    password: str


class LawyerProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    profile_photo: Optional[str] = None
    experience_years: Optional[int] = Field(default=None, ge=0)
    bio: Optional[str] = None
    specialization: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    address: Optional[str] = None
    consultation_fee: Optional[float] = Field(default=None, ge=0)


class ServiceCreate(BaseModel):
    service_type: str
    price: float = Field(ge=0)
    duration_minutes: int = Field(default=30, ge=5)
    is_active: bool = True


class AvailabilityCreate(BaseModel):
    day_of_week: str
    start_time: str
    end_time: str
    is_available: bool = True


class EducationCreate(BaseModel):
    degree: str
    university: Optional[str] = None
    year: Optional[str] = None


class SimpleItem(BaseModel):
    value: str


class LawyerSearchResponse(BaseModel):
    items: list[dict]
    count: int


class LawyerStatusUpdate(BaseModel):
    availability_status: str


class LawyerSettingsUpdate(BaseModel):
    new_requests: Optional[bool] = None
    booking_reminders: Optional[bool] = None
    reviews: Optional[bool] = None
    marketing: Optional[bool] = None
    auto_accept: Optional[bool] = None
