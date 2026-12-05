from contextlib import asynccontextmanager
from fastapi import FastAPI
from db import db
from routers import auth, agents, runs, knowledge, widget
from seed import seed_templates
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.users.create_index("email", unique=True)
    await seed_templates()
    yield

app = FastAPI(title="bizzPilot API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(agents.router)
app.include_router(runs.router)
app.include_router(knowledge.router)
app.include_router(widget.router)
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/health/db")
async def health_db():
    await db.command("ping")
    return {"database": "ok"}