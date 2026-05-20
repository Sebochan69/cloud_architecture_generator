"""Architecture generation, validation, persistence, and suggestion routes.

AI may extract requirements, select patterns, suggest additions, and generate
reports, but deterministic graph generation and validation remain authoritative.
"""

from fastapi import APIRouter, HTTPException, status

from app.ai.pattern_selector import select_pattern
from app.ai.requirement_extractor import extract_requirements
from app.ai.architecture_optimizer import suggest_architecture_optimizations
from app.ai.documentation_generator import generate_architecture_documentation
from app.ai.reasoning_reporter import generate_reasoning_report
from app.ai.service_customizer import apply_service_customizations, suggest_service_customizations
from app.models.architecture import (
    ArchitectureGenerationRequest,
    ArchitectureGenerationResponse,
    ArchitectureDocumentationRequest,
    ArchitectureDocumentationResponse,
    ArchitectureOptimizationRequest,
    ArchitectureOptimizationResponse,
    ArchitectureRequirements,
    CustomArchitectureValidationRequest,
    EdgeSuggestionRequest,
    EdgeSuggestionResponse,
    PromptArchitectureClarificationRequest,
    PromptArchitectureRequest,
    PromptArchitectureResponse,
    SavedArchitecture,
    SavedArchitectureCreate,
    SavedArchitectureListResponse,
    SelectedArchitecturePattern,
    ValidationSummary,
)
from app.services.architecture_store import (
    ArchitectureStoreError,
    delete_architecture,
    get_architecture,
    list_architectures,
    save_architecture,
)
from app.services.catalog_loader import list_architecture_patterns, list_azure_services
from app.services.edge_suggester import suggest_edges
from app.services.architecture_generator import (
    ArchitectureGenerationError,
    generate_architecture_from_pattern,
)
from app.services.graph_validator import validate_graph

router = APIRouter(prefix="/architectures", tags=["architectures"])


def _missing_requirement_questions(requirements: ArchitectureRequirements) -> list[str]:
    """Return questions for missing fields that would make generation weak."""

    questions: list[str] = []
    if requirements.frequency == "unknown":
        questions.append("Is this a batch, real-time, event-driven, or hybrid pipeline?")
    if not requirements.data_sources or requirements.data_sources == ["unknown source"]:
        questions.append("What type of data will be processed and where does it come from?")
    if not requirements.data_outputs or requirements.data_outputs == ["unknown output"]:
        questions.append("What outputs should the architecture produce?")
    return questions


def _clarifying_questions(
    requirements: ArchitectureRequirements,
    selected_pattern: SelectedArchitecturePattern,
) -> list[str]:
    """Combine pattern-selection and requirement-completeness questions."""

    questions = [
        *selected_pattern.clarifying_questions,
        *_missing_requirement_questions(requirements),
    ]
    if requirements.sensitivity == "unknown":
        questions.append("Does the system handle PII, confidential, internal, or public data?")

    deduped: list[str] = []
    for question in questions:
        if question and question not in deduped:
            deduped.append(question)
    return deduped


def _needs_clarification(
    requirements: ArchitectureRequirements,
    selected_pattern: SelectedArchitecturePattern,
) -> bool:
    """Gate graph generation when selection confidence or core inputs are weak."""

    return selected_pattern.confidence == "low" or bool(_missing_requirement_questions(requirements))


def _generate_from_prompt_context(prompt_context: str) -> PromptArchitectureResponse:
    """Shared prompt-to-graph flow used by initial and clarified requests."""

    requirements = extract_requirements(prompt_context)
    selected_pattern = select_pattern(prompt_context, requirements)
    clarifying_questions = _clarifying_questions(requirements, selected_pattern)

    if _needs_clarification(requirements, selected_pattern) or not selected_pattern.pattern_id:
        return PromptArchitectureResponse(
            status="needs_clarification",
            extracted_requirements=requirements,
            selected_pattern=selected_pattern,
            clarifying_questions=clarifying_questions,
            base_architecture_graph=None,
            customizations=None,
            final_architecture_graph=None,
            validation=None,
            reasoning_report=None,
        )

    try:
        generated = generate_architecture_from_pattern(selected_pattern.pattern_id, requirements)
    except ArchitectureGenerationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    catalog = list_azure_services()
    customizations = suggest_service_customizations(
        requirements=requirements,
        selected_pattern=selected_pattern,
        base_graph=generated.graph,
        azure_service_catalog=catalog,
    )
    final_graph, applied_customizations = apply_service_customizations(
        base_graph=generated.graph,
        customizations=customizations,
        azure_service_catalog=catalog,
    )
    final_validation = validate_graph(final_graph)
    reasoning_report = generate_reasoning_report(
        requirements=requirements,
        selected_pattern=selected_pattern,
        graph=final_graph,
        validation=final_validation,
        customizations=applied_customizations,
    )

    return PromptArchitectureResponse(
        status="generated",
        extracted_requirements=requirements,
        selected_pattern=selected_pattern,
        clarifying_questions=[],
        base_architecture_graph=generated.graph,
        customizations=applied_customizations,
        final_architecture_graph=final_graph,
        validation=final_validation,
        reasoning_report=reasoning_report,
    )


