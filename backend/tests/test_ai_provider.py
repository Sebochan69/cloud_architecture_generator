"""Smoke tests for the shared AI provider boundary and safety gates."""

import unittest
from unittest.mock import patch

from app.ai.llm_client import create_provider_for_settings, generate_json
from app.ai.providers.base import ProviderConfigurationError
from app.core.config import Settings
from app.models.architecture import (
    ArchitectureRequirements,
    SelectedArchitecturePattern,
    ServiceCustomizationResult,
)
from app.ai.pattern_selector import select_pattern
from app.ai.service_customizer import suggest_service_customizations
from app.services.catalog_loader import list_azure_services
from app.services.template_loader import load_template


class AIProviderTests(unittest.TestCase):
    def test_missing_api_key_gives_clear_error(self) -> None:
        settings = Settings(ai_provider="openai", openai_api_key=None)
        with self.assertRaisesRegex(ProviderConfigurationError, "OPENAI_API_KEY"):
            create_provider_for_settings(settings)

    def test_invalid_provider_gives_clear_error(self) -> None:
        settings = Settings(ai_provider="not_real", openai_api_key="test")
        with self.assertRaisesRegex(ProviderConfigurationError, "Unsupported AI_PROVIDER"):
            create_provider_for_settings(settings)

    def test_mocked_generate_json_returns_structured_dict(self) -> None:
        with patch("app.ai.llm_client.get_provider") as get_provider:
            get_provider.return_value.generate_json.return_value = {"ok": True}
            result = generate_json(
                system_prompt="Return JSON.",
                user_prompt="test",
                task_name="unit_test",
                allow_fallback=False,
            )
        self.assertEqual(result, {"ok": True})

    def test_unsupported_pattern_id_is_rejected(self) -> None:
        requirements = ArchitectureRequirements(
            business_goal="Build a document processing pipeline for PDFs.",
            data_sources=["PDF uploads"],
            data_outputs=["dashboard"],
            frequency="event",
            volume="medium",
            sensitivity="pii",
        )
        with patch(
            "app.ai.pattern_selector.generate_json",
            return_value={
                "pattern_id": "made_up_pattern",
                "confidence": "high",
                "reasoning": "Invalid provider output.",
                "clarifying_questions": [],
            },
        ):
            selected = select_pattern("Process PDFs and show dashboard analytics.", requirements)
        self.assertNotEqual(selected.pattern_id, "made_up_pattern")

    def test_unsupported_service_suggestion_is_rejected(self) -> None:
        graph = load_template("ai_document_pipeline")
        requirements = ArchitectureRequirements(
            business_goal=graph.requirements.business_goal,
            data_sources=graph.requirements.data_sources,
            data_outputs=graph.requirements.outputs,
            frequency=graph.requirements.frequency,
            volume="medium",
            sensitivity=graph.requirements.sensitivity,
        )
        selected_pattern = SelectedArchitecturePattern(
            pattern_id="ai_document_processing_pipeline",
            confidence="high",
            reasoning="Test pattern.",
        )
        provider_result = ServiceCustomizationResult(
            suggested_services=[
                {
                    "service_id": "unsupported_cloud_brain",
                    "reasoning": "Invalid provider output.",
                    "placement": {"layer": "ai", "connect_to": []},
                }
            ],
            notes=[],
            confidence="high",
        ).model_dump(mode="json")
        with patch("app.ai.service_customizer.generate_json", return_value=provider_result):
            result = suggest_service_customizations(
                requirements=requirements,
                selected_pattern=selected_pattern,
                base_graph=graph,
                azure_service_catalog=list_azure_services(),
            )
        self.assertEqual(result.suggested_services, [])
        self.assertTrue(any("Rejected unsupported service" in note for note in result.notes))


if __name__ == "__main__":
    unittest.main()

