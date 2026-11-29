from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, status
from db import db
from deps import get_current_user, require_org_admin
from schemas import TemplateOut, AgentCreate, AgentOut

router = APIRouter(tags=["agents"])

def to_agent_out(a: dict) -> AgentOut:
    return AgentOut(
        id=str(a["_id"]), org_id=str(a["org_id"]), template_id=str(a["template_id"]),
        type=a["type"], name=a["name"], system_prompt=a["system_prompt"], status=a["status"],
    )

def parse_id(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except InvalidId:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")

@router.get("/templates", response_model=list[TemplateOut])
async def list_templates(user: dict = Depends(get_current_user)):
    docs = await db.agent_templates.find().to_list(100)
    return [TemplateOut(id=str(d["_id"]), type=d["type"], name=d["name"],
                        description=d["description"]) for d in docs]

@router.post("/agents", response_model=AgentOut, status_code=201)
async def create_agent(data: AgentCreate, user: dict = Depends(require_org_admin)):
    template = await db.agent_templates.find_one({"_id": parse_id(data.template_id)})
    if not template:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Template not found")
    agent = {
        "org_id": user["org_id"], "template_id": template["_id"], "type": template["type"],
        "name": data.name, "system_prompt": data.system_prompt or template["default_prompt"],
        "status": "active", "created_at": datetime.now(timezone.utc),
    }
    result = await db.agents.insert_one(agent)
    agent["_id"] = result.inserted_id
    return to_agent_out(agent)

@router.get("/agents", response_model=list[AgentOut])
async def list_agents(user: dict = Depends(get_current_user)):
    docs = await db.agents.find({"org_id": user["org_id"]}).to_list(200)
    return [to_agent_out(d) for d in docs]

@router.get("/agents/{agent_id}", response_model=AgentOut)
async def get_agent(agent_id: str, user: dict = Depends(get_current_user)):
    agent = await db.agents.find_one({"_id": parse_id(agent_id), "org_id": user["org_id"]})
    if not agent:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Agent not found")
    return to_agent_out(agent)