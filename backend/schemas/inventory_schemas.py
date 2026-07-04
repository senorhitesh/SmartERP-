from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID

# Stock Group schemas
class StockGroupCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, description="Stock group name")

class StockGroupResponse(BaseModel):
    id: UUID
    company_id: UUID
    name: str
    created_at: datetime

    class Config:
        from_attributes = True

# Unit of Measure schemas
class UnitCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, description="Unit symbol, e.g., PCS, KG")
    description: Optional[str] = Field(None, description="Unit formal name, e.g., Pieces, Kilograms")

class UnitResponse(BaseModel):
    id: UUID
    company_id: UUID
    name: str
    description: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Stock Item schemas
class StockItemCreateRequest(BaseModel):
    group_id: Optional[UUID] = Field(None, description="Optional Stock Group ID")
    unit_id: UUID = Field(..., description="Unit of Measure ID")
    name: str = Field(..., min_length=2, description="Stock Item name")
    sku: Optional[str] = None
    hsn_code: Optional[str] = None
    purchase_price: float = Field(0.00, description="Purchase rate")
    selling_price: float = Field(0.00, description="Selling rate")
    quantity: float = Field(0.00, description="Initial/current quantity")
    gst_percentage: float = Field(0.00, description="GST Percentage (e.g. 18.00)")

class StockItemUpdateRequest(BaseModel):
    group_id: Optional[UUID] = None
    unit_id: Optional[UUID] = None
    name: Optional[str] = None
    sku: Optional[str] = None
    hsn_code: Optional[str] = None
    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    quantity: Optional[float] = None
    gst_percentage: Optional[float] = None

class StockItemResponse(BaseModel):
    id: UUID
    company_id: UUID
    group_id: Optional[UUID] = None
    unit_id: UUID
    name: str
    sku: Optional[str] = None
    hsn_code: Optional[str] = None
    purchase_price: float
    selling_price: float
    quantity: float
    gst_percentage: float
    created_at: datetime

    class Config:
        from_attributes = True
