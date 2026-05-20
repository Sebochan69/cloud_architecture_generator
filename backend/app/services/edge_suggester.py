"""Deterministic edge suggestions for manually edited architecture graphs.

Suggestions are based on catalog metadata and local connection rules. They do
not mutate the graph; the frontend must ask the user to approve each edge.
"""

import json
from pathlib import Path
from typing import Any

from app.models.architecture import ArchitectureGraph, EdgeSuggestion, EdgeSuggestionResponse
from app.services.catalog_loader import list_azure_services


RULES_PATH = Path(__file__).resolve().parents[1] / "catalog" / "service_connection_rules.json"


CATEGORY_ALIASES = {
    "ai_service": "ai",
    "search": "vector_db",
    "eventing": "eventing",
    "messaging": "queue",
    "observability": "monitor",
    "reporting": "analytics",
    "data_integration": "ingestion",
    "processing": "worker",
    "orchestration": "ingestion",
}


def _load_rules() -> list[dict[str, str]]:
    with RULES_PATH.open("r", encoding="utf-8") as file:
        data = json.load(file)
    return [rule for rule in data.get("rules", []) if isinstance(rule, dict)]


def _canonical_category(value: str) -> str:
    lowered = value.strip().lower()
    return CATEGORY_ALIASES.get(lowered, lowered)


def _node_category(node_text: str) -> str:
    lowered = node_text.lower()
    if any(term in lowered for term in ("service bus", "queue", "messaging")):
        return "queue"
    if any(term in lowered for term in ("event grid", "eventing")):
        return "eventing"
    if any(term in lowered for term in ("function", "worker", "compute")):
        return "compute"
    if any(term in lowered for term in ("monitor", "application insights", "observability")):
        return "monitor"
    if any(term in lowered for term in ("search", "vector")):
        return "vector_db"
    if any(term in lowered for term in ("openai", "document intelligence", "ai")):
        return "ai"
    if any(term in lowered for term in ("storage", "blob", "data lake")):
        return "storage"
    if any(term in lowered for term in ("database", "postgres", "sql", "cosmos")):
        return "database"
    if any(term in lowered for term in ("power bi", "fabric", "synapse", "analytics")):
        return "analytics"
    return "unknown"


def _service_catalog_by_name() -> dict[str, dict[str, Any]]:
    return {str(service["name"]).lower(): service for service in list_azure_services()}


def _service_catalog_by_id() -> dict[str, dict[str, Any]]:
    return {str(service["id"]).lower(): service for service in list_azure_services()}


def _node_profile(node: Any) -> dict[str, Any]:
    catalog_by_name = _service_catalog_by_name()
    catalog_by_id = _service_catalog_by_id()
    service = catalog_by_id.get(str(node.id).lower()) or catalog_by_name.get(
        str(node.azure_service).lower()
    )
    category = (
        _canonical_category(str(service["category"]))
        if service and service.get("category")
        else _canonical_category(node.category)
    )
    inferred = _node_category(
        f"{node.id} {node.label} {node.azure_service} {node.category} {node.layer}"
    )
    if category == "unknown":
        category = inferred
    return {
        "id": node.id,
        "service_name": node.azure_service,
        "category": category,
        "pairs_well_with": [str(item) for item in service.get("pairs_well_with", [])] if service else [],
    }


def _has_edge(graph: ArchitectureGraph, source: str, target: str) -> bool:
    return any(edge.source == source and edge.target == target for edge in graph.edges)


def _rule_matches(rule: dict[str, str], source: dict[str, Any], target: dict[str, Any]) -> bool:
    source_service = rule.get("source_service")
    target_service = rule.get("target_service")
    source_category = rule.get("source_category")
    target_category = rule.get("target_category")

    if source_service and source_service.lower() != str(source["service_name"]).lower():
        return False
    if target_service and target_service.lower() != str(target["service_name"]).lower():
        return False
    if source_category and _canonical_category(source_category) != source["category"]:
        return False
    if target_category:
        canonical_target = _canonical_category(target_category)
        if canonical_target != "all" and canonical_target != target["category"]:
            return False
    return True


def _pairing_suggestion(source: dict[str, Any], target: dict[str, Any]) -> EdgeSuggestion | None:
    target_id = str(target["id"]).lower()
    target_service = str(target["service_name"]).lower()
    source_pairs = {item.lower() for item in source["pairs_well_with"]}
    if target_id in source_pairs or target_service in source_pairs:
        return EdgeSuggestion(
            source=source["id"],
            target=target["id"],
            reason=f"{source['service_name']} commonly pairs with {target['service_name']}.",
            confidence="high",
        )
    return None


def suggest_edges(graph: ArchitectureGraph, selected_node_id: str) -> EdgeSuggestionResponse:
    """Suggest likely edges involving the selected node."""

    selected_node = next((node for node in graph.nodes if node.id == selected_node_id), None)
    if not selected_node:
        return EdgeSuggestionResponse(suggestions=[])

    rules = _load_rules()
    selected = _node_profile(selected_node)
    other_profiles = [_node_profile(node) for node in graph.nodes if node.id != selected_node_id]
    suggestions: dict[tuple[str, str], EdgeSuggestion] = {}

    for other in other_profiles:
        candidates = ((selected, other), (other, selected))
        for source, target in candidates:
            if _has_edge(graph, source["id"], target["id"]):
                continue

            paired = _pairing_suggestion(source, target)
            if paired:
                suggestions[(paired.source, paired.target)] = paired

            for rule in rules:
                if _rule_matches(rule, source, target):
                    confidence = "high" if rule.get("source_service") or rule.get("target_service") else "medium"
                    suggestion = EdgeSuggestion(
                        source=source["id"],
                        target=target["id"],
                        reason=str(rule.get("reason", "Catalog connection rule matched.")),
                        confidence=confidence,
                    )
                    current = suggestions.get((suggestion.source, suggestion.target))
                    if not current or current.confidence != "high":
                        suggestions[(suggestion.source, suggestion.target)] = suggestion

    ordered = sorted(
        suggestions.values(),
        key=lambda item: (
            {"high": 0, "medium": 1, "low": 2}[item.confidence],
            item.source,
            item.target,
        ),
    )
    return EdgeSuggestionResponse(suggestions=ordered[:8])
