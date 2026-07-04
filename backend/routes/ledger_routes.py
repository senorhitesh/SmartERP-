from fastapi import APIRouter, Depends, Header, status
from schemas.ledger_schemas import GroupCreateRequest, GroupResponse, LedgerCreateRequest, LedgerUpdateRequest, LedgerResponse
from controllers.ledger_controller import LedgerController
from auth.auth_handler import get_current_user
from schemas.auth_schemas import UserResponse
from typing import List
from uuid import UUID

router = APIRouter(
    prefix="/ledgers",
    tags=["Ledger & Group Management"]
)

# Groups routes
@router.post("/groups", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
def create_group(
    request: GroupCreateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.create_group(x_company_id, request)

@router.get("/groups", response_model=List[GroupResponse])
def list_groups(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.list_groups(x_company_id)

# Ledgers routes
@router.post("", response_model=LedgerResponse, status_code=status.HTTP_201_CREATED)
def create_ledger(
    request: LedgerCreateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.create_ledger(x_company_id, request)

@router.get("", response_model=List[LedgerResponse])
def list_ledgers(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.list_ledgers(x_company_id)

@router.get("/{ledger_id}", response_model=LedgerResponse)
def get_ledger(
    ledger_id: UUID,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.get_ledger(x_company_id, ledger_id)

@router.put("/{ledger_id}", response_model=LedgerResponse)
def update_ledger(
    ledger_id: UUID,
    request: LedgerUpdateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.update_ledger(x_company_id, ledger_id, request)

@router.delete("/{ledger_id}")
def delete_ledger(
    ledger_id: UUID,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return LedgerController.delete_ledger(x_company_id, ledger_id)
