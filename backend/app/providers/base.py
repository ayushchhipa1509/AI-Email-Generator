"""Abstract base class every AI provider must implement.

Adding a new provider = subclass LLMProvider + register it in registry.py.
That is the whole "pluggable" contract.
"""
from abc import ABC, abstractmethod
from typing import AsyncIterator


class ProviderError(Exception):
    """Raised when a provider is misconfigured or the upstream API fails."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class LLMProvider(ABC):
    name: str = "base"

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    def _ensure_configured(self) -> None:
        if not self.configured:
            raise ProviderError(
                f"Provider '{self.name}' is not configured. "
                f"Add the API key to your .env file.",
                status_code=400,
            )

    @abstractmethod
    async def generate(self, system: str, user: str) -> str:
        """Return the full model completion as text."""
        ...

    @abstractmethod
    async def stream(self, system: str, user: str) -> AsyncIterator[str]:
        """Yield text chunks as they arrive."""
        ...
