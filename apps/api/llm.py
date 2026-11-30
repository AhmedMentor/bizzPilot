from google import genai
from google.genai import types
from config import settings

client = genai.Client(api_key=settings.gemini_api_key)

async def generate(system_prompt: str, user_input: str) -> dict:
    response = await client.aio.models.generate_content(
        model=settings.gemini_model,
        contents=user_input,
        config=types.GenerateContentConfig(system_instruction=system_prompt),
    )
    usage = response.usage_metadata
    return {
        "output": response.text or "",
        "input_tokens": usage.prompt_token_count or 0,
        "output_tokens": usage.candidates_token_count or 0,
    }