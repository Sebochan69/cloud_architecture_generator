"""Deterministic architecture graph validation service.

The validator catches structural issues and planning risks before any rendering,
export, or future AI-assisted workflow consumes the graph.
"""

from collections import Counter

from app.models.architecture import ArchitectureGraph, ValidationSummary


MONITORING_KEYWORDS = ("monitor", "log", "observability", "application insights")
IDENTITY_KEYWORDS = ("auth", "identity", "entra", "active directory", "aad", "oauth", "login")
KEY_VAULT_KEYWORDS = ("key vault", "secret", "secrets", "managed hsm")
QUEUE_KEYWORDS = ("queue", "service bus", "event hub", "storage queue", "dead-letter", "dead letter")
BACKUP_KEYWORDS = ("backup", "restore", "recovery", "replication", "geo-redundant", "dr")
PROCESSING_KEYWORDS = ("function", "worker", "compute", "processing", "transformation", "databricks")
STORAGE_KEYWORDS = ("storage", "database", "postgres", "sql", "data lake", "blob", "vector")
ANALYTICS_KEYWORDS = ("analytics", "dashboard", "report", "power bi", "synapse")
SERVING_KEYWORDS = ("serving", "presentation", "dashboard", "report", "analytics", "api")
PII_KEYWORDS = ("pii", "personal data", "personally identifiable")


def _node_text(graph: ArchitectureGraph) -> str:
    """Searchable graph text used for broad deterministic risk checks."""

    return " ".join(
        " ".join(
            [
                node.id,
                node.label,
                node.azure_service,
                node.category,
                node.layer,
                node.purpose,
                " ".join(node.security_notes),
                node.reasoning,
            ]
        ).lower()
        for node in graph.nodes
    )


def _requirements_text(graph: ArchitectureGraph) -> str:
    return " ".join(
        [
            graph.project.name,
            graph.project.description,
            graph.project.architecture_type,
            graph.requirements.business_goal,
            graph.requirements.sensitivity,
            " ".join(graph.requirements.data_sources),
            " ".join(graph.requirements.outputs),
        ]
    ).lower()


def _has_any(text: str, keywords: tuple[str, ...]) -> bool:
    return any(keyword in text for keyword in keywords)


def _has_key_management_node(graph: ArchitectureGraph) -> bool:
    """Detect actual key/secrets management services, not generic note text."""

    return any(
        _has_any(
            f"{node.id} {node.label} {node.azure_service} {node.category}".lower(),
            KEY_VAULT_KEYWORDS,
        )
        for node in graph.nodes
    )


def _has_payload_example(metadata: dict[str, object]) -> bool:
    example_keys = {"example", "payload_example", "sample", "sample_payload", "schema_example"}
    return any(key in metadata and bool(metadata[key]) for key in example_keys)


def _score(
    critical_issues: list[str],
    warnings: list[str],
    recommendations: list[str],
) -> int:
    score = 100
    score -= 15 * len(set(critical_issues))
    score -= 5 * len(set(warnings))
    score -= 2 * len(set(recommendations))
    return max(score, 0)


