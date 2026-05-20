"""Deterministic architecture graph generation from catalog patterns.

This service does not use AI. It maps a selected architecture pattern and its
recommended catalog services into the existing ArchitectureGraph schema.
"""

from typing import Any

from app.models.architecture import (
    ArchitectureEdge,
    ArchitectureGenerationResponse,
    ArchitectureGraph,
    ArchitectureGroup,
    ArchitectureNode,
    ArchitectureRequirements,
    EdgePayloadMetadata,
    ExportSupport,
    ProjectMetadata,
    Requirements,
    ValidationSection,
)
from app.services.catalog_loader import (
    CatalogItemNotFoundError,
    get_architecture_pattern,
    get_azure_service,
)
from app.services.graph_validator import validate_graph


class ArchitectureGenerationError(ValueError):
    """Raised when deterministic graph generation cannot complete."""


def _slug(value: str) -> str:
    return (
        value.lower()
        .strip()
        .replace("/", "_")
        .replace(" ", "_")
        .replace("-", "_")
    )


def _service_layer(service: dict[str, Any], pattern_layers: list[str], index: int) -> str:
    category = str(service.get("category", "")).lower()
    category_layer_map = {
        "storage": "ingestion",
        "data_integration": "ingestion",
        "eventing": "eventing",
        "messaging": "eventing",
        "compute": "processing",
        "ai_service": "processing",
        "database": "persistence",
        "search": "retrieval",
        "analytics": "serving",
        "reporting": "presentation",
        "security": "security",
        "observability": "observability",
    }
    if category in category_layer_map:
        return category_layer_map[category]
    if pattern_layers:
        return pattern_layers[min(index, len(pattern_layers) - 1)]
    return "architecture"


def _flow_type(source_service: dict[str, Any], target_service: dict[str, Any], requirements: ArchitectureRequirements) -> str:
    source_category = str(source_service.get("category", "")).lower()
    target_category = str(target_service.get("category", "")).lower()
    frequency = requirements.frequency.lower()
    if source_category in {"eventing", "messaging"} or target_category in {"eventing", "messaging"}:
        return "event"
    if "event" in frequency:
        return "event"
    if target_category == "database":
        return "database_write"
    if target_category in {"analytics", "reporting", "search"}:
        return "query"
    if source_category == "data_integration":
        return "batch_extract"
    return "request_response"


def _edge_label(pattern: dict[str, Any], index: int) -> str:
    typical_flow = [str(item) for item in pattern.get("typical_flow", [])]
    if index + 1 < len(typical_flow):
        return f"{typical_flow[index]} to {typical_flow[index + 1]}"
    if typical_flow:
        return typical_flow[min(index, len(typical_flow) - 1)]
    return "Data flow"


def _node_purpose(service: dict[str, Any], pattern: dict[str, Any], index: int) -> str:
    typical_flow = [str(item) for item in pattern.get("typical_flow", [])]
    flow_step = typical_flow[min(index, len(typical_flow) - 1)] if typical_flow else service["name"]
    use_cases = ", ".join(service.get("common_use_cases", [])[:2])
    return f"Supports the '{flow_step}' step for {pattern['name']}. Common use cases: {use_cases}."


def _build_nodes(
    pattern: dict[str, Any],
    services: list[dict[str, Any]],
    requirements: ArchitectureRequirements,
) -> list[ArchitectureNode]:
    layers = [str(layer) for layer in pattern.get("required_layers", [])]
    nodes: list[ArchitectureNode] = []
    for index, service in enumerate(services):
        layer = _service_layer(service, layers, index)
        typical_inputs = [str(item) for item in service.get("typical_inputs", [])]
        typical_outputs = [str(item) for item in service.get("typical_outputs", [])]
        security_notes = [str(item) for item in service.get("security_notes", [])]
        nodes.append(
            ArchitectureNode(
                id=str(service["id"]),
                label=str(service["name"]),
                azure_service=str(service["name"]),
                category=str(service.get("category", "service")),
                layer=layer,
                purpose=_node_purpose(service, pattern, index),
                inputs=typical_inputs or requirements.data_sources,
                outputs=typical_outputs or requirements.data_outputs,
                security_notes=security_notes,
                reasoning=(
                    f"{service['description']} Selected because pattern "
                    f"'{pattern['name']}' recommends this service for: {pattern['description']}"
                ),
            )
        )
    return nodes


