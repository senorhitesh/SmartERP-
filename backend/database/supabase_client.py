from supabase import create_client, Client
from config.config import SUPABASE_URL, SUPABASE_KEY

# Initialize supabase client
supabase_client: Client = None

if SUPABASE_URL and SUPABASE_KEY:
    try:
        supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
    except Exception as e:
        print(f"Error initializing Supabase client: {e}")
else:
    print("Supabase client not initialized: SUPABASE_URL or SUPABASE_KEY is missing.")

def get_supabase() -> Client:
    if supabase_client is None:
        raise ValueError("Supabase client is not initialized. Check your environment variables.")
    return supabase_client
