"""Application settings, filesystem locations, and AI provider routing."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the backend application."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Architecture Planning Backend"
    api_version: str = "0.1.0"
    templates_dir: Path = Path(__file__).resolve().parents[1] / "templates"
    catalog_dir: Path = Path(__file__).resolve().parents[1] / "catalog"

    ai_provider: str = "openai"
    openai_api_key: str | None = None
    openai_default_model: str = "gpt-5.5"
    openai_fast_model: str = "gpt-5.5-mini"
    openai_reasoning_model: str = "gpt-5.5"
    openai_requirement_model: str | None = "gpt-5.5-mini"
    openai_pattern_model: str | None = "gpt-5.5-mini"
    openai_customization_model: str | None = "gpt-5.5"
    openai_reasoning_report_model: str | None = "gpt-5.5"
    openai_optimizer_model: str | None = "gpt-5.5"
    openai_documentation_model: str | None = "gpt-5.5"

    def openai_model_for_task(self, task_name: str | None) -> str:
        """Return the configured OpenAI model for a backend AI task."""

        task_models = {
            "requirement_extraction": self.openai_requirement_model,
            "extract_architecture_requirements": self.openai_requirement_model,
            "pattern_selection": self.openai_pattern_model,
            "select_architecture_pattern": self.openai_pattern_model,
            "service_customization": self.openai_customization_model,
            "suggest_catalog_approved_service_customizations": self.openai_customization_model,
            "reasoning_report": self.openai_reasoning_report_model,
            "architecture_optimizer": self.openai_optimizer_model,
            "suggest_architecture_optimizations": self.openai_optimizer_model,
            "documentation_generator": self.openai_documentation_model,
            "generate_architecture_documentation": self.openai_documentation_model,
        }
        if task_name and task_name in task_models and task_models[task_name]:
            return str(task_models[task_name])
        if task_name in {"requirement_extraction", "pattern_selection"}:
            return self.openai_fast_model
        if task_name in {"reasoning_report", "architecture_optimizer", "documentation_generator"}:
            return self.openai_reasoning_model
        return self.openai_default_model


settings = Settings()
