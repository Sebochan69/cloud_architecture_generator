"""Extract ArchitectureRequirements from free text.

The current implementation is deterministic fallback logic wrapped behind the
AI boundary. Future LLM extraction should still validate against
ArchitectureRequirements before generation.
"""

import re

from app.ai.llm_client import generate_json
from app.models.architecture import ArchitectureRequirements


FREQUENCY_VALUES = {"event", "batch", "realtime", "hybrid", "unknown"}
VOLUME_VALUES = {"low", "medium", "high", "unknown"}
SENSITIVITY_VALUES = {"public", "internal", "confidential", "pii", "unknown"}


def _find_list_items(prompt: str, keywords: tuple[str, ...]) -> list[str]:
    lowered = prompt.lower()
    found: list[str] = []
    keyword_map = {
        "pdf": "PDF uploads",
        "document": "documents",
        "csv": "CSV files",
        "database": "database records",
        "sql": "SQL data",
        "api": "API data",
        "dashboard": "dashboard",
        "report": "reports",
        "json": "structured JSON",
        "analytics": "analytics",
        "chat": "chat UI",
        "vector": "vector index",
    }
    for keyword in keywords:
        if keyword in lowered and keyword in keyword_map:
            found.append(keyword_map[keyword])
    return sorted(set(found))


def _frequency(prompt: str) -> str:
    text = prompt.lower()
    if any(term in text for term in ("event", "upload", "trigger", "when users")):
        return "event"
    if any(term in text for term in ("batch", "daily", "hourly", "scheduled", "etl")):
        return "batch"
    if any(term in text for term in ("realtime", "real-time", "streaming", "instant")):
        return "realtime"
    if "hybrid" in text:
        return "hybrid"
    return "unknown"


def _volume(prompt: str) -> str:
    text = prompt.lower()
    if any(term in text for term in ("high volume", "millions", "large scale", "enterprise scale")):
        return "high"
    if any(term in text for term in ("medium", "moderate", "thousands")):
        return "medium"
    if any(term in text for term in ("low volume", "small", "prototype", "pilot")):
        return "low"
    return "medium"


def _sensitivity(prompt: str) -> str:
    text = prompt.lower()
    if any(term in text for term in ("pii", "personal", "personally identifiable")):
        return "pii"
    if any(term in text for term in ("confidential", "sensitive", "private")):
        return "confidential"
    if "public" in text:
        return "public"
    if "internal" in text:
        return "internal"
    return "unknown"


def _business_goal(prompt: str) -> str:
    cleaned = re.sub(r"\s+", " ", prompt).strip()
    if len(cleaned) <= 180:
        return cleaned
    return f"{cleaned[:177]}..."


def _normalize_choice(value: str, allowed: set[str]) -> str:
    normalized = str(value).strip().lower()
    return normalized if normalized in allowed else "unknown"


def _normalize_requirements(requirements: ArchitectureRequirements) -> ArchitectureRequirements:
    """Clamp provider output to the supported requirement enums."""

    return ArchitectureRequirements(
        business_goal=requirements.business_goal,
        data_sources=requirements.data_sources,
        data_outputs=requirements.data_outputs,
        frequency=_normalize_choice(requirements.frequency, FREQUENCY_VALUES),
        volume=_normalize_choice(requirements.volume, VOLUME_VALUES),
        sensitivity=_normalize_choice(requirements.sensitivity, SENSITIVITY_VALUES),
    )


def extract_requirements(prompt: str) -> ArchitectureRequirements:
    """Extract structured requirements with schema validation and fallback."""

    provider_result = generate_json(
        system_prompt=(
            "Extract architecture requirements from the user request. "
            "Use only these enum values: frequency event, batch, realtime, hybrid, unknown; "
            "volume low, medium, high, unknown; sensitivity public, internal, confidential, pii, unknown."
        ),
        user_prompt=prompt,
        task_name="requirement_extraction",
        response_model=ArchitectureRequirements,
    )
    if provider_result:
        try:
            requirements = _normalize_requirements(ArchitectureRequirements.model_validate(provider_result))
            if requirements.business_goal.strip():
                return requirements
        except ValueError:
            pass

    data_sources = _find_list_items(
        prompt,
        ("pdf", "document", "csv", "database", "sql", "api"),
    )
    data_outputs = _find_list_items(
        prompt,
        ("dashboard", "report", "json", "analytics", "chat", "vector"),
    )
    return ArchitectureRequirements(
        business_goal=_business_goal(prompt),
        data_sources=data_sources or ["unknown source"],
        data_outputs=data_outputs or ["unknown output"],
        frequency=_frequency(prompt),
        volume=_volume(prompt),
        sensitivity=_sensitivity(prompt),
    )
