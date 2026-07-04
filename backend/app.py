import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import auth_routes, company_routes, ledger_routes, inventory_routes, voucher_routes, report_routes

app = FastAPI(
    title="SmartERP API",
    description="Backend API for SmartERP - Billing, Inventory, Accounting, GST & Business Management Platform",
    version="1.0.0"
)

# Configure CORS
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    # Add production frontend URL here when deployed
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(company_routes.router)
app.include_router(ledger_routes.router)
app.include_router(inventory_routes.router)
app.include_router(voucher_routes.router)
app.include_router(report_routes.router)




@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "SmartERP API Backend",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    # Allow port overriding via environment variable
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=True)
