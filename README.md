# SmartERP

**SmartERP** is a cloud-based Billing, Inventory, Accounting, GST, and Business Management Platform inspired by TallyPrime and developed using modern Python and web technologies. The platform is designed to allow accountants and operators to perform all invoicing, ledger tracking, inventory valuation, and financial reporting operations **without requiring a mouse** using standard accounting hotkeys.

---

## 🚀 Key Features

### 1. User Authentication
* Secure JWT Authentication integrated with **Supabase Auth**.
* Minimalist login/registration screen equipped with keyboard forms.

### 2. Multi-Company Management
* Manage up to **5 companies** per user account.
* Create, Alter, and Delete company settings (GST number, financial year, address, state).
* **Auto-Seeding**: Automatically seeds default accounting groups (Assets, Liabilities, Income, Expenses, Cash-in-hand, Bank Accounts, Sundry Debtors, Sundry Creditors) and a system **Cash Ledger** upon company creation.

### 3. Masters Management
* **Ledgers & Groups**: Manage customer, supplier, expense, bank, and cash ledgers.
* **Customer & Supplier Auto-Sync**: Creating a ledger under "Sundry Debtors" or "Sundry Creditors" automatically creates customer/supplier profiles.
* **Inventory Masters**: Create and manage Stock Groups, Units of Measure (e.g. PCS, KG, LTR, BOX), and Stock Items (stores SKU, HSN, buy/sell rates, starting stock, and GST rate).

### 4. Transactions (Voucher Entries)
* **Payment Voucher (F5)**: Cash/Bank payments to suppliers or expenses.
* **Receipt Voucher (F6)**: Records incoming payments from customers or other incomes.
* **Sales Voucher / Invoice (F8)**: Customer billing with automatic subtotal, SGST/CGST calculations, and stock deductions.
* **Purchase Voucher (F9)**: Supplier entry with automatic buy cost recording and stock increments.
* **Balance Synchronization**: All voucher entries dynamically update ledger transaction histories, customer/supplier outstanding balances, and stock inventory levels.

### 5. Reporting Engine
* **Trial Balance**: Aligns all ledger closing balances with double-entry check verification.
* **Profit & Loss**: Dynamic calculation of gross profit (Sales minus Purchases) and net profit (incorporating other indirect incomes/expenses).
* **Balance Sheet**: Displays Assets (Fixed/Current, Closing Stock) and Liabilities (Capital, Loans, Current, Net Profit) with verification that both sides balance.
* **Stock Summary**: Real-time inventory count and valuation using the FIFO/average buy cost method.

---

## ⌨️ Keyboard Shortcuts Cheat Sheet

Optimized for high-speed, mouse-free execution.

| Shortcut | Description |
| :--- | :--- |
| **Arrow Up / Down** | Navigate lists and menus |
| **Enter** | Select / Go to next input field / Accept form |
| **Escape** | Previous screen / Cancel form |
| **F1** | Select Active Company |
| **F5** | Open Payment Voucher |
| **F6** | Open Receipt Voucher |
| **F8** | Open Sales Voucher |
| **F9** | Open Purchase Voucher |
| **Alt + C** | Create Company (on selection screen) |
| **Alt + A** | Alter Company / Ledger (on lists) |
| **Alt + D** | Delete Company / Ledger (on lists) |
| **Alt + L** | Direct create ledger |
| **Alt + S** | Direct create stock item |
| **Alt + U** | Direct create unit of measure |
| **Alt + B** | Open Balance Sheet |
| **Alt + P** | Open Profit & Loss A/c |
| **Alt + T** | Open Trial Balance |
| **Alt + R** | Open Stock Summary |
| **Ctrl + Q** | Log out of system |

---

## 🛠️ Installation & Setup

### Prerequisites
* **Python** 3.10+
* **Node.js** v18+
* **Supabase** Project (PostgreSQL Database)

---

### Backend Setup (FastAPI)

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   # Create
   python -m venv .venv

   # Activate (Windows)
   .venv\Scripts\activate

   # Activate (Mac/Linux)
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   pip install psycopg2-binary
   ```
4. Create a `.env` configuration file in the `backend/` folder:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your-anon-key
   PORT=8000
   ```
5. Run database migrations to construct the tables:
   ```bash
   python database/migrate.py
   ```
6. Start the FastAPI development server:
   ```bash
   python app.py
   ```
   The backend API documentation will be available at `http://localhost:8000/docs`.

---

### Frontend Setup (Next.js)

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Create a `.env.local` configuration file in the `frontend/` folder:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```
4. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

---

## 📂 Project Architecture

```
SmartERP-/
├── backend/
│   ├── app.py                     # Entry point (Uvicorn / FastAPI app)
│   ├── requirements.txt           # Python packages
│   ├── config/                    # Configuration settings (.env parser)
│   ├── database/                  # Supabase clients and migrations
│   ├── routes/                    # API Router definitions
│   ├── controllers/               # Business logic and query controllers
│   ├── schemas/                   # Pydantic request/response models
│   ├── auth/                      # JWT validation and authorization helpers
│   ├── models/, middleware/, utils/
│   └── accounting/, inventory/, gst/, reports/
│
└── frontend/
    ├── src/
    │   ├── app/                   # App Router pages (login, company, gateway, vouchers, reports)
    │   ├── components/            # Shared UI components
    │   ├── hooks/                 # Form keyboard navigation handlers
    │   └── lib/                   # API helper client
    ├── tailwind.config.ts         # Styles configuration
    └── package.json               # Node packages
```
