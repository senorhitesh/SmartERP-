from fastapi import APIRouter, Depends, Header, status
from schemas.voucher_schemas import VoucherCreateRequest
from controllers.voucher_controller import VoucherController
from auth.auth_handler import get_current_user
from schemas.auth_schemas import UserResponse
from typing import List, Optional
from uuid import UUID

router = APIRouter(
    prefix="/vouchers",
    tags=["Voucher Transactions Management"]
)

@router.post("", status_code=status.HTTP_201_CREATED)
def create_voucher(
    request: VoucherCreateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return VoucherController.create_voucher(x_company_id, request)

@router.get("", response_model=List[dict])
def list_vouchers(
    voucher_type: Optional[str] = None,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return VoucherController.list_vouchers(x_company_id, voucher_type)
