"""AI-assisted architecture optimization suggestions.

The optimizer is suggestion-only. It never mutates graphs, and every proposed
service is validated against azure_services.json before reaching the frontend.
"""

from typing import Any

from app.ai.llm_client import generate_json
from app.models.architecture import (
    ArchitectureGraph,
    ArchitectureOptimizationResponse,
    ArchitectureOptimizationSuggestion,
    ValidationSummary,
)


def _catalog_by_id(azure_service_catalog: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {str(service["id"]): service for service in azure_service_catalog if "id" in service}


def _catalog_names(azure_service_catalog: list[dict[str, Any]]) -> set[str]:
    return {str(service.get("name", "")).lower() for service in azure_service_catalog}


def _node_text(graph: ArchitectureGraph) -> str:
    return " ".join(
        f"{node.id} {node.label} {node.azure_service} {node.category} {node.layer}"
        for node in graph.nodes
    ).lower()


def _service_present(graph: ArchitectureGraph, service_id: str, catalog: dict[str, dict[str, Any]]) -> bool:
    service = catalog.get(service_id)
    if not service:
        return False
    service_name = str(service["name"]).lower()
    return any(node.id == service_id or node.azure_service.lower() == service_name for node in graph.nodes)


def _first_node_id(graph: ArchitectureGraph, terms: tuple[str, ...]) -> str | None:
    for node in graph.nodes:
        text = f"{node.id} {node.label} {node.azure_service} {node.category} {node.layer}".lower()
        if any(term in text for term in terms):
            return node.id
    return None


def _add_service_suggestion(
    suggestions: list[ArchitectureOptimizationSuggestion],
    index: int,
    service_id: str,
    title: str,
    reasoning: str,
    impact: str,
    risk: str,
    confidence: str,
    layer: str,
    connect_to: list[str] | None = None,
) -> int:
    suggestions.append(
        ArchitectureOptimizationSuggestion(
            id=f"suggestion_{index:03d}",
            type="add_service",
            title=title,
            reasoning=reasoning,
            impact=impact,
            risk=risk,
            confidence=confidence,  # type: ignore[arg-type]
            proposed_change={
                "service_id": service_id,
                "layer": layer,
                "connect_to": connect_to or [],
            },
        )
    )
    return index + 1


def _deterministic_suggestions(
    graph: ArchitectureGraph,
    validation_result: ValidationSummary,
    azure_service_catalog: list[dict[str, Any]],
    architecture_patterns: list[dict[str, Any]],
) -> ArchitectureOptimizationResponse:
    catalog = _catalog_by_id(azure_service_catalog)
    graph_text = _node_text(graph)
    warnings = [*validation_result.critical_issues, *validation_result.warnings, *validation_result.recommendations]
    warning_text = " ".join(warnings).lower()
    suggestions: list[ArchitectureOptimizationSuggestion] = []
    index = 1

    if "key vault" in warning_text and not _service_present(graph, "azure_key_vault", catalog):
        targets = [
            node.id
            for node in graph.nodes
            if any(term in f"{node.azure_service} {node.category}".lower() for term in ("function", "database", "storage", "sql", "postgres"))
        ][:3]
        index = _add_service_suggestion(
            suggestions,
            index,
            "azure_key_vault",
            "Add Azure Key Vault",
            "Triggered by validation warning: sensitive data is marked as PII but no Key Vault or secrets management node exists.",
            "Improves secrets, key, and certificate management for sensitive architectures.",
            "Low",
            "high",
            "security",
            targets,
        )

    if ("monitoring" in warning_text or "logging" in warning_text or "observability" in warning_text) and not _service_present(graph, "azure_monitor", catalog):
        index = _add_service_suggestion(
            suggestions,
            index,
            "azure_monitor",
            "Add Azure Monitor",
            "Triggered by validation warning: no monitoring or logging node is present.",
            "Improves production readiness through metrics, logs, alerts, and operational dashboards.",
            "Low",
            "high",
            "observability",
            [node.id for node in graph.nodes[:4]],
        )

    if ("application telemetry" in warning_text or "observability" in warning_text) and not _service_present(graph, "application_insights", catalog):
        compute_node = _first_node_id(graph, ("function", "api", "compute", "worker"))
        index = _add_service_suggestion(
            suggestions,
            index,
            "application_insights",
            "Add Application Insights",
            "Triggered by observability architecture rule: application request and dependency telemetry should be captured.",
            "Improves tracing, performance monitoring, and failure diagnosis.",
            "Low",
            "medium",
            "observability",
            [compute_node] if compute_node else [],
        )

    if ("retry" in warning_text or "dead-letter" in warning_text or "queue" in warning_text) and not _service_present(graph, "azure_service_bus", catalog):
        target = _first_node_id(graph, ("function", "worker", "compute", "processing"))
        index = _add_service_suggestion(
            suggestions,
            index,
            "azure_service_bus",
            "Add Azure Service Bus",
            "Triggered by validation warning: event-driven flows need retry, queue, or dead-letter handling.",
            "Improves reliability by buffering work and supporting retry/dead-letter handling.",
            "Medium",
            "high",
            "messaging",
            [target] if target else [],
        )

    if "curated" in warning_text and "curated" not in graph_text:
        index = _add_service_suggestion(
            suggestions,
            index,
            "azure_blob_storage",
            "Add Curated Storage Layer",
            "Triggered by validation warning: data pipeline has no curated or processed storage layer.",
            "Improves data architecture by separating processed data from raw inputs.",
            "Low",
            "medium",
            "curated_storage",
            [],
        )

    if "raw storage" in warning_text and "raw" not in graph_text:
        index = _add_service_suggestion(
            suggestions,
            index,
            "azure_blob_storage",
            "Add Raw Storage Layer",
            "Triggered by validation warning: data pipeline has no raw storage layer.",
            "Improves lineage, replay, and ingestion auditability.",
            "Low",
            "medium",
            "raw_storage",
            [],
        )

    if ("reporting layer" in warning_text or "serving or reporting" in warning_text) and not _service_present(graph, "power_bi", catalog):
        analytics_source = _first_node_id(graph, ("synapse", "fabric", "analytics", "database", "postgres", "sql"))
        index = _add_service_suggestion(
            suggestions,
            index,
            "power_bi",
            "Add Power BI Reporting Layer",
            "Triggered by validation warning: analytics output exists but no serving or reporting layer is modeled.",
            "Provides a dashboard/reporting destination for business consumers.",
            "Low",
            "medium",
            "reporting",
            [analytics_source] if analytics_source else [],
        )

    catalog_service_names = _catalog_names(azure_service_catalog)
    for node in graph.nodes:
        if (
            node.azure_service.lower() not in catalog_service_names
            and node.category.lower() == "custom"
            and "custom" in node.azure_service.lower()
        ):
            suggestions.append(
                ArchitectureOptimizationSuggestion(
                    id=f"suggestion_{index:03d}",
                    type="update_node",
                    title=f"Replace unsupported custom node '{node.label}'",
                    reasoning="Triggered by catalog safety rule: unsupported custom services should be replaced with catalog-approved Azure services when possible.",
                    impact="Improves catalog alignment and reduces unsupported service assumptions.",
                    risk="Medium",
                    confidence="medium",
                    proposed_change={
                        "node_id": node.id,
                        "service_id": "azure_functions",
                    },
                )
            )
            index += 1

    if not suggestions and architecture_patterns:
        suggestions.append(
            ArchitectureOptimizationSuggestion(
                id="suggestion_001",
                type="update_node",
                title="Review architecture against pattern library",
                reasoning="No critical validation-driven optimization was found. Triggered by architecture pattern review rule.",
                impact="Keeps the planner aware that no automatic improvement is obvious from current deterministic signals.",
                risk="Low",
                confidence="low",
                proposed_change={},
            )
        )

    return ArchitectureOptimizationResponse(suggestions=suggestions[:8])


def _sanitize_provider_suggestions(
    response: ArchitectureOptimizationResponse,
    graph: ArchitectureGraph,
    azure_service_catalog: list[dict[str, Any]],
) -> ArchitectureOptimizationResponse:
    catalog = _catalog_by_id(azure_service_catalog)
    node_ids = {node.id for node in graph.nodes}
    sanitized: list[ArchitectureOptimizationSuggestion] = []

    for suggestion in response.suggestions:
        change = suggestion.proposed_change
        service_id = change.get("service_id")
        if suggestion.type in {"add_service", "update_node"} and service_id not in catalog:
            continue
        if suggestion.type == "add_edge":
            if change.get("source") not in node_ids or change.get("target") not in node_ids:
                continue
        if suggestion.type in {"update_edge", "remove_service"}:
            continue
        sanitized.append(suggestion)

    return ArchitectureOptimizationResponse(suggestions=sanitized)


def suggest_architecture_optimizations(
    architecture_graph: ArchitectureGraph,
    validation_result: ValidationSummary,
    azure_service_catalog: list[dict[str, Any]],
    architecture_patterns: list[dict[str, Any]],
) -> ArchitectureOptimizationResponse:
    """Suggest safe graph improvements without applying them."""

    provider_result = generate_json(
        system_prompt=(
            "Suggest architecture optimizations without applying changes. "
            "Any add_service or update_node suggestion must use a catalog-approved service_id. "
            "Any add_edge suggestion must reference existing node IDs. Cite the warning or rule that triggered each suggestion."
        ),
        user_prompt=(
            f"Graph: {architecture_graph.model_dump(mode='json')}; "
            f"Validation: {validation_result.model_dump(mode='json')}; "
            f"Catalog IDs: {[service.get('id') for service in azure_service_catalog]}; "
            f"Patterns: {[pattern.get('id') for pattern in architecture_patterns]}"
        ),
        task_name="architecture_optimizer",
        response_model=ArchitectureOptimizationResponse,
    )
    if provider_result:
        try:
            provider_response = ArchitectureOptimizationResponse.model_validate(provider_result)
            sanitized = _sanitize_provider_suggestions(
                provider_response,
                architecture_graph,
                azure_service_catalog,
            )
            if sanitized.suggestions:
                return sanitized
        except ValueError:
            pass

    return _deterministic_suggestions(
        architecture_graph,
        validation_result,
        azure_service_catalog,
        architecture_patterns,
    )
