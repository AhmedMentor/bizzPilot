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

class TemplateOut(BaseModel):
    id: str
    type: str
    name: str
    description: str

class AgentCreate(BaseModel):
    template_id: str
    name: str = Field(min_length=2)
    system_prompt: str | None = None

class AgentOut(BaseModel):
    id: str
    org_id: str
    template_id: str
    type: str
    name: str
    system_prompt: str
    status: str