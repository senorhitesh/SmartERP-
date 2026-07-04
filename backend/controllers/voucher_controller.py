from fastapi import HTTPException, status
from database.supabase_client import get_supabase
from schemas.voucher_schemas import VoucherCreateRequest, VoucherResponse
from typing import List
from uuid import UUID
from datetime import datetime

class VoucherController:
    @staticmethod
    def create_voucher(company_id: UUID, request: VoucherCreateRequest) -> dict:
        supabase = get_supabase()
        try:
            # 1. Start a transaction simulation or step-by-step insert
            # Insert root voucher entry
            voucher_entry = supabase.table("voucher_entries").insert({
                "company_id": str(company_id),
                "voucher_type": request.voucher_type,
                "voucher_number": request.voucher_number,
                "date": str(request.date),
                "narration": request.narration
            }).execute()

            if not voucher_entry.data:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to create voucher entry.")

            voucher_id = voucher_entry.data[0]["id"]
            
            # 2. Insert ledger transactions and update customer/supplier balances
            inserted_ledgers = []
            for entry in request.ledger_entries:
                ledg_tx = supabase.table("ledger_transactions").insert({
                    "voucher_entry_id": voucher_id,
                    "ledger_id": str(entry.ledger_id),
                    "amount": entry.amount,
                    "entry_type": entry.entry_type
                }).execute()
                
                if ledg_tx.data:
                    inserted_ledgers.append(ledg_tx.data[0])

                # Update outstanding balance for customers and suppliers associated with this ledger
                try:
                    # Check customer
                    cust_res = supabase.table("customers").select("id", "outstanding_balance").eq("ledger_id", str(entry.ledger_id)).execute()
                    if cust_res.data:
                        cust = cust_res.data[0]
                        # For customers: Debit increases outstanding balance, Credit decreases it
                        bal_diff = entry.amount if entry.entry_type == "Dr" else -entry.amount
                        new_bal = float(cust["outstanding_balance"]) + bal_diff
                        supabase.table("customers").update({"outstanding_balance": new_bal}).eq("id", cust["id"]).execute()

                    # Check supplier
                    supp_res = supabase.table("suppliers").select("id", "outstanding_balance").eq("ledger_id", str(entry.ledger_id)).execute()
                    if supp_res.data:
                        supp = supp_res.data[0]
                        # For suppliers: Credit increases outstanding balance, Debit decreases it
                        bal_diff = entry.amount if entry.entry_type == "Cr" else -entry.amount
                        new_bal = float(supp["outstanding_balance"]) + bal_diff
                        supabase.table("suppliers").update({"outstanding_balance": new_bal}).eq("id", supp["id"]).execute()
                except Exception as sync_err:
                    print(f"Warning: Failed to update customer/supplier balance: {sync_err}")

            # 3. Handle Inventory and Tax calculations if Sales or Purchase voucher
            inserted_inventory = []
            subtotal = 0.0
            cgst_total = 0.0
            sgst_total = 0.0
            igst_total = 0.0

            if request.inventory_entries and request.voucher_type in ["Sales", "Purchase"]:
                for inv_entry in request.inventory_entries:
                    # Look up item to find tax rate
                    item_res = supabase.table("stock_items").select("name", "quantity", "gst_percentage").eq("id", str(inv_entry.stock_item_id)).execute()
                    if not item_res.data:
                        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Stock item {inv_entry.stock_item_id} not found.")
                    
                    item = item_res.data[0]
                    gst_pct = float(item["gst_percentage"] or 0.00)

                    # Determine stock transaction direction (Sales reduces stock, Purchase adds stock)
                    tx_type = "OUT" if request.voucher_type == "Sales" else "IN"
                    
                    # Insert inventory transaction
                    inv_tx = supabase.table("inventory_transactions").insert({
                        "company_id": str(company_id),
                        "voucher_entry_id": voucher_id,
                        "stock_item_id": str(inv_entry.stock_item_id),
                        "transaction_type": tx_type,
                        "quantity": inv_entry.quantity,
                        "rate": inv_entry.rate,
                        "amount": inv_entry.amount
                    }).execute()

                    if inv_tx.data:
                        inserted_inventory.append(inv_tx.data[0])

                    # Update physical stock quantity
                    qty_diff = -inv_entry.quantity if tx_type == "OUT" else inv_entry.quantity
                    new_qty = float(item["quantity"]) + qty_diff
                    supabase.table("stock_items").update({"quantity": new_qty}).eq("id", str(inv_entry.stock_item_id)).execute()

                    # GST Calculations
                    tax_amount = inv_entry.amount * (gst_pct / 100.0)
                    subtotal += inv_entry.amount

                    # Split CGST & SGST (9% each for 18% GST) as default locally.
                    # In a real interstate system, IGST is used, but split CGST/SGST is standard intra-state.
                    cgst = tax_amount / 2
                    sgst = tax_amount / 2
                    cgst_total += cgst
                    sgst_total += sgst

                    # Insert GST record
                    if gst_pct > 0:
                        supabase.table("gst_records").insert({
                            "company_id": str(company_id),
                            "voucher_entry_id": voucher_id,
                            "gst_type": "CGST",
                            "taxable_value": inv_entry.amount,
                            "rate": gst_pct / 2,
                            "tax_amount": cgst
                        }).execute()
                        supabase.table("gst_records").insert({
                            "company_id": str(company_id),
                            "voucher_entry_id": voucher_id,
                            "gst_type": "SGST",
                            "taxable_value": inv_entry.amount,
                            "rate": gst_pct / 2,
                            "tax_amount": sgst
                        }).execute()

                # 4. If Sales voucher, create Invoice record automatically
                if request.voucher_type == "Sales":
                    # Look up customer id associated with the debit ledger transaction
                    customer_id = None
                    for entry in request.ledger_entries:
                        if entry.entry_type == "Dr":
                            cust_res = supabase.table("customers").select("id").eq("ledger_id", str(entry.ledger_id)).execute()
                            if cust_res.data:
                                customer_id = cust_res.data[0]["id"]
                                break

                    total_amount = subtotal + cgst_total + sgst_total
                    supabase.table("invoices").insert({
                        "company_id": str(company_id),
                        "voucher_entry_id": voucher_id,
                        "invoice_type": "GST",
                        "invoice_number": request.voucher_number,
                        "customer_id": customer_id,
                        "subtotal": subtotal,
                        "cgst_amount": cgst_total,
                        "sgst_amount": sgst_total,
                        "igst_amount": 0.00,
                        "total_amount": total_amount
                    }).execute()

            return {
                "id": voucher_id,
                "voucher_type": request.voucher_type,
                "voucher_number": request.voucher_number,
                "date": request.date,
                "message": "Voucher entry recorded successfully.",
                "ledger_transactions": inserted_ledgers,
                "inventory_transactions": inserted_inventory
            }

        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def list_vouchers(company_id: UUID, voucher_type: Optional[str] = None) -> List[dict]:
        supabase = get_supabase()
        try:
            query = supabase.table("voucher_entries").select("*, ledger_transactions(*), inventory_transactions(*)").eq("company_id", str(company_id))
            if voucher_type:
                query = query.eq("voucher_type", voucher_type)
            
            res = query.order("date", desc=True).execute()
            return res.data
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
