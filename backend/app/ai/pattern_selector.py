"""Select an approved architecture pattern from catalog entries.

The selector never invents pattern IDs. It scores only IDs present in
architecture_patterns.json and returns low confidence when the prompt is unclear.
"""

from app.ai.llm_client import generate_json
from app.models.architecture import ArchitectureRequirements, SelectedArchitecturePattern
from app.services.catalog_loader import list_architecture_patterns


CONFIDENCE_VALUES = {"high", "medium", "low"}


def _pattern_text(pattern: dict[str, object]) -> str:
    parts: list[str] = []
    for key in (
        "id",
        "name",
        "description",
        "best_for",
        "not_best_for",
        "typical_flow",
        "recommended_services",
        "common_risks",
    ):
        value = pattern.get(key)
        if isinstance(value, list):
            parts.extend(str(item) for item in value)
        elif value:
            parts.append(str(value))
    return " ".join(parts).lower()


def _requirement_text(requirements: ArchitectureRequirements, prompt: str) -> str:
    return " ".join(
        [
            prompt,
            requirements.business_goal,
            " ".join(requirements.data_sources),
            " ".join(requirements.data_outputs),
            requirements.frequency,
            requirements.volume,
            requirements.sensitivity,
        ]
    ).lower()


def _score_pattern(pattern: dict[str, object], text: str) -> int:
    pattern_id = str(pattern["id"])
    pattern_text = _pattern_text(pattern)
    score = 0
    for token in set(text.replace("/", " ").replace("-", " ").split()):
        if len(token) >= 4 and token in pattern_text:
            score += 1

    bonuses = {
        "ai_document_processing_pipeline": ("pdf", "document", "extract", "field", "upload", "dashboard"),
        "etl_data_pipeline": ("etl", "batch", "raw", "curated", "data factory", "transform"),
        "rag_pipeline": ("rag", "chat", "embedding", "vector", "knowledge", "retrieval"),
        "event_driven_processing": ("event", "queue", "async", "trigger", "message"),
        "analytics_reporting_pipeline": ("dashboard", "report", "analytics", "power bi", "kpi"),
    }
    for phrase in bonuses.get(pattern_id, ()):
        if phrase in text:
            score += 4
    return score


def select_pattern(prompt: str, requirements: ArchitectureRequirements) -> SelectedArchitecturePattern:
    """Select the highest-scoring approved pattern, with low-confidence fallback."""

    patterns = list_architecture_patterns()
    allowed_ids = {str(pattern["id"]) for pattern in patterns}
    provider_result = generate_json(
        system_prompt=(
            "Select the best architecture pattern from the approved pattern IDs only. "
            "Return low confidence with clarifying questions when the request is unclear. "
            f"Approved pattern IDs: {sorted(allowed_ids)}."
        ),
        user_prompt=(
            f"Prompt: {prompt}\n\n"
            f"Extracted requirements: {requirements.model_dump(mode='json')}\n\n"
            f"Available patterns: {patterns}"
        ),
        task_name="pattern_selection",
        response_model=SelectedArchitecturePattern,
    )
    if provider_result:
        try:
            selected = SelectedArchitecturePattern.model_validate(provider_result)
            if selected.pattern_id in allowed_ids and selected.confidence in CONFIDENCE_VALUES:
                return selected
        except ValueError:
            pass

    text = _requirement_text(requirements, prompt)
    scored = sorted(
        ((pattern, _score_pattern(pattern, text)) for pattern in patterns),
        key=lambda item: (-item[1], str(item[0]["id"])),
    )
    best_pattern, best_score = scored[0]
    second_score = scored[1][1] if len(scored) > 1 else 0

    if best_score < 6:
        return SelectedArchitecturePattern(
            pattern_id=None,
            confidence="low",
            reasoning="The request does not clearly match an approved architecture pattern.",
            clarifying_questions=[
                "What is the primary workload: document processing, ETL, RAG, event processing, or analytics reporting?",
                "What are the main data sources and expected outputs?",
            ],
        )

    confidence = "high" if best_score >= 12 and best_score - second_score >= 3 else "medium"
    return SelectedArchitecturePattern(
        pattern_id=str(best_pattern["id"]),
        confidence=confidence,
        reasoning=(
            f"Selected '{best_pattern['name']}' because the request overlaps with "
            f"its approved flow and recommended service pattern."
        ),
        clarifying_questions=[] if confidence != "low" else ["Please clarify the target architecture pattern."],
    )
