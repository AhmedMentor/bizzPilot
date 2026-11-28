from contextlib import asynccontextmanager
from fastapi import FastAPI
from db import db
from routers import auth

@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.users.create_index("email", unique=True)
    yield

app = FastAPI(title="bizzPilot API", lifespan=lifespan)
app.include_router(auth.router)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/health/db")
async def health_db():
    await db.command("ping")
    return {"database": "ok"}