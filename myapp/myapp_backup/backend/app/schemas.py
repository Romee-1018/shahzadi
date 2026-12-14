from datetime import datetime
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, TypeAdapter, ValidationError, ValidationInfo, field_validator
from typing import Annotated


Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]
ResetCode = Annotated[str, StringConstraints(pattern=r"^\d{6}$")]
EMAIL_ADAPTER = TypeAdapter(EmailStr)


def validate_email_input(value: object) -> object:
    if not isinstance(value, str) or re.search(r"\s", value):
        raise ValueError("Please enter a valid email address.")
    try:
        EMAIL_ADAPTER.validate_python(value)
    except ValidationError as error:
        raise ValueError("Please enter a valid email address.") from error
    return value


class SignupRequest(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    email: EmailStr
    password: Password
    doctor_id: Annotated[str | None, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)] = None

    @field_validator("email", mode="before")
    @classmethod
    def validate_signup_email(cls, value: object) -> object:
        return validate_email_input(value)


class LoginRequest(BaseModel):
    identifier_type: Literal["email", "doctor_id"] = "email"
    identifier: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]

    @field_validator("identifier", mode="before")
    @classmethod
    def validate_login_email(cls, value: object, info: ValidationInfo) -> object:
        if info.data.get("identifier_type", "email") == "email":
            return validate_email_input(value)
        return value


class GoogleLoginRequest(BaseModel):
    id_token: Annotated[str, StringConstraints(min_length=1, max_length=8192)]


class ForgotPasswordRequest(BaseModel):
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def validate_reset_email(cls, value: object) -> object:
        return validate_email_input(value)


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: ResetCode
    new_password: Password

    @field_validator("email", mode="before")
    @classmethod
    def validate_password_reset_email(cls, value: object) -> object:
        return validate_email_input(value)


class MessageResponse(BaseModel):
    message: str


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    avatar_url: str | None = None
    doctor_id: str | None
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ScanResponse(BaseModel):
    id: int
    diagnosis: str
    risk: str
    confidence: float = Field(ge=0, le=100)
    mode: str
    disclaimer: str
    created_at: datetime
