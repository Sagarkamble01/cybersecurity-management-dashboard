import re
from datetime import datetime
from typing import Dict, Literal

from pydantic import EmailStr, Field, field_validator

from app.schemas.common import StrictSchema

PASSWORD_COMPLEXITY_RE = re.compile(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{10,128}$")

RoleType = Literal["admin", "analyst", "viewer"]


class LoginRequest(StrictSchema):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RegisterRequest(StrictSchema):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, v: str) -> str:
        if not PASSWORD_COMPLEXITY_RE.match(v):
            raise ValueError(
                "Password must be 10-128 chars with uppercase, lowercase, digit, and special character"
            )
        return v


class ForgotPasswordRequest(StrictSchema):
    email: EmailStr


class UserOut(StrictSchema):
    id: str
    email: str
    full_name: str
    role: RoleType
    is_active: bool
    notification_prefs: Dict[str, bool]
    created_at: datetime


class AuthTokenResponse(StrictSchema):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut
