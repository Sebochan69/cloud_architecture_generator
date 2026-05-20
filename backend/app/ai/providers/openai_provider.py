"""OpenAI provider implementation for the shared LLM interface."""

import json
from typing import Any

from pydantic import BaseModel, ValidationError

from app.ai.providers.base import (
    BaseLLMProvider,
    ProviderAPIError,
    ProviderConfigurationError,
    ProviderResponseError,
)
from app.core.config import Settings


class OpenAIProvider(BaseLLMProvider):
    """OpenAI Responses API adapter with task-based model routing."""

    def __init__(self, settings: Settings) -> None:
        if not settings.openai_api_key:
            raise ProviderConfigurationError(
                "OPENAI_API_KEY is not configured. Add it to backend/.env or environment variables."
            )

        try:
            from openai import OpenAI
        except ImportError as exc:
            raise ProviderConfigurationError(
                "The OpenAI Python SDK is not installed. Run `pip install -r requirements.txt` in backend."
            ) from exc

        self._settings = settings
        self._client = OpenAI(api_key=settings.openai_api_key)

    def _model_for_task(self, task_name: str | None) -> str:
        return self._settings.openai_model_for_task(task_name)

    @staticmethod
    def _extract_output_text(response: Any) -> str:
        output_text = getattr(response, "output_text", None)
        if isinstance(output_text, str) and output_text.strip():
            return output_text

        # Fallback for SDK/object shapes that expose content arrays.
        output = getattr(response, "output", None)
        if isinstance(output, list):
            parts: list[str] = []
            for item in output:
                content = getattr(item, "content", None)
                if isinstance(content, list):
                    for content_item in content:
                        text = getattr(content_item, "text", None)
                        if isinstance(text, str):
                            parts.append(text)
            if parts:
                return "\n".join(parts)

        raise ProviderResponseError("OpenAI response did not contain output text.")

    @staticmethod
    def _json_schema_format(
        json_schema: dict[str, Any] | None,
        response_model: type[BaseModel] | None,
    ) -> dict[str, Any]:
        schema = json_schema or (response_model.model_json_schema() if response_model else None)
        if not schema:
            return {"type": "json_object"}
        return {
            "type": "json_schema",
            "name": "architecture_task_response",
            "schema": schema,
            "strict": False,
        }

    def generate_text(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        task_name: str | None = None,
        temperature: float = 0,
    ) -> str:
        """Generate plain text with the configured OpenAI model."""

        try:
            response = self._client.responses.create(
                model=self._model_for_task(task_name),
                input=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=temperature,
            )
            return self._extract_output_text(response)
        except ProviderResponseError:
            raise
        except Exception as exc:
            raise ProviderAPIError("OpenAI text generation failed.") from exc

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
        """Generate structured JSON and validate it when a response model is supplied."""

        try:
            response = self._client.responses.create(
                model=self._model_for_task(task_name),
                input=[
                    {
                        "role": "system",
                        "content": (
                            f"{system_prompt}\n\nReturn only valid JSON. Do not include markdown."
                        ),
                    },
                    {"role": "user", "content": user_prompt},
                ],
                text={"format": self._json_schema_format(json_schema, response_model)},
                temperature=temperature,
            )
            parsed = json.loads(self._extract_output_text(response))
        except json.JSONDecodeError as exc:
            raise ProviderResponseError("OpenAI returned invalid JSON for the requested task.") from exc
        except ProviderResponseError:
            raise
        except Exception as exc:
            raise ProviderAPIError("OpenAI JSON generation failed.") from exc

        if not isinstance(parsed, dict):
            raise ProviderResponseError("OpenAI JSON response must be an object.")

        if response_model:
            try:
                return response_model.model_validate(parsed).model_dump(mode="json")
            except ValidationError as exc:
                raise ProviderResponseError("OpenAI JSON response failed schema validation.") from exc

        return parsed

