from pydantic import BaseModel, EmailStr, Field

class RegisterIn(BaseModel):
    org_name: str = Field(min_length=2)
    name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=8)

class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    org_id: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"