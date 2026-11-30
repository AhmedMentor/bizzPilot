import redis.asyncio as redis
from config import settings

redis_client = redis.from_url(settings.redis_url, decode_responses=True, socket_timeout=30)
QUEUE_NAME = "runs:queue"

async def enqueue_run(run_id: str) -> None:
    await redis_client.lpush(QUEUE_NAME, run_id)