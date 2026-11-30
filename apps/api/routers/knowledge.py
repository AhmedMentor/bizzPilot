from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from db import db
from deps import require_org_admin, get_current_user
from embeddings import embed
from rag import chunk_text
from routers.agents import parse_id

router = APIRouter(tags=["knowledge"])

async def get_agent_or_404(agent_id: str, user: dict) -> dict:
    agent = await db.agents.find_one({"_id": parse_id(agent_id), "org_id": user["org_id"]})
    if not agent:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Agent not found")
    return agent

@router.post("/agents/{agent_id}/documents", status_code=201)
async def upload_document(
    agent_id: str,
    file: UploadFile = File(...),
    user: dict = Depends(require_org_admin),
):
    agent = await get_agent_or_404(agent_id, user)
    raw = await file.read()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(400, "Only plain text (.txt) files are supported for now")
    chunks = chunk_text(text)
    if not chunks:
        raise HTTPException(400, "The file is empty")
    vectors = await embed(chunks, "RETRIEVAL_DOCUMENT")
    doc = await db.knowledge_documents.insert_one({
        "org_id": user["org_id"], "agent_id": agent["_id"],
        "filename": file.filename, "chunk_count": len(chunks),
        "created_at": datetime.now(timezone.utc),
    })
    await db.document_chunks.insert_many([
        {"org_id": user["org_id"], "agent_id": agent["_id"],
         "document_id": doc.inserted_id, "text": c, "embedding": v}
        for c, v in zip(chunks, vectors)
    ])
    return {"id": str(doc.inserted_id), "filename": file.filename, "chunks": len(chunks)}

@router.get("/agents/{agent_id}/documents")
async def list_documents(agent_id: str, user: dict = Depends(get_current_user)):
    agent = await get_agent_or_404(agent_id, user)
    docs = await db.knowledge_documents.find(
        {"org_id": user["org_id"], "agent_id": agent["_id"]}
    ).to_list(200)
    return [{"id": str(d["_id"]), "filename": d["filename"], "chunks": d["chunk_count"]} for d in docs]