import asyncio
from datetime import datetime, timezone
from bson import ObjectId
from db import db
from jobs import redis_client, QUEUE_NAME
from llm import generate
from rag import retrieve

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


async def execute_agent(agent: dict, run: dict) -> dict:
    if run["input"].strip().lower().strip("!.? ") in GREETINGS:
     return {"output": "Hello! How can I help you today?",
       "input_tokens": 0, "output_tokens": 0}
    passages = await retrieve(run["org_id"], agent["_id"], run["input"])
    context = "\n\n".join(passages) if passages else "No information found."
    system = (
        "You are a friendly support assistant for a shop. Reply in 1-2 short sentences. "
        "Answer only from the company information given."
    )
    prompt = (
        f"Company information:\n{context}\n\n"
        f"Customer message: {run['input']}\n\n"
        "If the customer is greeting you, greet them back. "
        "Otherwise answer using the company information above. "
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