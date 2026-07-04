from fastapi import HTTPException, status
from database.supabase_client import get_supabase
from schemas.inventory_schemas import StockGroupCreateRequest, StockGroupResponse, UnitCreateRequest, UnitResponse, StockItemCreateRequest, StockItemUpdateRequest, StockItemResponse
from typing import List
from uuid import UUID

class InventoryController:
    # --- Stock Groups CRUD ---
    @staticmethod
    def create_stock_group(company_id: UUID, request: StockGroupCreateRequest) -> StockGroupResponse:
        supabase = get_supabase()
        try:
            insert_res = supabase.table("stock_groups").insert({
                "company_id": str(company_id),
                "name": request.name
            }).execute()

            if not insert_res.data:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to create stock group.")

            return StockGroupResponse(**insert_res.data[0])
        except Exception as e:
            detail_msg = str(e)
            if "unique_violation" in detail_msg or "already exists" in detail_msg:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Stock Group '{request.name}' already exists.")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail_msg)

    @staticmethod
    def list_stock_groups(company_id: UUID) -> List[StockGroupResponse]:
        supabase = get_supabase()
        try:
            groups_res = supabase.table("stock_groups").select("*").eq("company_id", str(company_id)).order("name").execute()
            return [StockGroupResponse(**g) for g in groups_res.data]
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # --- Unit of Measure CRUD ---
    @staticmethod
    def create_unit(company_id: UUID, request: UnitCreateRequest) -> UnitResponse:
        supabase = get_supabase()
        try:
            insert_res = supabase.table("units").insert({
                "company_id": str(company_id),
                "name": request.name.upper(),
                "description": request.description
            }).execute()

            if not insert_res.data:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to create unit of measure.")

            return UnitResponse(**insert_res.data[0])
        except Exception as e:
            detail_msg = str(e)
            if "unique_violation" in detail_msg or "already exists" in detail_msg:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unit of measure '{request.name.upper()}' already exists.")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail_msg)

    @staticmethod
    def list_units(company_id: UUID) -> List[UnitResponse]:
        supabase = get_supabase()
        try:
            units_res = supabase.table("units").select("*").eq("company_id", str(company_id)).order("name").execute()
            return [UnitResponse(**u) for u in units_res.data]
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # --- Stock Items CRUD ---
    @staticmethod
    def create_stock_item(company_id: UUID, request: StockItemCreateRequest) -> StockItemResponse:
        supabase = get_supabase()
        try:
            # 1. Verify unit of measure exists and belongs to company
            unit_res = supabase.table("units").select("id").eq("id", str(request.unit_id)).eq("company_id", str(company_id)).execute()
            if not unit_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unit of measure not found or belongs to another company.")

            # 2. Verify stock group if provided
            if request.group_id:
                group_res = supabase.table("stock_groups").select("id").eq("id", str(request.group_id)).eq("company_id", str(company_id)).execute()
                if not group_res.data:
                    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stock group not found or belongs to another company.")

            # 3. Create stock item
            insert_res = supabase.table("stock_items").insert({
                "company_id": str(company_id),
                "group_id": str(request.group_id) if request.group_id else None,
                "unit_id": str(request.unit_id),
                "name": request.name,
                "sku": request.sku,
                "hsn_code": request.hsn_code,
                "purchase_price": request.purchase_price,
                "selling_price": request.selling_price,
                "quantity": request.quantity,
                "gst_percentage": request.gst_percentage
            }).execute()

            if not insert_res.data:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to create stock item.")

            return StockItemResponse(**insert_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            detail_msg = str(e)
            if "unique_violation" in detail_msg or "already exists" in detail_msg:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Stock Item '{request.name}' already exists in this company.")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail_msg)

    @staticmethod
    def list_stock_items(company_id: UUID) -> List[StockItemResponse]:
        supabase = get_supabase()
        try:
            items_res = supabase.table("stock_items").select("*").eq("company_id", str(company_id)).order("name").execute()
            return [StockItemResponse(**i) for i in items_res.data]
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def get_stock_item(company_id: UUID, item_id: UUID) -> StockItemResponse:
        supabase = get_supabase()
        try:
            item_res = supabase.table("stock_items").select("*").eq("id", str(item_id)).eq("company_id", str(company_id)).execute()
            if not item_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stock item not found.")
            return StockItemResponse(**item_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def update_stock_item(company_id: UUID, item_id: UUID, request: StockItemUpdateRequest) -> StockItemResponse:
        supabase = get_supabase()
        try:
            # 1. Verify item belongs to company
            verify_res = supabase.table("stock_items").select("id").eq("id", str(item_id)).eq("company_id", str(company_id)).execute()
            if not verify_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stock item not found.")

            # 2. Update
            update_data = {k: v for k, v in request.dict().items() if v is not None}
            if not update_data:
                current_res = supabase.table("stock_items").select("*").eq("id", str(item_id)).execute()
                return StockItemResponse(**current_res.data[0])

            update_res = supabase.table("stock_items").update(update_data).eq("id", str(item_id)).execute()
            return StockItemResponse(**update_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def delete_stock_item(company_id: UUID, item_id: UUID):
        supabase = get_supabase()
        try:
            # 1. Verify item belongs to company
            verify_res = supabase.table("stock_items").select("id").eq("id", str(item_id)).eq("company_id", str(company_id)).execute()
            if not verify_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stock item not found.")

            # 2. Delete
            supabase.table("stock_items").delete().eq("id", str(item_id)).execute()
            return {"status": "success", "message": "Stock item deleted successfully."}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
