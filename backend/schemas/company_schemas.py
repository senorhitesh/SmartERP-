from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID

class CompanyCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, description="Company name")
    address: Optional[str] = None
    gst_number: Optional[str] = None
    financial_year: str = Field(..., description="Financial year, e.g., 2026-2027")
    contact_info: Optional[str] = None
    state: Optional[str] = None

class CompanyUpdateRequest(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    gst_number: Optional[str] = None
    financial_year: Optional[str] = None
    contact_info: Optional[str] = None
    state: Optional[str] = None

class CompanyResponse(BaseModel):
    id: UUID
    name: str
    address: Optional[str] = None
    gst_number: Optional[str] = None
    financial_year: str
    contact_info: Optional[str] = None
    state: Optional[str] = None
    owner_id: UUID
    created_at: datetime

    class Config:
        from_attributes = True