@router.post("/generate", response_model=ArchitectureGenerationResponse)
def generate_architecture(request: ArchitectureGenerationRequest) -> ArchitectureGenerationResponse:
    """Generate an ArchitectureGraph from a selected deterministic pattern."""

    try:
        return generate_architecture_from_pattern(request.pattern_id, request.requirements)
    except ArchitectureGenerationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/generate-from-prompt", response_model=PromptArchitectureResponse)
def generate_architecture_from_prompt(request: PromptArchitectureRequest) -> PromptArchitectureResponse:
    """Extract requirements, select an approved pattern, then deterministically generate.

    AI is allowed only at the requirement extraction and pattern selection boundary.
    The final ArchitectureGraph is still produced by architecture_generator.py.
    """

    return _generate_from_prompt_context(request.prompt)


@router.post("/generate-from-prompt-with-clarifications", response_model=PromptArchitectureResponse)
def generate_architecture_from_prompt_with_clarifications(
    request: PromptArchitectureClarificationRequest,
) -> PromptArchitectureResponse:
    """Retry prompt generation after the user answers clarifying questions."""

    clarification_context = "\n".join(
        f"Clarifying question: {item.question}\nAnswer: {item.answer}"
        for item in request.clarifications
        if item.answer.strip()
    )
    combined_context = f"{request.original_prompt}\n\n{clarification_context}".strip()
    return _generate_from_prompt_context(combined_context)


@router.post("/save", response_model=SavedArchitecture)
def save_architecture_record(payload: SavedArchitectureCreate) -> SavedArchitecture:
    """Persist the current architecture graph to local JSON storage."""

    try:
        return save_architecture(payload)
    except ArchitectureStoreError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.post("/validate-custom", response_model=ValidationSummary)
def validate_custom_architecture(
    request: CustomArchitectureValidationRequest,
) -> ValidationSummary:
    """Validate the current edited graph without loading a predefined template."""

    return validate_graph(request.architecture_graph)


@router.post("/suggest-edges", response_model=EdgeSuggestionResponse)
def suggest_architecture_edges(request: EdgeSuggestionRequest) -> EdgeSuggestionResponse:
    """Suggest likely edges involving the selected node for manual approval."""

    return suggest_edges(request.architecture_graph, request.selected_node_id)


@router.post("/suggest-optimizations", response_model=ArchitectureOptimizationResponse)
def suggest_optimization_changes(
    request: ArchitectureOptimizationRequest,
) -> ArchitectureOptimizationResponse:
    """Suggest AI-assisted architecture improvements without mutating the graph."""

    return suggest_architecture_optimizations(
        architecture_graph=request.architecture_graph,
        validation_result=request.validation_result,
        azure_service_catalog=list_azure_services(),
        architecture_patterns=list_architecture_patterns(),
    )


@router.post("/generate-documentation", response_model=ArchitectureDocumentationResponse)
def generate_documentation(request: ArchitectureDocumentationRequest) -> ArchitectureDocumentationResponse:
    """Generate Markdown documentation from the current architecture data."""

    return generate_architecture_documentation(
        architecture_graph=request.architecture_graph,
        validation_result=request.validation_result,
        reasoning_report=request.reasoning_report,
        optimization_suggestions=request.optimization_suggestions,
    )


@router.get("", response_model=SavedArchitectureListResponse)
def list_saved_architecture_records() -> SavedArchitectureListResponse:
    """List saved architecture graphs."""

    return SavedArchitectureListResponse(architectures=list_architectures())


@router.get("/{architecture_id}", response_model=SavedArchitecture)
def get_saved_architecture_record(architecture_id: str) -> SavedArchitecture:
    """Load one saved architecture graph."""

    try:
        return get_architecture(architecture_id)
    except ArchitectureStoreError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.delete("/{architecture_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_architecture_record(architecture_id: str) -> None:
    """Delete one saved architecture graph."""

    try:
        delete_architecture(architecture_id)
    except ArchitectureStoreError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
