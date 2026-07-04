-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users table (Synced with Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY,
    email VARCHAR UNIQUE NOT NULL,
    name VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Companies table
CREATE TABLE IF NOT EXISTS public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR NOT NULL,
    address TEXT,
    gst_number VARCHAR,
    financial_year VARCHAR NOT NULL, -- e.g., "2026-2027"
    contact_info VARCHAR,
    state VARCHAR,
    owner_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Groups (Accounting Groups)
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    parent_group_id UUID REFERENCES public.groups(id) ON DELETE SET NULL,
    nature VARCHAR, -- Asset, Liability, Income, Expense
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 4. Ledgers (Accounts under groups)
CREATE TABLE IF NOT EXISTS public.ledgers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    group_id UUID REFERENCES public.groups(id) ON DELETE RESTRICT,
    name VARCHAR NOT NULL,
    opening_balance DECIMAL(15, 2) DEFAULT 0.00,
    balance_type VARCHAR DEFAULT 'Dr', -- Dr or Cr
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 5. Stock Groups
CREATE TABLE IF NOT EXISTS public.stock_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 6. Units
CREATE TABLE IF NOT EXISTS public.units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL, -- e.g., PCS, KG, LTR, BOX
    description VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 7. Stock Items
CREATE TABLE IF NOT EXISTS public.stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    group_id UUID REFERENCES public.stock_groups(id) ON DELETE SET NULL,
    unit_id UUID REFERENCES public.units(id) ON DELETE RESTRICT,
    name VARCHAR NOT NULL,
    sku VARCHAR,
    hsn_code VARCHAR,
    purchase_price DECIMAL(15, 2) DEFAULT 0.00,
    selling_price DECIMAL(15, 2) DEFAULT 0.00,
    quantity DECIMAL(15, 2) DEFAULT 0.00,
    gst_percentage DECIMAL(5, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (company_id, name)
);

-- 8. Customers
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    ledger_id UUID REFERENCES public.ledgers(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    gst_number VARCHAR,
    mobile VARCHAR,
    address TEXT,
    outstanding_balance DECIMAL(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. Suppliers
CREATE TABLE IF NOT EXISTS public.suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    ledger_id UUID REFERENCES public.ledgers(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    gst_number VARCHAR,
    mobile VARCHAR,
    address TEXT,
    outstanding_balance DECIMAL(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10. Voucher Entries
CREATE TABLE IF NOT EXISTS public.voucher_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    voucher_type VARCHAR NOT NULL, -- Contra, Payment, Receipt, Journal, Purchase, Sales, CreditNote, DebitNote
    voucher_number VARCHAR NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    narration TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. Ledger Transactions
CREATE TABLE IF NOT EXISTS public.ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_entry_id UUID REFERENCES public.voucher_entries(id) ON DELETE CASCADE,
    ledger_id UUID REFERENCES public.ledgers(id) ON DELETE RESTRICT,
    amount DECIMAL(15, 2) NOT NULL,
    entry_type VARCHAR NOT NULL -- Dr or Cr
);

-- 12. Inventory Transactions
CREATE TABLE IF NOT EXISTS public.inventory_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    voucher_entry_id UUID REFERENCES public.voucher_entries(id) ON DELETE CASCADE,
    stock_item_id UUID REFERENCES public.stock_items(id) ON DELETE RESTRICT,
    transaction_type VARCHAR NOT NULL, -- IN, OUT, ADJUST, TRANSFER
    quantity DECIMAL(15, 2) NOT NULL,
    rate DECIMAL(15, 2) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 13. Invoices
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    voucher_entry_id UUID REFERENCES public.voucher_entries(id) ON DELETE CASCADE,
    invoice_type VARCHAR NOT NULL, -- GST, Proforma, Estimate, Quotation
    invoice_number VARCHAR NOT NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    subtotal DECIMAL(15, 2) NOT NULL,
    cgst_amount DECIMAL(15, 2) DEFAULT 0.00,
    sgst_amount DECIMAL(15, 2) DEFAULT 0.00,
    igst_amount DECIMAL(15, 2) DEFAULT 0.00,
    total_amount DECIMAL(15, 2) NOT NULL,
    pdf_path VARCHAR,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 14. GST Records
CREATE TABLE IF NOT EXISTS public.gst_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    voucher_entry_id UUID REFERENCES public.voucher_entries(id) ON DELETE CASCADE,
    gst_type VARCHAR NOT NULL, -- CGST, SGST, IGST
    taxable_value DECIMAL(15, 2) NOT NULL,
    rate DECIMAL(5, 2) NOT NULL,
    tax_amount DECIMAL(15, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 15. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action VARCHAR NOT NULL,
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
