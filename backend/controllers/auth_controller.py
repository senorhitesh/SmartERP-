from fastapi import HTTPException, status
from database.supabase_client import get_supabase
from schemas.auth_schemas import UserRegisterRequest, UserLoginRequest, TokenResponse, UserResponse

class AuthController:
    @staticmethod
    def register(request: UserRegisterRequest):
        supabase = get_supabase()
        try:
            # Register user in Supabase Auth
            auth_response = supabase.auth.sign_up({
                "email": request.email,
                "password": request.password,
                "options": {
                    "data": {
                        "name": request.name
                    }
                }
            })
            
            if not auth_response.user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Registration failed. Please try again."
                )

            # Insert profile into public.users table if it exists
            # We wrap this in a try-except so it doesn't break if table doesn't exist yet
            try:
                supabase.table("users").upsert({
                    "id": auth_response.user.id,
                    "email": auth_response.user.email,
                    "name": request.name
                }).execute()
            except Exception as db_err:
                # Log the error but don't fail registration
                print(f"Failed to upsert to public.users table: {db_err}")

            return {
                "message": "Registration successful. Please check your email for confirmation (if enabled).",
                "user": {
                    "id": auth_response.user.id,
                    "email": auth_response.user.email,
                    "name": request.name
                }
            }

        except Exception as e:
            # Handle Supabase Auth specific error messages
            detail_msg = str(e)
            if "already registered" in detail_msg.lower():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="An account with this email already exists."
                )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=detail_msg
            )

    @staticmethod
    def login(request: UserLoginRequest) -> TokenResponse:
        supabase = get_supabase()
        try:
            # Authenticate user in Supabase Auth
            auth_response = supabase.auth.sign_in_with_password({
                "email": request.email,
                "password": request.password
            })

            if not auth_response.session:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid email or password."
                )

            user_metadata = auth_response.user.user_metadata if auth_response.user else {}
            user_name = user_metadata.get("name", "")

            # Sync user profile to public.users table on login just in case
            try:
                supabase.table("users").upsert({
                    "id": auth_response.user.id,
                    "email": auth_response.user.email,
                    "name": user_name
                }).execute()
            except Exception as db_err:
                print(f"Failed to sync user to public.users table on login: {db_err}")

            return TokenResponse(
                access_token=auth_response.session.access_token,
                refresh_token=auth_response.session.refresh_token,
                token_type="bearer",
                user={
                    "id": auth_response.user.id,
                    "email": auth_response.user.email,
                    "name": user_name
                }
            )

        except Exception as e:
            detail_msg = str(e)
            if "invalid login credentials" in detail_msg.lower():
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid email or password."
                )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=detail_msg
            )