def validate_graph(graph: ArchitectureGraph) -> ValidationSummary:
    """Validate graph references and production-readiness architecture risks."""

    warnings: list[str] = list(graph.validation.warnings)
    recommendations: list[str] = list(graph.validation.recommendations)
    critical_issues: list[str] = list(graph.validation.missing_details)

    node_ids = [node.id for node in graph.nodes]
    id_counts = Counter(node_ids)
    duplicate_ids = sorted(node_id for node_id, count in id_counts.items() if count > 1)
    if duplicate_ids:
        critical_issues.append(f"Duplicate node IDs found: {', '.join(duplicate_ids)}.")

    node_id_set = set(node_ids)

    for edge in graph.edges:
        if edge.source not in node_id_set:
            critical_issues.append(f"Edge '{edge.label}' source '{edge.source}' does not exist.")
        if edge.target not in node_id_set:
            critical_issues.append(f"Edge '{edge.label}' target '{edge.target}' does not exist.")

    for group in graph.groups:
        unknown_group_nodes = sorted(node_id for node_id in group.node_ids if node_id not in node_id_set)
        if unknown_group_nodes:
            critical_issues.append(
                f"Group '{group.id}' references missing node IDs: {', '.join(unknown_group_nodes)}."
            )

    graph_text = _node_text(graph)
    requirements_text = _requirements_text(graph)

    if not _has_any(graph_text, IDENTITY_KEYWORDS):
        warnings.append("No authentication or identity component is present.")
        recommendations.append("Add Microsoft Entra ID or another explicit identity boundary.")

    for node in graph.nodes:
        if not node.security_notes:
            warnings.append(f"Node '{node.id}' has no security notes.")
        node_text = f"{node.azure_service} {node.category} {node.layer} {node.label}".lower()
        if _has_any(node_text, STORAGE_KEYWORDS) and not node.security_notes:
            warnings.append(f"Storage or database node '{node.id}' has no security notes.")

    if _has_any(requirements_text, PII_KEYWORDS) and not _has_key_management_node(graph):
        warnings.append("Sensitive data is marked as PII but no Key Vault or secrets management node exists.")
        recommendations.append("Add Azure Key Vault for secrets, keys, and certificate management.")

    has_monitoring = _has_any(graph_text, MONITORING_KEYWORDS)
    if not has_monitoring:
        warnings.append("No monitoring or logging node is present in the architecture graph.")
        recommendations.append("Add Azure Monitor or Application Insights for observability.")

    has_queue_or_dead_letter = _has_any(graph_text, QUEUE_KEYWORDS)
    has_event_flow = False
    for edge in graph.edges:
        is_event_flow = edge.flow_type.lower() in {"event", "event_driven", "async_event"}
        has_event_flow = has_event_flow or is_event_flow
        edge_reliability_text = " ".join(
            [
                edge.payload_metadata.retry_strategy or "",
                str(edge.payload_metadata.metadata),
                edge.description,
            ]
        ).lower()
        has_retry_or_dead_letter = bool(edge.payload_metadata.retry_strategy) or _has_any(
            edge_reliability_text,
            QUEUE_KEYWORDS,
        )
        if is_event_flow and not (has_retry_or_dead_letter or has_queue_or_dead_letter):
            warnings.append(
                f"Event flow '{edge.label}' has no retry, queue, or dead-letter mechanism."
            )
            recommendations.append(
                "Add a queue, dead-letter path, or explicit retry strategy for event-driven flows."
            )
        if not edge.payload_metadata:
            warnings.append(f"Edge '{edge.label}' does not include payload metadata.")
        elif not _has_payload_example(edge.payload_metadata.metadata):
            warnings.append(f"Edge '{edge.label}' is missing a payload example.")
            recommendations.append("Add payload examples to edge metadata for documentation and testing.")

    event_reliability_text = " ".join(
        f"{edge.payload_metadata.retry_strategy or ''} {edge.description} {edge.payload_metadata.metadata}"
        for edge in graph.edges
        if edge.flow_type.lower() in {"event", "event_driven", "async_event"}
    ).lower()
    if has_event_flow and not (has_queue_or_dead_letter or _has_any(event_reliability_text, QUEUE_KEYWORDS)):
        warnings.append("Event-driven flows exist but no queue, retry, or dead-letter mechanism is modeled.")

    if not _has_any(f"{graph_text} {requirements_text}", BACKUP_KEYWORDS):
        warnings.append("No backup, restore, or recovery note is present.")
        recommendations.append("Document backup, restore, and recovery objectives for production readiness.")

    processing_nodes = [
        node
        for node in graph.nodes
        if _has_any(
            f"{node.id} {node.label} {node.azure_service} {node.category} {node.layer}".lower(),
            PROCESSING_KEYWORDS,
        )
    ]
    if len(processing_nodes) == 1:
        warnings.append("Architecture has only one critical processing node.")
        recommendations.append("Assess scaling, failover, and retry behavior for the processing tier.")

    is_data_pipeline = _has_any(requirements_text, ("pipeline", "etl", "data", "analytics"))
    if is_data_pipeline:
        if "raw" not in graph_text:
            warnings.append("Data pipeline has no raw storage layer.")
            recommendations.append("Add a raw landing zone for lineage and replay.")
        if not _has_any(graph_text, ("curated", "processed", "transformed", "serving storage")):
            warnings.append("Data pipeline has no curated or processed storage layer.")
            recommendations.append("Add a curated storage layer for governed downstream consumption.")

    has_analytics_output = _has_any(requirements_text, ANALYTICS_KEYWORDS)
    if has_analytics_output and not _has_any(graph_text, SERVING_KEYWORDS):
        warnings.append("Analytics output exists but no serving or reporting layer is modeled.")
        recommendations.append("Add a reporting, dashboard, API, or serving layer for consumers.")

    unique_critical = sorted(set(critical_issues))
    unique_warnings = sorted(set(warnings))
    unique_recommendations = sorted(set(recommendations))

    return ValidationSummary(
        is_valid=not unique_critical,
        score=_score(unique_critical, unique_warnings, unique_recommendations),
        node_count=len(graph.nodes),
        edge_count=len(graph.edges),
        group_count=len(graph.groups),
        warnings=unique_warnings,
        recommendations=unique_recommendations,
        critical_issues=unique_critical,
        missing_details=unique_critical,
    )
