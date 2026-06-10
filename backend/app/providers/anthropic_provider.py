"""Anthropic (Claude) Messages API provider."""
import json
from typing import AsyncIterator

import httpx

from .base import LLMProvider, ProviderError


class AnthropicProvider(LLMProvider):
    name = "anthropic"
    base_url = "https://api.anthropic.com/v1"

    def _headers(self) -> dict:
        return {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
        }

    def _payload(self, system: str, user: str, stream: bool) -> dict:
        return {
            "model": self.model,
            "max_tokens": 1024,
            "temperature": 0.7,
            "system": system,
            "messages": [{"role": "user", "content": user}],
            "stream": stream,
        }

    async def generate(self, system: str, user: str) -> str:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=60) as client:
            try:
                resp = await client.post(
                    f"{self.base_url}/messages",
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
            return "".join(
                block.get("text", "")
                for block in data.get("content", [])
                if block.get("type") == "text"
            )

    async def stream(self, system: str, user: str) -> AsyncIterator[str]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=60) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/messages",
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
                    try:
                        event = json.loads(line[len("data: "):])
                    except json.JSONDecodeError:
                        continue
                    if event.get("type") == "content_block_delta":
                        text = event.get("delta", {}).get("text")
                        if text:
                            yield text
