"""Generate architecture Markdown from existing planner data.

The generator is intentionally grounded: it summarizes only the supplied graph,
validation result, reasoning report, and optimization suggestions.
"""

from typing import Any

from app.ai.llm_client import generate_json
from app.models.architecture import (
    ArchitectureDocumentationResponse,
    ArchitectureGraph,
    ArchitectureOptimizationSuggestion,
    ValidationSummary,
)


def _bullets(items: list[str], empty: str = "None specified.") -> str:
    if not items:
        return f"- {empty}"
    return "\n".join(f"- {item}" for item in items)


def _safe(value: Any, fallback: str = "Not specified.") -> str:
    if value is None:
        return fallback
    text = str(value).strip()
    return text or fallback


def _selected_pattern(reasoning_report: dict[str, Any] | None, graph: ArchitectureGraph) -> str:
    if not reasoning_report:
        return graph.project.architecture_type
    selected = reasoning_report.get("selected_pattern")
    if isinstance(selected, dict):
        pattern_id = selected.get("pattern_id")
        confidence = selected.get("confidence")
        reasoning = selected.get("reasoning")
        parts = [str(part) for part in (pattern_id, confidence, reasoning) if part]
        if parts:
            return " - ".join(parts)
    return graph.project.architecture_type


def _component_section(graph: ArchitectureGraph) -> str:
    rows = []
    for node in graph.nodes:
        rows.append(
            "\n".join(
                [
                    f"### {node.label}",
                    f"- Node ID: `{node.id}`",
                    f"- Azure service: {node.azure_service}",
                    f"- Category: {node.category}",
                    f"- Layer: {node.layer}",
                    f"- Purpose: {node.purpose}",
                    f"- Inputs: {', '.join(node.inputs) if node.inputs else 'None specified.'}",
                    f"- Outputs: {', '.join(node.outputs) if node.outputs else 'None specified.'}",
                    f"- Reasoning: {node.reasoning}",
                ]
            )
        )
    return "\n\n".join(rows) if rows else "No components are modeled."


def _flow_section(graph: ArchitectureGraph) -> str:
    rows = []
    for edge in graph.edges:
        payload_name = edge.payload_metadata.metadata.get("payload_name", edge.label)
        payload_example = edge.payload_metadata.metadata.get("payload_example")
        rows.append(
            "\n".join(
                [
                    f"### {edge.source} to {edge.target}",
                    f"- Label: {edge.label}",
                    f"- Flow type: {edge.flow_type}",
                    f"- Description: {edge.description}",
                    f"- Payload name: {_safe(payload_name)}",
                    f"- Payload format: {edge.payload_metadata.format}",
                    f"- Protocol: {edge.payload_metadata.protocol}",
                    f"- Retry strategy: {_safe(edge.payload_metadata.retry_strategy, 'None specified.')}",
                    f"- Encryption: {_safe(edge.payload_metadata.encryption, 'None specified.')}",
                    f"- Payload example: `{payload_example if payload_example else 'None specified.'}`",
                ]
            )
        )
    return "\n\n".join(rows) if rows else "No data flows are modeled."


def _security_section(graph: ArchitectureGraph, validation_result: ValidationSummary | None) -> str:
    notes = []
    for node in graph.nodes:
        for note in node.security_notes:
            notes.append(f"{node.label}: {note}")
    validation_items = []
    if validation_result:
        validation_items = [
            item
            for item in [*validation_result.critical_issues, *validation_result.warnings, *validation_result.recommendations]
            if any(term in item.lower() for term in ("security", "pii", "key vault", "secret", "identity", "auth"))
        ]
    return "\n".join(
        [
            "### Component Security Notes",
            _bullets(notes),
            "",
            "### Validation Security Findings",
            _bullets(validation_items),
        ]
    )


def _validation_section(validation_result: ValidationSummary | None) -> str:
    if not validation_result:
        return "No validation result was provided."
    return "\n".join(
        [
            f"- Valid: {validation_result.is_valid}",
            f"- Score: {validation_result.score}/100",
            f"- Nodes: {validation_result.node_count}",
            f"- Edges: {validation_result.edge_count}",
            f"- Groups: {validation_result.group_count}",
            "",
            "### Critical Issues",
            _bullets(validation_result.critical_issues),
            "",
            "### Warnings",
            _bullets(validation_result.warnings),
            "",
            "### Recommendations",
            _bullets(validation_result.recommendations),
        ]
    )


