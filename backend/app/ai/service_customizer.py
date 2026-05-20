"""Controlled service customization after deterministic base generation.

This layer may suggest optional services, but every service must already exist
in azure_services.json. Unsupported IDs and duplicate nodes are rejected before
the final graph is validated.
"""

from copy import deepcopy
from typing import Any

from app.ai.llm_client import generate_json
from app.models.architecture import (
    ArchitectureEdge,
    ArchitectureGraph,
    ArchitectureNode,
    ArchitectureRequirements,
    EdgePayloadMetadata,
    SelectedArchitecturePattern,
    ServiceCustomizationResult,
    ServicePlacement,
    SuggestedServiceCustomization,
    ValidationSection,
)
from app.services.graph_validator import validate_graph


def _catalog_by_id(azure_service_catalog: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {str(service["id"]): service for service in azure_service_catalog if "id" in service}


def _graph_text(graph: ArchitectureGraph) -> str:
    return " ".join(
        f"{node.id} {node.label} {node.azure_service} {node.category} {node.layer}"
        for node in graph.nodes
    ).lower()


def _target_ids(graph: ArchitectureGraph, keywords: tuple[str, ...]) -> list[str]:
    matches: list[str] = []
    for node in graph.nodes:
        text = f"{node.id} {node.label} {node.azure_service} {node.category} {node.layer}".lower()
        if any(keyword in text for keyword in keywords):
            matches.append(node.id)
    return matches


def _deterministic_suggestions(
    requirements: ArchitectureRequirements,
    selected_pattern: SelectedArchitecturePattern,
    base_graph: ArchitectureGraph,
) -> ServiceCustomizationResult:
    suggestions: list[SuggestedServiceCustomization] = []
    notes: list[str] = []
    graph_text = _graph_text(base_graph)
    requirement_text = " ".join(
        [
            requirements.business_goal,
            " ".join(requirements.data_sources),
            " ".join(requirements.data_outputs),
            requirements.frequency,
            requirements.sensitivity,
        ]
    ).lower()

    def add(service_id: str, reasoning: str, layer: str, targets: list[str]) -> None:
        suggestions.append(
            SuggestedServiceCustomization(
                service_id=service_id,
                reasoning=reasoning,
                placement=ServicePlacement(layer=layer, connect_to=targets),
            )
        )

    if requirements.sensitivity.lower() == "pii" and "azure_key_vault" not in graph_text:
        add(
            "azure_key_vault",
            "PII data requires secure secrets, key, and certificate management.",
            "security",
            _target_ids(base_graph, ("function", "database", "postgres", "sql", "storage"))[:3],
        )

    if any(term in requirement_text for term in ("production", "prod", "monitor", "logging", "observability")):
        if "azure_monitor" not in graph_text:
            add(
                "azure_monitor",
                "Production readiness requires centralized platform monitoring and alerting.",
                "observability",
                _target_ids(base_graph, ("function", "service bus", "data factory", "database"))[:3],
            )
        if "application_insights" not in graph_text:
            add(
                "application_insights",
                "Application telemetry helps trace requests, failures, and dependencies.",
                "observability",
                _target_ids(base_graph, ("function", "api", "app service", "compute"))[:3],
            )

    event_or_reliability = any(
        term in requirement_text
        for term in ("event", "reliable", "reliability", "retry", "dead letter", "dead-letter", "queue")
    )
    has_event_edge = any(edge.flow_type.lower() in {"event", "event_driven", "async_event"} for edge in base_graph.edges)
    if (event_or_reliability or has_event_edge) and "azure_service_bus" not in graph_text:
        add(
            "azure_service_bus",
            "Event-driven flows benefit from queues, retries, and dead-letter handling.",
            "eventing",
            _target_ids(base_graph, ("event", "function", "compute", "processing"))[:3],
        )

    if (
        selected_pattern.pattern_id == "rag_pipeline"
        or any(term in requirement_text for term in ("rag", "search", "retrieval", "vector", "embedding"))
    ) and "azure_ai_search" not in graph_text:
        add(
            "azure_ai_search",
            "Search and RAG workloads require an approved retrieval or vector index service.",
            "retrieval",
            _target_ids(base_graph, ("function", "openai", "storage", "api"))[:3],
        )

    if not suggestions:
        notes.append("No additional catalog-approved services were required by the customization rules.")

    return ServiceCustomizationResult(
        suggested_services=suggestions,
        notes=notes,
        confidence="high" if suggestions else "medium",
    )


def suggest_service_customizations(
    requirements: ArchitectureRequirements,
    selected_pattern: SelectedArchitecturePattern,
    base_graph: ArchitectureGraph,
    azure_service_catalog: list[dict[str, Any]],
) -> ServiceCustomizationResult:
    """Return catalog-constrained service customization suggestions."""

    catalog_ids = set(_catalog_by_id(azure_service_catalog))
    provider_result = generate_json(
        system_prompt=(
            "Suggest optional service customizations using only approved Azure service IDs. "
            "Do not suggest duplicate services. Do not modify the base graph."
        ),
        user_prompt=(
            f"Requirements: {requirements.model_dump(mode='json')}; "
            f"Pattern: {selected_pattern.model_dump(mode='json')}; "
            f"Existing nodes: {[node.id for node in base_graph.nodes]}; "
            f"Approved service IDs: {sorted(catalog_ids)}"
        ),
        task_name="service_customization",
        response_model=ServiceCustomizationResult,
    )
    if provider_result:
        try:
            result = ServiceCustomizationResult.model_validate(provider_result)
        except ValueError:
            result = _deterministic_suggestions(requirements, selected_pattern, base_graph)
    else:
        result = _deterministic_suggestions(requirements, selected_pattern, base_graph)

    approved: list[SuggestedServiceCustomization] = []
    notes = list(result.notes)
    for suggestion in result.suggested_services:
        if suggestion.service_id not in catalog_ids:
            notes.append(f"Rejected unsupported service '{suggestion.service_id}'.")
            continue
        if any(node.id == suggestion.service_id for node in base_graph.nodes):
            notes.append(f"Skipped duplicate service '{suggestion.service_id}'.")
            continue
        approved.append(suggestion)

    return ServiceCustomizationResult(
        suggested_services=approved,
        notes=notes,
        confidence=result.confidence,
    )


def apply_service_customizations(
    base_graph: ArchitectureGraph,
    customizations: ServiceCustomizationResult,
    azure_service_catalog: list[dict[str, Any]],
) -> tuple[ArchitectureGraph, ServiceCustomizationResult]:
    """Apply only catalog-approved customizations and re-run validation."""

    catalog = _catalog_by_id(azure_service_catalog)
    graph = deepcopy(base_graph)
    notes = list(customizations.notes)
    existing_node_ids = {node.id for node in graph.nodes}

    for suggestion in customizations.suggested_services:
        service = catalog.get(suggestion.service_id)
        if not service:
            notes.append(f"Rejected unsupported service '{suggestion.service_id}'.")
            continue
        if suggestion.service_id in existing_node_ids:
            notes.append(f"Skipped duplicate service '{suggestion.service_id}'.")
            continue

        graph.nodes.append(
            ArchitectureNode(
                id=suggestion.service_id,
                label=str(service["name"]),
                azure_service=str(service["name"]),
                category=str(service.get("category", "service")),
                layer=suggestion.placement.layer,
                purpose=f"Optional catalog-approved service added for: {suggestion.reasoning}",
                inputs=[str(item) for item in service.get("typical_inputs", [])],
                outputs=[str(item) for item in service.get("typical_outputs", [])],
                security_notes=[str(item) for item in service.get("security_notes", [])],
                reasoning=f"{service['description']} {suggestion.reasoning}",
            )
        )
        existing_node_ids.add(suggestion.service_id)

        for target_id in suggestion.placement.connect_to:
            if target_id not in existing_node_ids or target_id == suggestion.service_id:
                notes.append(
                    f"Skipped edge from '{suggestion.service_id}' to missing target '{target_id}'."
                )
                continue
            graph.edges.append(
                ArchitectureEdge(
                    source=suggestion.service_id,
                    target=target_id,
                    label=f"{service['name']} supports {target_id}",
                    payload_metadata=EdgePayloadMetadata(
                        data_classification=graph.requirements.sensitivity,
                        format="Configuration metadata",
                        protocol="Azure managed service integration",
                        retry_strategy="Retry transient configuration or telemetry calls where applicable",
                        encryption="TLS in transit; service-managed encryption at rest where supported",
                        metadata={
                            "payload_example": {
                                "service_id": suggestion.service_id,
                                "target": target_id,
                                "purpose": suggestion.reasoning,
                            }
                        },
                    ),
                    flow_type="supporting_dependency",
                    description=f"{service['name']} is connected to {target_id} for {suggestion.reasoning}",
                )
            )

    graph.validation = ValidationSection()
    validation = validate_graph(graph)
    graph.validation = ValidationSection(
        warnings=validation.warnings,
        recommendations=validation.recommendations,
        missing_details=validation.critical_issues,
    )
    final_customizations = ServiceCustomizationResult(
        suggested_services=customizations.suggested_services,
        notes=notes,
        confidence=customizations.confidence,
    )
    return graph, final_customizations
