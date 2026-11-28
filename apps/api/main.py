from fastapi import FastAPI
from db import db

app = FastAPI(title="bizzPilot API")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/health/db")
async def health_db():
    await db.command("ping")
    return {"database": "ok"}