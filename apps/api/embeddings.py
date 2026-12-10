from config import settings
from llm import client

async def embed(texts: list[str], task_type: str) -> list[list[float]]:
    prefix = "search_query: " if task_type == "RETRIEVAL_QUERY" else "search_document: "
    vectors = []
    for i in range(0, len(texts), 16):
        batch = [prefix + t for t in texts[i:i + 16]]
        response = await client.embed(model=settings.embedding_model, input=batch)
        vectors.extend(response.embeddings)
    return vectors