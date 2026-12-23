import base64
import httpx
from config import settings

MODEL = "@cf/black-forest-labs/flux-1-schnell"

async def generate_image(prompt: str) -> bytes:
    if not settings.cloudflare_account_id or not settings.cloudflare_api_token:
        raise RuntimeError("Image generation is not configured")
    url = (
        "https://api.cloudflare.com/client/v4/accounts/"
        f"{settings.cloudflare_account_id}/ai/run/{MODEL}"
    )
    async with httpx.AsyncClient(timeout=90) as client:
        res = await client.post(
            url,
            headers={"Authorization": f"Bearer {settings.cloudflare_api_token}"},
            json={"prompt": prompt, "steps": 4},
        )
    if res.status_code != 200:
        raise RuntimeError(f"Image API error ({res.status_code}): {res.text[:200]}")
    data = res.json()
    result = data.get("result", data)
    return base64.b64decode(result["image"])