def _optimization_section(suggestions: list[ArchitectureOptimizationSuggestion]) -> str:
    if not suggestions:
        return "- No outstanding optimization suggestions were provided."
    return "\n".join(
        f"- {item.title}: {item.impact} Confidence: {item.confidence}. Risk: {item.risk}."
        for item in suggestions
    )


def _deterministic_markdown(
    architecture_graph: ArchitectureGraph,
    validation_result: ValidationSummary | None,
    reasoning_report: dict[str, Any] | None,
    optimization_suggestions: list[ArchitectureOptimizationSuggestion],
) -> str:
    graph = architecture_graph
    reliability_items = []
    observability_items = []
    scalability_items = []
    if validation_result:
        combined = [*validation_result.warnings, *validation_result.recommendations]
        reliability_items = [
            item
            for item in combined
            if any(term in item.lower() for term in ("retry", "queue", "dead-letter", "backup", "recovery", "failover"))
        ]
        observability_items = [
            item for item in combined if any(term in item.lower() for term in ("monitor", "logging", "observability", "insights"))
        ]
        scalability_items = [
            item for item in combined if any(term in item.lower() for term in ("scaling", "scale", "throughput", "partition"))
        ]

    risks = []
    if validation_result:
        risks.extend(validation_result.critical_issues)
        risks.extend(validation_result.warnings)

    return "\n\n".join(
        [
            "# Architecture Overview",
            f"{graph.project.name}\n\n{graph.project.description}\n\nCloud provider: {graph.project.cloud_provider}\n\nArchitecture type: {graph.project.architecture_type}",
            "## Business Goal",
            graph.requirements.business_goal,
            "## Selected Architecture Pattern",
            _selected_pattern(reasoning_report, graph),
            "## System Context",
            "\n".join(
                [
                    f"- Data sources: {', '.join(graph.requirements.data_sources) if graph.requirements.data_sources else 'None specified.'}",
                    f"- Outputs: {', '.join(graph.requirements.outputs) if graph.requirements.outputs else 'None specified.'}",
                    f"- Frequency: {graph.requirements.frequency}",
                    f"- Sensitivity: {graph.requirements.sensitivity}",
                ]
            ),
            "## Component Responsibilities",
            _component_section(graph),
            "## Data / Payload Flow",
            _flow_section(graph),
            "## Security Considerations",
            _security_section(graph, validation_result),
            "## Reliability Considerations",
            _bullets(reliability_items),
            "## Observability",
            _bullets(observability_items),
            "## Scalability Notes",
            _bullets(scalability_items, "No scalability-specific findings were provided."),
            "## Validation Results",
            _validation_section(validation_result),
            "## Risks and Assumptions",
            "### Risks\n"
            + _bullets(risks)
            + "\n\n### Assumptions\n"
            + _bullets(graph.project.assumptions)
            + "\n\n### Open Questions\n"
            + _bullets(graph.project.open_questions),
            "## Recommended Next Steps",
            _optimization_section(optimization_suggestions),
        ]
    )


def generate_architecture_documentation(
    architecture_graph: ArchitectureGraph,
    validation_result: ValidationSummary | None,
    reasoning_report: dict[str, Any] | None,
    optimization_suggestions: list[ArchitectureOptimizationSuggestion],
) -> ArchitectureDocumentationResponse:
    """Generate Markdown documentation from supplied architecture data only."""

    provider_result = generate_json(
        system_prompt=(
            "Generate Markdown documentation using only the supplied architecture graph, validation result, "
            "reasoning report, and optimization suggestions. Do not invent services, flows, requirements, or risks."
        ),
        user_prompt=(
            f"Graph: {architecture_graph.model_dump(mode='json')}; "
            f"Validation: {validation_result.model_dump(mode='json') if validation_result else None}; "
            f"Reasoning: {reasoning_report}; "
            f"Optimization suggestions: {[item.model_dump(mode='json') for item in optimization_suggestions]}"
        ),
        task_name="documentation_generator",
        response_model=ArchitectureDocumentationResponse,
    )
    if provider_result:
        try:
            response = ArchitectureDocumentationResponse.model_validate(provider_result)
            if response.markdown.strip():
                return response
        except ValueError:
            pass

    return ArchitectureDocumentationResponse(
        markdown=_deterministic_markdown(
            architecture_graph,
            validation_result,
            reasoning_report,
            optimization_suggestions,
        )
    )
