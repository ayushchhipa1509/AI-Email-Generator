"""Google Gemini (Generative Language API) provider."""
import json
from typing import AsyncIterator

import httpx

from .base import LLMProvider, ProviderError


class GeminiProvider(LLMProvider):
    name = "gemini"
    base_url = "https://generativelanguage.googleapis.com/v1beta"

    def _payload(self, system: str, user: str) -> dict:
        return {
            "system_instruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"temperature": 0.7},
        }

    async def generate(self, system: str, user: str) -> str:
        self._ensure_configured()
        url = f"{self.base_url}/models/{self.model}:generateContent?key={self.api_key}"
        async with httpx.AsyncClient(timeout=60) as client:
            try:
                resp = await client.post(url, json=self._payload(system, user))
            except httpx.RequestError as exc:
                raise ProviderError(f"Network error calling {self.name}: {exc}") from exc
            if resp.status_code != 200:
                raise ProviderError(
                    f"{self.name} API error ({resp.status_code}): {resp.text[:300]}",
                    status_code=502,
                )
            data = resp.json()
            try:
                parts = data["candidates"][0]["content"]["parts"]
                return "".join(p.get("text", "") for p in parts)
            except (KeyError, IndexError):
                raise ProviderError(f"{self.name} returned no content.", status_code=502)

    async def stream(self, system: str, user: str) -> AsyncIterator[str]:
        self._ensure_configured()
        url = (
            f"{self.base_url}/models/{self.model}:streamGenerateContent"
            f"?alt=sse&key={self.api_key}"
        )
        async with httpx.AsyncClient(timeout=60) as client:
            async with client.stream("POST", url, json=self._payload(system, user)) as resp:
                if resp.status_code != 200:
                    body = await resp.aread()
                    raise ProviderError(
                        f"{self.name} API error ({resp.status_code}): {body[:300]!r}",
                        status_code=502,
                    )
                async for line in resp.aiter_lines():
                    if not line or not line.startswith("data: "):
                        continue
                    try:
                        event = json.loads(line[len("data: "):])
                        parts = event["candidates"][0]["content"]["parts"]
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue
                    for p in parts:
                        text = p.get("text")
                        if text:
                            yield text
