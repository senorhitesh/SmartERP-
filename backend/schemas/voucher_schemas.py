from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date
from uuid import UUID

# Ledger item inside a voucher entry
class LedgerTransactionRequest(BaseModel):
    ledger_id: UUID
    amount: float
    entry_type: str = Field("Dr", description="Dr or Cr")

class LedgerTransactionResponse(BaseModel):
    id: UUID
    ledger_id: UUID
    amount: float
    entry_type: str

# Inventory item inside a voucher entry
class InventoryTransactionRequest(BaseModel):
    stock_item_id: UUID
    quantity: float
    rate: float
    amount: float

class InventoryTransactionResponse(BaseModel):
    id: UUID
    stock_item_id: UUID
    transaction_type: str
    quantity: float
    rate: float
    amount: float

# Voucher Create / Response
class VoucherCreateRequest(BaseModel):
    voucher_type: str = Field(..., description="Payment, Receipt, Contra, Journal, Sales, Purchase")
    voucher_number: str
    date: date
    narration: Optional[str] = None
    ledger_entries: List[LedgerTransactionRequest]
    inventory_entries: Optional[List[InventoryTransactionRequest]] = None

class VoucherResponse(BaseModel):
    id: UUID
    company_id: UUID
    voucher_type: str
    voucher_number: str
    date: date
    narration: Optional[str] = None
    created_at: datetime
    ledger_transactions: List[LedgerTransactionResponse] = []
    inventory_transactions: List[InventoryTransactionResponse] = []

    class Config:
        from_attributes = True
