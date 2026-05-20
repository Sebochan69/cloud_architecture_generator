"""Template API routes for deterministic architecture graph access."""

from fastapi import APIRouter, HTTPException, status

from app.models.architecture import (
    ArchitectureGraph,
    TemplateListResponse,
    TemplateValidationResponse,
)
from app.services.graph_validator import validate_graph
from app.services.template_loader import (
    TemplateLoadError,
    TemplateNotFoundError,
    list_templates,
    load_template,
)

router = APIRouter(prefix="/templates", tags=["templates"])


@router.get("", response_model=TemplateListResponse)
def get_templates() -> TemplateListResponse:
    """Return frontend-ready summaries for all predefined templates."""

    try:
        return TemplateListResponse(templates=list_templates())
    except TemplateLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc


@router.get("/{template_id}", response_model=ArchitectureGraph)
def get_template(template_id: str) -> ArchitectureGraph:
    """Return a validated architecture graph JSON template."""

    try:
        return load_template(template_id)
    except TemplateNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except TemplateLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc


@router.post("/{template_id}/validate", response_model=TemplateValidationResponse)
def validate_template(template_id: str) -> TemplateValidationResponse:
    """Validate a predefined graph and return summary plus graph JSON."""

    try:
        graph = load_template(template_id)
    except TemplateNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except TemplateLoadError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    return TemplateValidationResponse(
        template_id=template_id,
        summary=validate_graph(graph),
        graph=graph,
    )
