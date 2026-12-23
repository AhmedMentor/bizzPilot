from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from db import db
from deps import get_current_user
from jobs import enqueue_run
from routers.agents import parse_id
from schemas import RunCreate, RunOut
from pathlib import Path
from images import generate_image

IMAGE_DIR = Path(__file__).resolve().parent.parent / "static" / "images"

router = APIRouter(tags=["runs"])

def to_run_out(r: dict) -> RunOut:
    return RunOut(
        id=str(r["_id"]), org_id=str(r["org_id"]), agent_id=str(r["agent_id"]),
        input=r["input"], output=r.get("output"), status=r["status"],
        retries=r.get("retries", 0), input_tokens=r.get("input_tokens", 0),
        output_tokens=r.get("output_tokens", 0), cost=r.get("cost", 0.0),
        error=r.get("error"),
        created_at=r.get("created_at"),
        finished_at=r.get("finished_at"),
        started_at=r.get("started_at"),
        image_url=r.get("image_url"),
    )

@router.post("/agents/{agent_id}/run", response_model=RunOut, status_code=202)
async def run_agent(agent_id: str, data: RunCreate, user: dict = Depends(get_current_user)):
    agent = await db.agents.find_one({"_id": parse_id(agent_id), "org_id": user["org_id"]})
    if not agent:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Agent not found")
    run = {
        "org_id": user["org_id"], "agent_id": agent["_id"], "triggered_by": user["_id"],
        "input": data.input, "output": None, "status": "queued", "retries": 0,
        "input_tokens": 0, "output_tokens": 0, "cost": 0.0, "error": None,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.runs.insert_one(run)
    run["_id"] = result.inserted_id
    await enqueue_run(str(result.inserted_id))
    return to_run_out(run)

@router.get("/runs", response_model=list[RunOut])
async def list_runs(agent_id: str | None = None, user: dict = Depends(get_current_user)):
    query = {"org_id": user["org_id"]}
    if agent_id:
        query["agent_id"] = parse_id(agent_id)
    docs = await db.runs.find(query).sort("created_at", -1).to_list(100)
    return [to_run_out(d) for d in docs]

@router.get("/runs/{run_id}", response_model=RunOut)
async def get_run(run_id: str, user: dict = Depends(get_current_user)):
    run = await db.runs.find_one({"_id": parse_id(run_id), "org_id": user["org_id"]})
    if not run:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Run not found")
    return to_run_out(run)

@router.get("/runs/{run_id}/logs")
async def get_run_logs(run_id: str, user: dict = Depends(get_current_user)):
    run = await db.runs.find_one({"_id": parse_id(run_id), "org_id": user["org_id"]})
    if not run:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Run not found")
    docs = await db.run_logs.find({"run_id": run["_id"]}).sort("timestamp", 1).to_list(200)
    return [{"level": d["level"], "message": d["message"], "timestamp": d["timestamp"]} for d in docs]

def extract_image_idea(output: str) -> str:
    for line in output.splitlines():
        if line.strip().upper().startswith("IMAGE IDEA:"):
            return line.split(":", 1)[1].strip()
    lines = output.strip().splitlines()
    return lines[0] if lines else ""

@router.post("/runs/{run_id}/image")
async def create_run_image(run_id: str, user: dict = Depends(get_current_user)):
    run = await db.runs.find_one({"_id": parse_id(run_id), "org_id": user["org_id"]})
    if not run:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Run not found")
    if run["status"] != "done" or not run.get("output"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This run has no output yet")
    idea = extract_image_idea(run["output"])
    if not idea:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No image idea found")
    prompt = f"{idea}. Professional marketing photo, clean composition, no text."
    try:
        image = await generate_image(prompt)
    except Exception as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc))
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    (IMAGE_DIR / f"{run_id}.jpg").write_bytes(image)
    url = f"/static/images/{run_id}.jpg"
    await db.runs.update_one({"_id": run["_id"]}, {"$set": {"image_url": url}})
    return {"image_url": url}