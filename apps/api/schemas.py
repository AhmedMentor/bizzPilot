from datetime import datetime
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

class RunCreate(BaseModel):
    input: str = Field(min_length=1)

class RunOut(BaseModel):
    id: str
    org_id: str
    agent_id: str
    input: str
    output: str | None = None
    status: str
    retries: int
    input_tokens: int
    output_tokens: int
    cost: float
    error: str | None = None
    created_at: datetime | None = None
    finished_at: datetime | None = None
    started_at: datetime | None = None
    image_url: str | None = None