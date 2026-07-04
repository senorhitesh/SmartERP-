from fastapi import APIRouter, Depends, Header, status
from schemas.inventory_schemas import StockGroupCreateRequest, StockGroupResponse, UnitCreateRequest, UnitResponse, StockItemCreateRequest, StockItemUpdateRequest, StockItemResponse
from controllers.inventory_controller import InventoryController
from auth.auth_handler import get_current_user
from schemas.auth_schemas import UserResponse
from typing import List
from uuid import UUID

router = APIRouter(
    prefix="/inventory",
    tags=["Inventory Masters Management"]
)

# Stock Groups
@router.post("/groups", response_model=StockGroupResponse, status_code=status.HTTP_201_CREATED)
def create_stock_group(
    request: StockGroupCreateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.create_stock_group(x_company_id, request)

@router.get("/groups", response_model=List[StockGroupResponse])
def list_stock_groups(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.list_stock_groups(x_company_id)

# Units of Measure
@router.post("/units", response_model=UnitResponse, status_code=status.HTTP_201_CREATED)
def create_unit(
    request: UnitCreateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.create_unit(x_company_id, request)

@router.get("/units", response_model=List[UnitResponse])
def list_units(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.list_units(x_company_id)

# Stock Items
@router.post("/items", response_model=StockItemResponse, status_code=status.HTTP_201_CREATED)
def create_stock_item(
    request: StockItemCreateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.create_stock_item(x_company_id, request)

@router.get("/items", response_model=List[StockItemResponse])
def list_stock_items(
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.list_stock_items(x_company_id)

@router.get("/items/{item_id}", response_model=StockItemResponse)
def get_stock_item(
    item_id: UUID,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.get_stock_item(x_company_id, item_id)

@router.put("/items/{item_id}", response_model=StockItemResponse)
def update_stock_item(
    item_id: UUID,
    request: StockItemUpdateRequest,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.update_stock_item(x_company_id, item_id, request)

@router.delete("/items/{item_id}")
def delete_stock_item(
    item_id: UUID,
    x_company_id: UUID = Header(..., alias="X-Company-ID"),
    current_user: UserResponse = Depends(get_current_user)
):
    return InventoryController.delete_stock_item(x_company_id, item_id)
