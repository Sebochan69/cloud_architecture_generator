"""Provider abstraction for structured LLM calls.

Feature-specific AI modules use this interface through `app.ai.llm_client`
instead of importing any vendor SDK directly.
"""

from abc import ABC, abstractmethod
from typing import Any

from pydantic import BaseModel


class LLMProviderError(RuntimeError):
    """Base class for provider errors that should be safe to surface."""


class ProviderConfigurationError(LLMProviderError):
    """Raised when provider configuration is missing or unsupported."""


class ProviderResponseError(LLMProviderError):
    """Raised when a provider response cannot be parsed or validated."""


class ProviderAPIError(LLMProviderError):
    """Raised for upstream provider timeouts or API errors."""


class BaseLLMProvider(ABC):
    """Abstract provider API for text and structured JSON generation."""

    @abstractmethod
    def generate_text(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        task_name: str | None = None,
        temperature: float = 0,
    ) -> str:
        """Generate plain text for a task."""

    @abstractmethod
    def generate_json(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        task_name: str | None = None,
        json_schema: dict[str, Any] | None = None,
        response_model: type[BaseModel] | None = None,
        temperature: float = 0,
    ) -> dict[str, Any]:
        """Generate and parse a JSON object for a task."""

