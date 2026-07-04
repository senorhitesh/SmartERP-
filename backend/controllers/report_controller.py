from fastapi import HTTPException, status
from database.supabase_client import get_supabase
from typing import List, Dict, Any
from uuid import UUID

class ReportController:
    @staticmethod
    def get_trial_balance(company_id: UUID) -> List[Dict[str, Any]]:
        supabase = get_supabase()
        try:
            # 1. Fetch all groups and ledgers
            groups_res = supabase.table("groups").select("id", "name", "nature").eq("company_id", str(company_id)).execute()
            ledgers_res = supabase.table("ledgers").select("*").eq("company_id", str(company_id)).execute()
            
            group_map = {g["id"]: g for g in groups_res.data}
            
            # 2. Fetch all ledger transactions in this company
            tx_res = supabase.table("ledger_transactions").select("*, voucher_entries!inner(company_id)").eq("voucher_entries.company_id", str(company_id)).execute()
            
            # Group transactions by ledger_id
            tx_map = {}
            for tx in tx_res.data:
                led_id = tx["ledger_id"]
                if led_id not in tx_map:
                    tx_map[led_id] = {"Dr": 0.0, "Cr": 0.0}
                tx_map[led_id][tx["entry_type"]] += float(tx["amount"])

            trial_balance = []
            for ledger in ledgers_res.data:
                led_id = ledger["id"]
                op_bal = float(ledger["opening_balance"] or 0.00)
                bal_type = ledger["balance_type"] or "Dr"
                
                # Sum transactions
                txs = tx_map.get(led_id, {"Dr": 0.0, "Cr": 0.0})
                dr_total = txs["Dr"]
                cr_total = txs["Cr"]

                # Calculate closing balance
                # If opening balance is Dr: Net = Op_bal + Dr_tx - Cr_tx
                # If opening balance is Cr: Net = Op_bal + Cr_tx - Dr_tx
                net_change = dr_total - cr_total
                
                if bal_type == "Dr":
                    closing_val = op_bal + net_change
                else:
                    closing_val = op_bal - net_change

                # Determine final balance type
                final_type = bal_type
                if closing_val < 0:
                    closing_val = abs(closing_val)
                    final_type = "Cr" if bal_type == "Dr" else "Dr"

                group = group_map.get(ledger["group_id"], {"name": "Primary", "nature": "Unknown"})

                trial_balance.append({
                    "ledger_id": ledger["id"],
                    "ledger_name": ledger["name"],
                    "group_name": group["name"],
                    "nature": group["nature"],
                    "opening_balance": op_bal,
                    "opening_balance_type": bal_type,
                    "debit_transactions": dr_total,
                    "credit_transactions": cr_total,
                    "closing_balance": closing_val,
                    "closing_balance_type": final_type
                })

            return trial_balance
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @staticmethod
    def get_stock_summary(company_id: UUID) -> List[Dict[str, Any]]:
        supabase = get_supabase()
        try:
            # 1. Fetch stock items
            items_res = supabase.table("stock_items").select("*, units(name)").eq("company_id", str(company_id)).execute()
            
            summary = []
            for item in items_res.data:
                qty = float(item["quantity"] or 0.00)
                rate = float(item["purchase_price"] or 0.00)
                sell_rate = float(item["selling_price"] or 0.00)
                unit_name = item.get("units", {}).get("name", "PCS") if item.get("units") else "PCS"

                summary.append({
                    "item_id": item["id"],
                    "item_name": item["name"],
                    "sku": item["sku"],
                    "hsn_code": item["hsn_code"],
                    "quantity": qty,
                    "unit": unit_name,
                    "purchase_rate": rate,
                    "selling_rate": sell_rate,
                    "valuation": qty * rate
                })
            return summary
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    @classmethod
    def get_profit_loss(cls, company_id: UUID) -> Dict[str, Any]:
        trial_balance = cls.get_trial_balance(company_id)
        
        # Group closing balances by group/nature to calculate P&L
        # Revenue: Income nature ledgers (like Sales, Direct/Indirect Incomes)
        # Expenses: Expense nature ledgers (like Purchases, Direct/Indirect Expenses)
        sales_total = 0.0
        purchase_total = 0.0
        other_income = 0.0
        other_expenses = 0.0

        for item in trial_balance:
            close_bal = item["closing_balance"]
            is_cr = item["closing_balance_type"] == "Cr"
            
            # Look up by group name or nature
            grp = item["group_name"].upper()
            nature = item["nature"]

            if "SALES" in grp:
                sales_total += close_bal if is_cr else -close_bal
            elif "PURCHASE" in grp:
                purchase_total += close_bal if not is_cr else -close_bal
            elif nature == "Income":
                other_income += close_bal if is_cr else -close_bal
            elif nature == "Expense":
                other_expenses += close_bal if not is_cr else -close_bal

        gross_profit = sales_total - purchase_total
        net_profit = gross_profit + other_income - other_expenses

        return {
            "sales": sales_total,
            "purchases": purchase_total,
            "gross_profit": gross_profit,
            "other_income": other_income,
            "other_expenses": other_expenses,
            "net_profit": net_profit
        }

    @classmethod
    def get_balance_sheet(cls, company_id: UUID) -> Dict[str, Any]:
        trial_balance = cls.get_trial_balance(company_id)
        pl = cls.get_profit_loss(company_id)
        stock_summary = cls.get_stock_summary(company_id)
        
        # Calculate total stock valuation
        closing_stock = sum(s["valuation"] for s in stock_summary)

        # Asset and Liability grouping
        liabilities_list = []
        assets_list = []

        total_liabilities = 0.0
        total_assets = 0.0

        for item in trial_balance:
            close_bal = item["closing_balance"]
            is_dr = item["closing_balance_type"] == "Dr"
            nature = item["nature"]
            
            if close_bal == 0:
                continue

            if nature == "Liability":
                # Credit is standard for liabilities
                val = close_bal if not is_dr else -close_bal
                liabilities_list.append({"name": item["ledger_name"], "amount": val})
                total_liabilities += val
            elif nature == "Asset":
                # Debit is standard for assets
                val = close_bal if is_dr else -close_bal
                assets_list.append({"name": item["ledger_name"], "amount": val})
                total_assets += val

        # Add closing stock to assets
        if closing_stock > 0:
            assets_list.append({"name": "Closing Stock", "amount": closing_stock})
            total_assets += closing_stock

        # Add Net Profit to liabilities (or subtract if net loss)
        net_profit = pl["net_profit"]
        liabilities_list.append({"name": "Profit & Loss A/c (Net Profit)", "amount": net_profit})
        total_liabilities += net_profit

        return {
            "liabilities": liabilities_list,
            "assets": assets_list,
            "total_liabilities": total_liabilities,
            "total_assets": total_assets,
            "net_profit": net_profit,
            "closing_stock": closing_stock
        }
