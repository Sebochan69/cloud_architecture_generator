"""Load deterministic Azure service and architecture pattern catalogs.

These JSON catalogs are intentionally static for now. Later AI planning phases
can use them as a constrained knowledge source for service and pattern selection.
"""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any


CATALOG_DIR = Path(__file__).resolve().parents[1] / "catalog"
SERVICES_FILE = CATALOG_DIR / "azure_services.json"
PATTERNS_FILE = CATALOG_DIR / "architecture_patterns.json"


class CatalogLoadError(ValueError):
    """Raised when a catalog file cannot be read or parsed."""


class CatalogItemNotFoundError(ValueError):
    """Raised when a requested catalog item ID does not exist."""


def _load_catalog(path: Path) -> list[dict[str, Any]]:
    try:
        with path.open("r", encoding="utf-8") as file:
            data = json.load(file)
    except json.JSONDecodeError as exc:
        raise CatalogLoadError(f"Catalog '{path.name}' contains invalid JSON.") from exc
    except OSError as exc:
        raise CatalogLoadError(f"Catalog '{path.name}' could not be read.") from exc

    if not isinstance(data, list) or not all(isinstance(item, dict) for item in data):
        raise CatalogLoadError(f"Catalog '{path.name}' must contain a list of objects.")

    return data


@lru_cache(maxsize=1)
def list_azure_services() -> list[dict[str, Any]]:
    """Return all supported Azure service catalog entries."""

    return _load_catalog(SERVICES_FILE)


def get_azure_service(service_id: str) -> dict[str, Any]:
    """Return one Azure service by catalog ID."""

    for service in list_azure_services():
        if service.get("id") == service_id:
            return service
    raise CatalogItemNotFoundError(f"Azure service '{service_id}' was not found.")


@lru_cache(maxsize=1)
def list_architecture_patterns() -> list[dict[str, Any]]:
    """Return all deterministic architecture pattern entries."""

    return _load_catalog(PATTERNS_FILE)


def get_architecture_pattern(pattern_id: str) -> dict[str, Any]:
    """Return one architecture pattern by catalog ID."""

    for pattern in list_architecture_patterns():
        if pattern.get("id") == pattern_id:
            return pattern
    raise CatalogItemNotFoundError(f"Architecture pattern '{pattern_id}' was not found.")
