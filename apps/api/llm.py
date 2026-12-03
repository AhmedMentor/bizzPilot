from google import genai
from google.genai import types
from config import settings

client = genai.Client(api_key=settings.gemini_api_key)

async def generate(system_prompt: str, user_input: str) -> dict:
    last_error = None
    for model in (settings.gemini_model, settings.gemini_fallback_model):
        try:
            response = await client.aio.models.generate_content(
                model=model,
                contents=user_input,
                config=types.GenerateContentConfig(system_instruction=system_prompt),
            )
            usage = response.usage_metadata
            return {
                "output": response.text or "",
                "input_tokens": usage.prompt_token_count or 0,
                "output_tokens": usage.candidates_token_count or 0,
            }
        except Exception as exc:
            last_error = exc
    raise last_error
    usage = response.usage_metadata
    return {
        "output": response.text or "",
        "input_tokens": usage.prompt_token_count or 0,
        "output_tokens": usage.candidates_token_count or 0,
    }