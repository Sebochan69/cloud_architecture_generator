"""Generate a grounded reasoning report for a generated architecture.

The report explains the approved pattern, services, flows, and validation
findings. It never changes the graph and must stay grounded in supplied data.
"""

from typing import Any

from app.ai.llm_client import generate_json
from app.models.architecture import (
    ArchitectureGraph,
    ArchitectureRequirements,
    SelectedArchitecturePattern,
    ServiceCustomizationResult,
    ValidationSummary,
)


REASONING_REPORT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "executive_summary": {"type": "string"},
        "selected_pattern": {"type": "object"},
        "service_reasoning": {"type": "array", "items": {"type": "string"}},
        "data_flow_summary": {"type": "array", "items": {"type": "string"}},
        "security_review": {"type": "array", "items": {"type": "string"}},
        "reliability_review": {"type": "array", "items": {"type": "string"}},
        "scalability_review": {"type": "array", "items": {"type": "string"}},
        "assumptions": {"type": "array", "items": {"type": "string"}},
        "risks": {"type": "array", "items": {"type": "string"}},
        "recommended_next_questions": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "executive_summary",
        "selected_pattern",
        "service_reasoning",
        "data_flow_summary",
        "security_review",
        "reliability_review",
        "scalability_review",
        "assumptions",
        "risks",
        "recommended_next_questions",
    ],
}


def _deterministic_report(
    requirements: ArchitectureRequirements,
    selected_pattern: SelectedArchitecturePattern,
    graph: ArchitectureGraph,
    validation: ValidationSummary,
    customizations: ServiceCustomizationResult | None,
) -> dict[str, Any]:
    validation_items = [*validation.critical_issues, *validation.warnings, *validation.recommendations]
    security_items = [
        item
        for item in validation_items
        if any(term in item.lower() for term in ("security", "pii", "identity", "key vault", "secret"))
    ]
    reliability_items = [
        item
        for item in validation_items
        if any(term in item.lower() for term in ("retry", "queue", "dead-letter", "backup", "recovery", "monitor"))
    ]
    return {
        "executive_summary": (
            f"Generated a {graph.project.architecture_type} with {len(graph.nodes)} components "
            f"and {len(graph.edges)} data flows. Validation score: {validation.score}/100."
        ),
        "selected_pattern": selected_pattern.model_dump(mode="json"),
        "service_reasoning": [f"{node.label}: {node.reasoning}" for node in graph.nodes],
        "data_flow_summary": [
            f"{edge.source} to {edge.target}: {edge.label}. {edge.description}" for edge in graph.edges
        ],
        "security_review": security_items,
        "reliability_review": reliability_items,
        "scalability_review": [
            f"Requested volume is {requirements.volume}. Review sizing and throughput before production."
        ],
        "assumptions": graph.project.assumptions,
        "risks": [*validation.critical_issues, *validation.warnings],
        "recommended_next_questions": graph.project.open_questions,
        "customization_notes": customizations.notes if customizations else [],
    }


def generate_reasoning_report(
    requirements: ArchitectureRequirements,
    selected_pattern: SelectedArchitecturePattern,
    graph: ArchitectureGraph,
    validation: ValidationSummary,
    customizations: ServiceCustomizationResult | None,
) -> dict[str, Any]:
    """Generate a grounded report, falling back to deterministic summarization."""

    provider_result = generate_json(
        system_prompt=(
            "Generate a concise architecture reasoning report from only the supplied data. "
            "Do not invent services, flows, or requirements."
        ),
        user_prompt=(
            f"Requirements: {requirements.model_dump(mode='json')}; "
            f"Selected pattern: {selected_pattern.model_dump(mode='json')}; "
            f"Graph: {graph.model_dump(mode='json')}; "
            f"Validation: {validation.model_dump(mode='json')}; "
            f"Customizations: {customizations.model_dump(mode='json') if customizations else None}"
        ),
        task_name="reasoning_report",
        json_schema=REASONING_REPORT_SCHEMA,
    )
    if provider_result:
        return provider_result
    return _deterministic_report(requirements, selected_pattern, graph, validation, customizations)

