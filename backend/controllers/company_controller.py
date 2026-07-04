from fastapi import HTTPException, status
from database.supabase_client import get_supabase
from schemas.company_schemas import CompanyCreateRequest, CompanyUpdateRequest, CompanyResponse
from schemas.auth_schemas import UserResponse
from typing import List
from uuid import UUID

class CompanyController:
    @staticmethod
    def seed_company_defaults(supabase, company_id: str):
        try:
            # 1. Insert core groups
            liabilities_res = supabase.table("groups").insert({"company_id": company_id, "name": "Liabilities", "nature": "Liability"}).execute()
            assets_res = supabase.table("groups").insert({"company_id": company_id, "name": "Assets", "nature": "Asset"}).execute()
            income_res = supabase.table("groups").insert({"company_id": company_id, "name": "Income", "nature": "Income"}).execute()
            expenses_res = supabase.table("groups").insert({"company_id": company_id, "name": "Expenses", "nature": "Expense"}).execute()

            assets_id = assets_res.data[0]["id"]
            liabilities_id = liabilities_res.data[0]["id"]

            # 2. Insert sub-groups
            cash_group_res = supabase.table("groups").insert({"company_id": company_id, "name": "Cash-in-hand", "parent_group_id": assets_id, "nature": "Asset"}).execute()
            bank_group_res = supabase.table("groups").insert({"company_id": company_id, "name": "Bank Accounts", "parent_group_id": assets_id, "nature": "Asset"}).execute()
            supabase.table("groups").insert({"company_id": company_id, "name": "Sundry Debtors", "parent_group_id": assets_id, "nature": "Asset"}).execute()
            supabase.table("groups").insert({"company_id": company_id, "name": "Sundry Creditors", "parent_group_id": liabilities_id, "nature": "Liability"}).execute()

            cash_group_id = cash_group_res.data[0]["id"]

            # 3. Insert system Cash Ledger
            supabase.table("ledgers").insert({
                "company_id": company_id,
                "group_id": cash_group_id,
                "name": "Cash",
                "opening_balance": 0.00,
                "balance_type": "Dr",
                "is_system": True
            }).execute()
        except Exception as seed_err:
            print(f"Warning: Failed to seed defaults for company {company_id}: {seed_err}")

    @classmethod
    def create_company(cls, request: CompanyCreateRequest, current_user: UserResponse) -> CompanyResponse:
        supabase = get_supabase()
        
        # 1. Count user's companies
        try:
            companies_count_res = supabase.table("companies").select("id", count="exact").eq("owner_id", current_user.id).execute()
            if companies_count_res.count is not None and companies_count_res.count >= 5:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Each user account can manage up to 5 companies."
                )
        except HTTPException:
            raise
        except Exception as count_err:
            # Table count can sometimes fail on count="exact" in some client versions, fallback to len(data)
            try:
                companies_res = supabase.table("companies").select("id").eq("owner_id", current_user.id).execute()
                if len(companies_res.data) >= 5:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Each user account can manage up to 5 companies."
                    )
            except HTTPException:
                raise
            except Exception as e:
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Database count error: {str(e)}")

        # 2. Insert company
        try:
            insert_res = supabase.table("companies").insert({
                "name": request.name,
                "address": request.address,
                "gst_number": request.gst_number,
                "financial_year": request.financial_year,
                "contact_info": request.contact_info,
                "state": request.state,
                "owner_id": current_user.id
            }).execute()

            if not insert_res.data:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Failed to create company."
                )

            company_data = insert_res.data[0]
            
            # 3. Seed defaults
            cls.seed_company_defaults(supabase, company_data["id"])

            return CompanyResponse(**company_data)

        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def list_companies(current_user: UserResponse) -> List[CompanyResponse]:
        supabase = get_supabase()
        try:
            companies_res = supabase.table("companies").select("*").eq("owner_id", current_user.id).execute()
            return [CompanyResponse(**c) for c in companies_res.data]
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def get_company(company_id: UUID, current_user: UserResponse) -> CompanyResponse:
        supabase = get_supabase()
        try:
            company_res = supabase.table("companies").select("*").eq("id", str(company_id)).eq("owner_id", current_user.id).execute()
            if not company_res.data:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Company not found or you do not have permission to access it."
                )
            return CompanyResponse(**company_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def update_company(company_id: UUID, request: CompanyUpdateRequest, current_user: UserResponse) -> CompanyResponse:
        supabase = get_supabase()
        try:
            # Verify owner
            verify_res = supabase.table("companies").select("id").eq("id", str(company_id)).eq("owner_id", current_user.id).execute()
            if not verify_res.data:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Company not found or you do not have permission to modify it."
                )

            # Filter out None/unset values
            update_data = {k: v for k, v in request.dict().items() if v is not None}
            if not update_data:
                # Nothing to update, return current
                company_res = supabase.table("companies").select("*").eq("id", str(company_id)).execute()
                return CompanyResponse(**company_res.data[0])

            update_res = supabase.table("companies").update(update_data).eq("id", str(company_id)).execute()
            return CompanyResponse(**update_res.data[0])
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def delete_company(company_id: UUID, current_user: UserResponse):
        supabase = get_supabase()
        try:
            # Verify owner
            verify_res = supabase.table("companies").select("id").eq("id", str(company_id)).eq("owner_id", current_user.id).execute()
            if not verify_res.data:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Company not found or you do not have permission to delete it."
                )

            supabase.table("companies").delete().eq("id", str(company_id)).execute()
            return {"status": "success", "message": "Company deleted successfully."}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
