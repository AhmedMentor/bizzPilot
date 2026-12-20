import math
from db import db
from embeddings import embed

def chunk_text(text: str, size: int = 800, overlap: int = 100) -> list[str]:
    chunks = []
    for line in text.splitlines():
        line = " ".join(line.split())
        if not line:
            continue
        start = 0
        while start < len(line):
            chunks.append(line[start:start + size])
            if start + size >= len(line):
                break
            start += size - overlap
    return chunks

def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    return dot / (norm_a * norm_b) if norm_a and norm_b else 0.0

MIN_SCORE = 0.0  # we will set this after checking the printed scores

async def retrieve(org_id, agent_id, question: str, k: int = 2) -> list[str]:
    chunks = await db.document_chunks.find(
        {"org_id": org_id, "agent_id": agent_id}
    ).to_list(1000)
    if not chunks:
        return []
    query_vector = (await embed([question], "RETRIEVAL_QUERY"))[0]
    scored = sorted(
        ((cosine(query_vector, c["embedding"]), c["text"]) for c in chunks),
        reverse=True,
    )
    print("SCORES:", [round(s, 3) for s, _ in scored[:k]], "|", question)
    return [text for score, text in scored[:k] if score >= MIN_SCORE]