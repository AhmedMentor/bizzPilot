from google.genai import types
from llm import client
from config import settings

async def embed(texts: list[str], task_type: str) -> list[list[float]]:
    vectors = []
    for i in range(0, len(texts), 50):
        batch = texts[i:i + 50]
        response = await client.aio.models.embed_content(
            model=settings.embedding_model,
            contents=batch,
            config=types.EmbedContentConfig(task_type=task_type, output_dimensionality=768),
        )
        vectors.extend(e.values for e in response.embeddings)
    return vectors