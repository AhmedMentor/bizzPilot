from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field
from db import db
from jobs import enqueue_run, redis_client
from routers.agents import parse_id

router = APIRouter(prefix="/widget", tags=["widget"])

class WidgetMessage(BaseModel):
    message: str = Field(min_length=1, max_length=1000)

async def check_rate_limit(visitor: str, agent_id: str, limit: int = 20) -> None:
    key = f"ratelimit:{agent_id}:{visitor}"
    count = await redis_client.incr(key)
    if count == 1:
        await redis_client.expire(key, 60)
    if count > limit:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many messages. Please wait a minute.")

@router.post("/{agent_id}/message", status_code=202)
async def send_message(agent_id: str, data: WidgetMessage, request: Request):
    agent = await db.agents.find_one({"_id": parse_id(agent_id), "status": "active"})
    if not agent:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Agent not found")
    visitor = request.client.host if request.client else "unknown"
    await check_rate_limit(visitor, agent_id)
    run = {
        "org_id": agent["org_id"], "agent_id": agent["_id"], "triggered_by": "widget",
        "input": data.message, "output": None, "status": "queued", "retries": 0,
        "input_tokens": 0, "output_tokens": 0, "cost": 0.0, "error": None,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.runs.insert_one(run)
    await enqueue_run(str(result.inserted_id))
    return {"run_id": str(result.inserted_id)}

@router.get("/{agent_id}/runs/{run_id}")
async def get_message(agent_id: str, run_id: str):
    run = await db.runs.find_one(
        {"_id": parse_id(run_id), "agent_id": parse_id(agent_id), "triggered_by": "widget"}
    )
    if not run:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")
    return {"status": run["status"], "output": run.get("output")}