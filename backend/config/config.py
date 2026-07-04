import os
from dotenv import load_dotenv

# Load .env file if it exists
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-key-change-me-in-production")

# Validation
if not SUPABASE_URL:
    print("WARNING: SUPABASE_URL environment variable is not set.")
if not SUPABASE_KEY:
    print("WARNING: SUPABASE_KEY environment variable is not set.")
