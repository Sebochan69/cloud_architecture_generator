"""Catalog API routes for deterministic architecture knowledge browsing."""

from typing import Any

from fastapi import APIRouter, HTTPException, status

from app.services.catalog_loader import (
    CatalogItemNotFoundError,
    CatalogLoadError,
    get_architecture_pattern,
    get_azure_service,
    list_architecture_patterns,
    list_azure_services,
)

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("/services")
def get_services() -> dict[str, list[dict[str, Any]]]:
    """Return all Azure services in the deterministic catalog."""

    try:
        return {"services": list_azure_services()}
    except CatalogLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc


@router.get("/services/{service_id}")
def get_service(service_id: str) -> dict[str, Any]:
    """Return one Azure service catalog entry."""

    try:
        return get_azure_service(service_id)
    except CatalogItemNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except CatalogLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc


@router.get("/patterns")
def get_patterns() -> dict[str, list[dict[str, Any]]]:
    """Return all architecture patterns in the deterministic catalog."""

    try:
        return {"patterns": list_architecture_patterns()}
    except CatalogLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc


@router.get("/patterns/{pattern_id}")
def get_pattern(pattern_id: str) -> dict[str, Any]:
    """Return one architecture pattern catalog entry."""

    try:
        return get_architecture_pattern(pattern_id)
    except CatalogItemNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except CatalogLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
