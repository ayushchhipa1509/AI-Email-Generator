"""Provider registry — the single place that knows about all providers.

To add a provider: implement an LLMProvider subclass and add one line to
_build_providers(). Nothing else in the app needs to change.
"""
from ..config import Settings
from .anthropic_provider import AnthropicProvider
from .base import LLMProvider, ProviderError
from .gemini_provider import GeminiProvider
from .openai_provider import OpenAIProvider, OpenRouterProvider


def build_providers(settings: Settings) -> dict[str, LLMProvider]:
    return {
        "openai": OpenAIProvider(settings.openai_api_key, settings.openai_model),
        "anthropic": AnthropicProvider(settings.anthropic_api_key, settings.anthropic_model),
        "gemini": GeminiProvider(settings.gemini_api_key, settings.gemini_model),
        "openrouter": OpenRouterProvider(
            settings.openrouter_api_key, settings.openrouter_model
        ),
    }


class ProviderManager:
    def __init__(self, settings: Settings):
        self._settings = settings
        self._providers = build_providers(settings)
        self._default = settings.default_provider

    def get(self, name: str | None, api_key: str | None = None) -> LLMProvider:
        key = (name or self._default).lower()
        provider = self._providers.get(key)
        if provider is None:
            raise ProviderError(
                f"Unknown provider '{key}'. Available: {', '.join(self._providers)}",
                status_code=400,
            )
        # A runtime key (e.g. pasted in the UI) overrides / fills in for .env.
        if api_key:
            return type(provider)(api_key.strip(), provider.model)
        return provider

    def list_info(self) -> list[dict]:
        return [
            {"name": p.name, "model": p.model, "configured": p.configured}
            for p in self._providers.values()
        ]

    @property
    def default(self) -> str:
        return self._default
