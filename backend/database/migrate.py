import os
import sys
from dotenv import load_dotenv

# Load env variables
load_dotenv()

# We need psycopg2 to connect directly to the Postgres database
try:
    import psycopg2
except ImportError:
    print("psycopg2-binary not found. Please install it using: pip install psycopg2-binary")
    sys.exit(1)

# Connection string
DB_URL = "postgresql://postgres.mcsyfmswnlklhnncdwfg:smarterpmanagment@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"

def run_migrations():
    print("Starting database migrations...")
    
    # Read the schema file
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    if not os.path.exists(schema_path):
        print(f"Error: schema.sql not found at {schema_path}")
        return
        
    with open(schema_path, "r") as f:
        schema_sql = f.read()
        
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(DB_URL)
        conn.autocommit = True
        cursor = conn.cursor()
        
        print("Connected to database. Executing schema...")
        cursor.execute(schema_sql)
        print("Schema created successfully!")
        
        cursor.close()
        conn.close()
        print("Database migration completed.")
        
    except Exception as e:
        print(f"Error during migration: {e}")
        sys.exit(1)

if __name__ == "__main__":
    run_migrations()
