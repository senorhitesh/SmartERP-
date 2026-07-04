from fastapi import HTTPException, status
from database.supabase_client import get_supabase
from schemas.ledger_schemas import GroupCreateRequest, GroupResponse, LedgerCreateRequest, LedgerUpdateRequest, LedgerResponse
from typing import List
from uuid import UUID

class LedgerController:
    # --- Accounting Groups CRUD ---
    @staticmethod
    def create_group(company_id: UUID, request: GroupCreateRequest) -> GroupResponse:
        supabase = get_supabase()
        try:
            insert_res = supabase.table("groups").insert({
                "company_id": str(company_id),
                "name": request.name,
                "parent_group_id": str(request.parent_group_id) if request.parent_group_id else None,
                "nature": request.nature
            }).execute()

            if not insert_res.data:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to create accounting group.")
            
            return GroupResponse(**insert_res.data[0])
        except Exception as e:
            detail_msg = str(e)
            if "unique_violation" in detail_msg or "already exists" in detail_msg:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Group '{request.name}' already exists in this company.")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail_msg)

    @staticmethod
    def list_groups(company_id: UUID) -> List[GroupResponse]:
        supabase = get_supabase()
        try:
            groups_res = supabase.table("groups").select("*").eq("company_id", str(company_id)).order("name").execute()
            return [GroupResponse(**g) for g in groups_res.data]
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # --- Ledgers CRUD ---
    @staticmethod
    def create_ledger(company_id: UUID, request: LedgerCreateRequest) -> LedgerResponse:
        supabase = get_supabase()
        try:
            # 1. Verify parent group exists and belongs to this company
            group_res = supabase.table("groups").select("id").eq("id", str(request.group_id)).eq("company_id", str(company_id)).execute()
            if not group_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent group not found or belongs to another company.")

            # 2. Create ledger
            insert_res = supabase.table("ledgers").insert({
                "company_id": str(company_id),
                "group_id": str(request.group_id),
                "name": request.name,
                "opening_balance": request.opening_balance,
                "balance_type": request.balance_type,
                "is_system": False
            }).execute()

            if not insert_res.data:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to create ledger.")

            # 3. If ledger belongs to "Sundry Debtors", create Customer profile automatically
            # If ledger belongs to "Sundry Creditors", create Supplier profile automatically
            ledger_data = insert_res.data[0]
            group_details = supabase.table("groups").select("name").eq("id", str(request.group_id)).execute()
            if group_details.data:
                group_name = group_details.data[0]["name"]
                if group_name == "Sundry Debtors":
                    supabase.table("customers").insert({
                        "company_id": str(company_id),
                        "ledger_id": ledger_data["id"],
                        "name": request.name,
                        "outstanding_balance": request.opening_balance
                    }).execute()
                elif group_name == "Sundry Creditors":
                    supabase.table("suppliers").insert({
                        "company_id": str(company_id),
                        "ledger_id": ledger_data["id"],
                        "name": request.name,
                        "outstanding_balance": request.opening_balance
                    }).execute()

            return LedgerResponse(**ledger_data)
        except HTTPException:
            raise
        except Exception as e:
            detail_msg = str(e)
            if "unique_violation" in detail_msg or "already exists" in detail_msg:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Ledger '{request.name}' already exists in this company.")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail_msg)

    @staticmethod
    def list_ledgers(company_id: UUID) -> List[LedgerResponse]:
        supabase = get_supabase()
        try:
            ledgers_res = supabase.table("ledgers").select("*").eq("company_id", str(company_id)).order("name").execute()
            return [LedgerResponse(**l) for l in ledgers_res.data]
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def get_ledger(company_id: UUID, ledger_id: UUID) -> LedgerResponse:
        supabase = get_supabase()
        try:
            ledger_res = supabase.table("ledgers").select("*").eq("id", str(ledger_id)).eq("company_id", str(company_id)).execute()
            if not ledger_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ledger not found.")
            return LedgerResponse(**ledger_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def update_ledger(company_id: UUID, ledger_id: UUID, request: LedgerUpdateRequest) -> LedgerResponse:
        supabase = get_supabase()
        try:
            # 1. Verify ledger belongs to company and retrieve is_system status
            verify_res = supabase.table("ledgers").select("id", "is_system", "name").eq("id", str(ledger_id)).eq("company_id", str(company_id)).execute()
            if not verify_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ledger not found.")
            
            ledger_info = verify_res.data[0]
            if ledger_info["is_system"] and request.name and request.name != ledger_info["name"]:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="System ledgers (like 'Cash') cannot be renamed.")

            # 2. Update
            update_data = {k: v for k, v in request.dict().items() if v is not None}
            if not update_data:
                # Return current
                current_res = supabase.table("ledgers").select("*").eq("id", str(ledger_id)).execute()
                return LedgerResponse(**current_res.data[0])

            update_res = supabase.table("ledgers").update(update_data).eq("id", str(ledger_id)).execute()
            
            # 3. Keep customer/supplier names synced if they correspond to this ledger
            if request.name:
                supabase.table("customers").update({"name": request.name}).eq("ledger_id", str(ledger_id)).execute()
                supabase.table("suppliers").update({"name": request.name}).eq("ledger_id", str(ledger_id)).execute()

            return LedgerResponse(**update_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def delete_ledger(company_id: UUID, ledger_id: UUID):
        supabase = get_supabase()
        try:
            # 1. Verify ledger belongs to company and retrieve is_system status
            verify_res = supabase.table("ledgers").select("id", "is_system").eq("id", str(ledger_id)).eq("company_id", str(company_id)).execute()
            if not verify_res.data:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ledger not found.")

            if verify_res.data[0]["is_system"]:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="System ledgers (like 'Cash') cannot be deleted.")

            # 2. Delete
            supabase.table("ledgers").delete().eq("id", str(ledger_id)).execute()
            return {"status": "success", "message": "Ledger deleted successfully."}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
