from fastapi import APIRouter, Depends, status
from schemas.auth_schemas import UserRegisterRequest, UserLoginRequest, TokenResponse, UserResponse
from controllers.auth_controller import AuthController
from auth.auth_handler import get_current_user

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(request: UserRegisterRequest):
    return AuthController.register(request)

@router.post("/login", response_model=TokenResponse)
def login_user(request: UserLoginRequest):
    return AuthController.login(request)

@router.get("/me", response_model=UserResponse)
def get_me(current_user: UserResponse = Depends(get_current_user)):
    return current_user
