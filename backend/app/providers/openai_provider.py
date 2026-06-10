"""OpenAI (and OpenAI-compatible) chat completions provider."""
import json
from typing import AsyncIterator

import httpx

from .base import LLMProvider, ProviderError


class OpenAIProvider(LLMProvider):
    name = "openai"
    base_url = "https://api.openai.com/v1"

    def _headers(self) -> dict:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def _payload(self, system: str, user: str, stream: bool) -> dict:
        return {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.7,
            "stream": stream,
        }

    async def generate(self, system: str, user: str) -> str:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=60) as client:
            try:
                resp = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=self._headers(),
                    json=self._payload(system, user, stream=False),
                )
            except httpx.RequestError as exc:
                raise ProviderError(f"Network error calling {self.name}: {exc}") from exc
            if resp.status_code != 200:
                raise ProviderError(
                    f"{self.name} API error ({resp.status_code}): {resp.text[:300]}",
                    status_code=502,
                )
            data = resp.json()
            return data["choices"][0]["message"]["content"]

    async def stream(self, system: str, user: str) -> AsyncIterator[str]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=60) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/chat/completions",
                headers=self._headers(),
                json=self._payload(system, user, stream=True),
            ) as resp:
                if resp.status_code != 200:
                    body = await resp.aread()
                    raise ProviderError(
                        f"{self.name} API error ({resp.status_code}): {body[:300]!r}",
                        status_code=502,
                    )
                async for line in resp.aiter_lines():
                    if not line or not line.startswith("data: "):
                        continue
                    chunk = line[len("data: "):]
                    if chunk.strip() == "[DONE]":
                        break
                    try:
                        delta = json.loads(chunk)["choices"][0]["delta"]
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue
                    content = delta.get("content")
                    if content:
                        yield content


class OpenRouterProvider(OpenAIProvider):
    """OpenRouter is OpenAI-compatible; only the base URL differs."""

    name = "openrouter"
    base_url = "https://openrouter.ai/api/v1"
