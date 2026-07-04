from fastapi import APIRouter, Depends, status
from schemas.company_schemas import CompanyCreateRequest, CompanyUpdateRequest, CompanyResponse
from schemas.auth_schemas import UserResponse
from controllers.company_controller import CompanyController
from auth.auth_handler import get_current_user
from typing import List
from uuid import UUID

router = APIRouter(
    prefix="/companies",
    tags=["Company Selection & Management"]
)

@router.post("", response_model=CompanyResponse, status_code=status.HTTP_201_CREATED)
def create_company(request: CompanyCreateRequest, current_user: UserResponse = Depends(get_current_user)):
    return CompanyController.create_company(request, current_user)

@router.get("", response_model=List[CompanyResponse])
def list_companies(current_user: UserResponse = Depends(get_current_user)):
    return CompanyController.list_companies(current_user)

@router.get("/{company_id}", response_model=CompanyResponse)
def get_company(company_id: UUID, current_user: UserResponse = Depends(get_current_user)):
    return CompanyController.get_company(company_id, current_user)

@router.put("/{company_id}", response_model=CompanyResponse)
def update_company(company_id: UUID, request: CompanyUpdateRequest, current_user: UserResponse = Depends(get_current_user)):
    return CompanyController.update_company(company_id, request, current_user)

@router.delete("/{company_id}")
def delete_company(company_id: UUID, current_user: UserResponse = Depends(get_current_user)):
    return CompanyController.delete_company(company_id, current_user)
