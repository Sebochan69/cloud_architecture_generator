"""Load and validate architecture templates from JSON files.

This service is deterministic by design: it reads local template JSON and
validates it with Pydantic. Future AI generation can produce the same schema,
then pass through this loader/validator boundary before reaching the frontend.
"""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from app.core.config import settings
from app.models.architecture import ArchitectureGraph, TemplateSummary


class TemplateNotFoundError(ValueError):
    """Raised when a requested template ID has no matching JSON file."""


class TemplateLoadError(ValueError):
    """Raised when a template file cannot be parsed or validated."""


def _template_path(template_id: str) -> Path:
    """Return the filesystem path for a template ID derived from its filename."""

    return settings.templates_dir / f"{template_id}.json"


def _load_json(path: Path) -> dict[str, Any]:
    """Read a template JSON file into a dictionary with clean error messages."""

    try:
        with path.open("r", encoding="utf-8") as file:
            data = json.load(file)
    except json.JSONDecodeError as exc:
        raise TemplateLoadError(f"Template '{path.stem}' contains invalid JSON.") from exc
    except OSError as exc:
        raise TemplateLoadError(f"Template '{path.stem}' could not be read.") from exc

    if not isinstance(data, dict):
        raise TemplateLoadError(f"Template '{path.stem}' must contain a JSON object.")

    return data


@lru_cache(maxsize=32)
def load_template(template_id: str) -> ArchitectureGraph:
    """Load a single template and validate it as an ArchitectureGraph."""

    path = _template_path(template_id)
    if not path.exists() or not path.is_file():
        raise TemplateNotFoundError(f"Template '{template_id}' was not found.")

    data = _load_json(path)
    data["template_id"] = path.stem

    try:
        return ArchitectureGraph.model_validate(data)
    except ValidationError as exc:
        raise TemplateLoadError(f"Template '{template_id}' failed schema validation.") from exc


def list_templates() -> list[TemplateSummary]:
    """List all available templates using filename-derived template IDs."""

    summaries: list[TemplateSummary] = []
    for path in sorted(settings.templates_dir.glob("*.json")):
        graph = load_template(path.stem)
        summaries.append(
            TemplateSummary(
                template_id=path.stem,
                name=graph.project.name,
                description=graph.project.description,
                cloud_provider=graph.project.cloud_provider,
                architecture_type=graph.project.architecture_type,
            )
        )
    return summaries
