import asyncio
from datetime import datetime, timezone
from bson import ObjectId
from db import db
from jobs import redis_client, QUEUE_NAME
from llm import generate
from rag import retrieve
from config import settings

MAX_RETRIES = 3
GREETINGS = {"hi", "hello", "hey", "salam", "assalamualaikum",
             "good morning", "good afternoon", "good evening"}
# Illustrative prices in dollars per million tokens (real prices come from a config table later)
INPUT_PRICE = 0.15
OUTPUT_PRICE = 0.60

async def log(run_id, message, level="info"):
    await db.run_logs.insert_one(
        {"run_id": run_id, "message": message, "level": level,
         "timestamp": datetime.now(timezone.utc)}
    )


async def run_marketing(agent: dict, run: dict) -> dict:
    passages = await retrieve(run["org_id"], agent["_id"], run["input"])
    brand = "\n".join(passages[:2]) if passages else ""
    system = agent.get("system_prompt") or "You are a marketing specialist."
    prompt = (
        (f"Brand information:\n{brand}\n\n" if brand else "")
        + f"Task: {run['input']}\n\n"
        "Write only the finished post: a catchy headline, 2 or 3 short sentences, "
        "a call to action such as Shop now or Visit us today, and 3 hashtags. "
        "Then on a new last line write IMAGE IDEA: followed by one sentence "
        "describing a photo that fits this post. "
        "Do not use quotation marks. Do not explain anything."
    )
    return await generate(system, prompt, max_tokens=250, temperature=0.7,
                          model=settings.marketing_model)

async def execute_agent(agent: dict, run: dict) -> dict:
    if agent.get("type") == "marketing":
        return await run_marketing(agent, run)
    if run["input"].strip().lower().strip("!.? ") in GREETINGS:
        return {"output": "Hello! How can I help you today?",
                "input_tokens": 0, "output_tokens": 0}
    passages = await retrieve(run["org_id"], agent["_id"], run["input"])
    context = "\n\n".join(passages) if passages else "No information found."
    system = (
        "You are a friendly support assistant for a food shop. "
        "Reply in 1-2 short sentences. Do not start with Hello. "
        "Answer only from the company information given."
    )
    prompt = (
        f"Company information:\n{context}\n\n"
        f"Customer question: {run['input']}\n\n"
        "Answer using the company information above. Include exact prices and times. "
        "If it does not contain the answer, say you don't have that information "
        "and suggest contacting support."
    )
    return await generate(system, prompt)

async def process(run_id: str):
    oid = ObjectId(run_id)
    run = await db.runs.find_one({"_id": oid})
    if not run:
        return
    agent = await db.agents.find_one({"_id": run["agent_id"], "org_id": run["org_id"]})
    await db.runs.update_one({"_id": oid}, {"$set": {"started_at": datetime.now(timezone.utc)}})
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            await db.runs.update_one(
                {"_id": oid}, {"$set": {"status": "running", "retries": attempt - 1}}
            )
            await log(oid, f"Attempt {attempt}: started")
            result = await execute_agent(agent, run)
            cost = (result["input_tokens"] * INPUT_PRICE
                    + result["output_tokens"] * OUTPUT_PRICE) / 1_000_000
            await db.runs.update_one({"_id": oid}, {"$set": {
                "status": "done", "output": result["output"],
                "input_tokens": result["input_tokens"],
                "output_tokens": result["output_tokens"],
                "cost": cost, "finished_at": datetime.now(timezone.utc),
            }})
            await log(oid, "Run finished")
            return
        except Exception as exc:
            await log(oid, f"Attempt {attempt} failed: {exc}", "error")
            if attempt == MAX_RETRIES:
                await db.runs.update_one(
                    {"_id": oid}, {"$set": {"status": "failed", "error": str(exc)}}
                )
            else:
                await asyncio.sleep(5 * 2 ** (attempt - 1))
                
async def main():
    print("Worker started. Waiting for jobs...")
    while True:
        try:
            item = await redis_client.brpop(QUEUE_NAME, timeout=5)
        except Exception as exc:
            print(f"Redis error: {exc}. Retrying in 3 seconds...")
            await asyncio.sleep(3)
            continue
        if item:
            _, run_id = item
            print(f"Processing run {run_id}")
            await process(run_id)
            
if __name__ == "__main__":
    asyncio.run(main())