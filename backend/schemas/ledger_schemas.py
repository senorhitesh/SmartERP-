from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID

# Accounting Group schemas
class GroupCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, description="Group name")
    parent_group_id: Optional[UUID] = None
    nature: Optional[str] = Field(None, description="Asset, Liability, Income, Expense")

class GroupResponse(BaseModel):
    id: UUID
    company_id: UUID
    name: str
    parent_group_id: Optional[UUID] = None
    nature: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Ledger schemas
class LedgerCreateRequest(BaseModel):
    group_id: UUID = Field(..., description="ID of parent Accounting Group")
    name: str = Field(..., min_length=2, description="Ledger name")
    opening_balance: float = Field(0.00, description="Opening balance")
    balance_type: str = Field("Dr", description="Dr or Cr")

class LedgerUpdateRequest(BaseModel):
    group_id: Optional[UUID] = None
    name: Optional[str] = None
    opening_balance: Optional[float] = None
    balance_type: Optional[str] = None

class LedgerResponse(BaseModel):
    id: UUID
    company_id: UUID
    group_id: UUID
    name: str
    opening_balance: float
    balance_type: str
    is_system: bool
    created_at: datetime

    class Config:
        from_attributes = True
