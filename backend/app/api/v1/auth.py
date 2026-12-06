from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_client_ip, get_current_user, verify_csrf_token
from app.core.config import get_settings
from app.core.logging import get_logger
from app.core.rate_limit import rate_limit_dependency
from app.core.security import generate_csrf_token
from app.db.session import get_db
from app.models import User
from app.schemas.auth import (
    AuthTokenResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    UserOut,
)
from app.schemas.common import MessageResponse
from app.services.auth_service import (
    authenticate_user,
    register_user,
    revoke_refresh_token,
    rotate_refresh_token,
)

logger = get_logger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookies(response: Response, refresh_token: str) -> str:
    settings = get_settings()
    csrf_token = generate_csrf_token()
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=max_age,
        path=f"{settings.API_V1_PREFIX}/auth",
    )
    response.set_cookie(
        key=settings.CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=max_age,
        path="/",
    )
    return csrf_token


def _clear_auth_cookies(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(key=settings.REFRESH_COOKIE_NAME, path=f"{settings.API_V1_PREFIX}/auth")
    response.delete_cookie(key=settings.CSRF_COOKIE_NAME, path="/")


@router.get("/csrf", response_model=dict)
async def issue_csrf_cookie(response: Response) -> dict:
    settings = get_settings()
    csrf = generate_csrf_token()
    response.set_cookie(
        key=settings.CSRF_COOKIE_NAME,
        value=csrf,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=3600,
        path="/",
    )
    return {"csrf_token": csrf}


@router.post(
    "/register",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_dependency("register"))],
)
async def register(
    payload: RegisterRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    user = await register_user(db, payload, get_client_ip(request))
    return UserOut.model_validate(user)


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    dependencies=[Depends(rate_limit_dependency("login"))],
)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthTokenResponse:
    settings = get_settings()
    user, access_token, refresh_token = await authenticate_user(db, payload, get_client_ip(request))
    _set_auth_cookies(response, refresh_token)
    return AuthTokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/refresh", response_model=AuthTokenResponse)
async def refresh_session(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthTokenResponse:
    verify_csrf_token(request)
    settings = get_settings()
    raw_refresh = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if not raw_refresh:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh session.",
        )
    user, access_token, new_refresh = await rotate_refresh_token(db, raw_refresh)
    _set_auth_cookies(response, new_refresh)
    return AuthTokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/logout", response_model=MessageResponse)
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> MessageResponse:
    verify_csrf_token(request)
    settings = get_settings()
    raw_refresh = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    await revoke_refresh_token(db, raw_refresh)
    _clear_auth_cookies(response)
    return MessageResponse(message="Signed out securely.")


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    dependencies=[Depends(rate_limit_dependency("forgot_password"))],
)
async def forgot_password(payload: ForgotPasswordRequest, request: Request) -> MessageResponse:
    logger.info(
        "Password reset requested",
        extra={"extra_data": {"email": payload.email, "ip": get_client_ip(request)}},
    )
    # Generic response regardless of account existence to prevent user enumeration
    return MessageResponse(
        message="If an account matches that address, password recovery instructions have been dispatched."
    )


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)
