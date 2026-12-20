from ollama import AsyncClient
from config import settings

client = AsyncClient(host=settings.ollama_url)

async def generate(system_prompt: str, user_input: str) -> dict:
    response = await client.chat(
        model=settings.llm_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_input},
        ],
        options={
            "temperature": 0.1,
            "num_ctx": 2048,
            "num_predict": 100,
            "stop": ["Customer:", "\nCustomer"],
        },
    )
    return {
        "output": (response.message.content or "").strip(),
        "input_tokens": response.prompt_eval_count or 0,
        "output_tokens": response.eval_count or 0,
    }