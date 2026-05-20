"""Shared LLM client and provider factory.

Feature-specific AI modules call this module only. Provider SDK imports stay in
provider adapters so future Azure OpenAI, Anthropic, Gemini, or local model
providers can be added without rewriting the planner logic.
"""

from functools import lru_cache
from typing import Any

from pydantic import BaseModel

from app.ai.providers.base import BaseLLMProvider, LLMProviderError, ProviderConfigurationError
from app.ai.providers.openai_provider import OpenAIProvider
from app.core.config import Settings, settings


@lru_cache(maxsize=1)
def get_provider() -> BaseLLMProvider:
    """Instantiate the configured provider or raise a clear configuration error."""

    provider_name = settings.ai_provider.lower().strip()
    if provider_name == "openai":
        return OpenAIProvider(settings)
    raise ProviderConfigurationError(
        f"Unsupported AI_PROVIDER '{settings.ai_provider}'. Supported providers: openai."
    )


def create_provider_for_settings(custom_settings: Settings) -> BaseLLMProvider:
    """Test helper/factory for constructing a provider with explicit settings."""

    provider_name = custom_settings.ai_provider.lower().strip()
    if provider_name == "openai":
        return OpenAIProvider(custom_settings)
    raise ProviderConfigurationError(
        f"Unsupported AI_PROVIDER '{custom_settings.ai_provider}'. Supported providers: openai."
    )


def generate_text(
    *,
    system_prompt: str,
    user_prompt: str,
    task_name: str | None = None,
    temperature: float = 0,
    allow_fallback: bool = True,
) -> str | None:
    """Generate text, returning None when fallback behavior should take over."""

    try:
        return get_provider().generate_text(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            task_name=task_name,
            temperature=temperature,
        )
    except LLMProviderError:
        if allow_fallback:
            return None
        raise


def generate_json(
    *,
    system_prompt: str,
    user_prompt: str,
    task_name: str | None = None,
    json_schema: dict[str, Any] | None = None,
    response_model: type[BaseModel] | None = None,
    temperature: float = 0,
    allow_fallback: bool = True,
) -> dict[str, Any] | None:
    """Generate structured JSON, returning None so deterministic fallbacks can run."""

    try:
        return get_provider().generate_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            task_name=task_name,
            json_schema=json_schema,
            response_model=response_model,
            temperature=temperature,
        )
    except LLMProviderError:
        if allow_fallback:
            return None
        raise


class LLMClient:
    """Compatibility wrapper for older call sites and tests."""

    def extract_json(self, task: str, schema: dict[str, Any], input_text: str) -> dict[str, Any] | None:
        return generate_json(
            system_prompt="Return a JSON object matching the supplied schema.",
            user_prompt=input_text,
            task_name=task,
            json_schema=schema,
        )


llm_client = LLMClient()
