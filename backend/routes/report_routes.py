from fastapi import APIRouter, Depends, Header
from controllers.report_controller import ReportController
from auth.auth_handler import get_current_user
from schemas.auth_schemas import UserResponse
from typing import List, Dict, Any
from uuid import UUID

router = APIRouter(
    prefix="/reports",
    tags=["Reports Management Engine"]
)

@router.get("/trial-balance", response_model=List[Dict[str, Any]])
def get_trial_balance(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return ReportController.get_trial_balance(x_company_id)

@router.get("/stock-summary", response_model=List[Dict[str, Any]])
def get_stock_summary(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return ReportController.get_stock_summary(x_company_id)

@router.get("/profit-loss", response_model=Dict[str, Any])
def get_profit_loss(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return ReportController.get_profit_loss(x_company_id)

@router.get("/balance-sheet", response_model=Dict[str, Any])
def get_balance_sheet(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return ReportController.get_balance_sheet(x_company_id)