def _build_edges(
    pattern: dict[str, Any],
    services: list[dict[str, Any]],
    requirements: ArchitectureRequirements,
) -> list[ArchitectureEdge]:
    edges: list[ArchitectureEdge] = []
    sensitivity = requirements.sensitivity or "internal"
    for index, (source_service, target_service) in enumerate(zip(services, services[1:])):
        label = _edge_label(pattern, index)
        payload_format = " / ".join(str(item) for item in source_service.get("typical_outputs", [])[:2]) or "JSON"
        flow_type = _flow_type(source_service, target_service, requirements)
        retry_strategy = (
            "Use broker retry and dead-letter handling"
            if flow_type == "event"
            else "Retry transient failures with idempotency where applicable"
        )
        edges.append(
            ArchitectureEdge(
                source=str(source_service["id"]),
                target=str(target_service["id"]),
                label=label,
                payload_metadata=EdgePayloadMetadata(
                    data_classification=sensitivity,
                    format=payload_format,
                    protocol="Azure managed service integration",
                    retry_strategy=retry_strategy,
                    encryption="TLS in transit; service-managed encryption at rest where supported",
                    metadata={
                        "payload_example": {
                            "source": source_service["id"],
                            "target": target_service["id"],
                            "flow_step": label,
                            "volume": requirements.volume,
                        }
                    },
                ),
                flow_type=flow_type,
                description=f"Moves data from {source_service['name']} to {target_service['name']} for {pattern['name']}.",
            )
        )
    return edges


def _build_groups(nodes: list[ArchitectureNode]) -> list[ArchitectureGroup]:
    groups: list[ArchitectureGroup] = []
    for layer in dict.fromkeys(node.layer for node in nodes):
        layer_nodes = [node.id for node in nodes if node.layer == layer]
        groups.append(
            ArchitectureGroup(
                id=f"{_slug(layer)}_group",
                label=f"{layer.replace('_', ' ').title()} Layer",
                layer=layer,
                node_ids=layer_nodes,
                description=f"Generated group for {layer} services.",
            )
        )
    return groups


def generate_architecture_from_pattern(
    pattern_id: str,
    requirements: ArchitectureRequirements,
) -> ArchitectureGenerationResponse:
    """Generate a deterministic architecture graph from a selected pattern."""

    try:
        pattern = get_architecture_pattern(pattern_id)
        services = [get_azure_service(service_id) for service_id in pattern["recommended_services"]]
    except CatalogItemNotFoundError as exc:
        raise ArchitectureGenerationError(str(exc)) from exc
    except KeyError as exc:
        raise ArchitectureGenerationError(f"Pattern '{pattern_id}' is missing required field {exc}.") from exc

    nodes = _build_nodes(pattern, services, requirements)
    graph = ArchitectureGraph(
        template_id=f"generated_{pattern_id}",
        project=ProjectMetadata(
            name=f"Generated {pattern['name']}",
            description=f"Deterministic graph generated from pattern '{pattern_id}'.",
            cloud_provider="Azure",
            architecture_type=str(pattern["name"]),
            assumptions=[
                "Graph was generated deterministically from the pattern library and Azure service catalog.",
                "Service selection follows the pattern recommended_services list.",
            ],
            open_questions=[
                "Confirm network topology, compliance constraints, and non-functional requirements.",
                "Confirm exact SKU, region, backup, and retention policies before production.",
            ],
        ),
        requirements=Requirements(
            business_goal=requirements.business_goal,
            data_sources=requirements.data_sources,
            outputs=requirements.data_outputs,
            frequency=requirements.frequency,
            sensitivity=requirements.sensitivity,
        ),
        nodes=nodes,
        edges=_build_edges(pattern, services, requirements),
        groups=_build_groups(nodes),
        validation=ValidationSection(),
        export_support=ExportSupport(
            supported_export_types=["json", "react_flow", "drawio", "html_walkthrough"]
        ),
    )
    validation = validate_graph(graph)
    graph.validation = ValidationSection(
        warnings=validation.warnings,
        recommendations=validation.recommendations,
        missing_details=validation.critical_issues,
    )
    return ArchitectureGenerationResponse(graph=graph, validation=validation)
