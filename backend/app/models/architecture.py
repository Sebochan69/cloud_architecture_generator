"""Strongly typed architecture graph schema.

The schema is designed for deterministic template loading and validation now,
while leaving clear fields for future React Flow rendering, draw.io export, HTML
walkthrough generation, and later AI-assisted enrichment.
"""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


ExportType = Literal["json", "react_flow", "drawio", "html_walkthrough"]


class ProjectMetadata(BaseModel):
    """High-level context for the architecture being planned."""

    name: str
    description: str
    cloud_provider: str
    architecture_type: str
    assumptions: list[str] = Field(default_factory=list)
    open_questions: list[str] = Field(default_factory=list)


class Requirements(BaseModel):
    """Business and operational requirements captured before graph rendering."""

    business_goal: str
    data_sources: list[str] = Field(default_factory=list)
    outputs: list[str] = Field(default_factory=list)
    frequency: str
    sensitivity: str


class ArchitectureRequirements(BaseModel):
    """Minimal user requirements accepted by deterministic graph generation."""

    business_goal: str
    data_sources: list[str] = Field(default_factory=list)
    data_outputs: list[str] = Field(default_factory=list)
    frequency: str
    volume: str
    sensitivity: str


class ArchitectureNode(BaseModel):
    """A service, actor, process, datastore, or interface in the graph."""

    id: str
    label: str
    azure_service: str
    category: str
    layer: str
    purpose: str
    inputs: list[str] = Field(default_factory=list)
    outputs: list[str] = Field(default_factory=list)
    security_notes: list[str] = Field(default_factory=list)
    reasoning: str


class EdgePayloadMetadata(BaseModel):
    """Payload details for data movement across an edge."""

    data_classification: str
    format: str
    protocol: str
    retry_strategy: str | None = None
    encryption: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class ArchitectureEdge(BaseModel):
    """A directed data or control flow between graph nodes."""

    source: str
    target: str
    label: str
    payload_metadata: EdgePayloadMetadata
    flow_type: str
    description: str


class ArchitectureGroup(BaseModel):
    """Logical grouping for layers, zones, or future visual swimlanes."""

    id: str
    label: str
    layer: str
    node_ids: list[str] = Field(default_factory=list)
    description: str


class ValidationSection(BaseModel):
    """Validation state included with templates and API responses."""

    warnings: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    missing_details: list[str] = Field(default_factory=list)


class ExportSupport(BaseModel):
    """Export capabilities advertised by the graph without implementing export yet."""

    supported_export_types: list[ExportType] = Field(default_factory=lambda: ["json"])


class ArchitectureGraph(BaseModel):
    """Complete frontend-ready architecture graph document."""

    model_config = ConfigDict(extra="forbid")

    template_id: str
    project: ProjectMetadata
    requirements: Requirements
    nodes: list[ArchitectureNode]
    edges: list[ArchitectureEdge]
    groups: list[ArchitectureGroup] = Field(default_factory=list)
    validation: ValidationSection = Field(default_factory=ValidationSection)
    export_support: ExportSupport = Field(default_factory=ExportSupport)


class TemplateSummary(BaseModel):
    """Small template listing shape for frontend template pickers."""

    template_id: str
    name: str
    description: str
    cloud_provider: str
    architecture_type: str


class ValidationSummary(BaseModel):
    """Computed validation result for an architecture graph."""

    is_valid: bool
    score: int
    node_count: int
    edge_count: int
    group_count: int
    warnings: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    critical_issues: list[str] = Field(default_factory=list)
    missing_details: list[str] = Field(default_factory=list)


class TemplateListResponse(BaseModel):
    """Response model for available architecture templates."""

    templates: list[TemplateSummary]


class TemplateValidationResponse(BaseModel):
    """Response model returned after validating a template graph."""

    template_id: str
    summary: ValidationSummary
    graph: ArchitectureGraph


class ArchitectureGenerationRequest(BaseModel):
    """Request model for deterministic pattern-based architecture generation."""

    pattern_id: str
    requirements: ArchitectureRequirements


class ArchitectureGenerationResponse(BaseModel):
    """Response model for generated architecture graph plus validation result."""

    graph: ArchitectureGraph
    validation: ValidationSummary


class PromptArchitectureRequest(BaseModel):
    """Request model for free-text architecture planning."""

    prompt: str


class ClarificationAnswer(BaseModel):
    """One user answer to a backend clarifying question."""

    question: str
    answer: str


class PromptArchitectureClarificationRequest(BaseModel):
    """Request model for retrying generation with user clarification answers."""

    original_prompt: str
    clarifications: list[ClarificationAnswer] = Field(default_factory=list)


class SelectedArchitecturePattern(BaseModel):
    """Catalog-constrained pattern selection result."""

    pattern_id: str | None = None
    confidence: Literal["high", "medium", "low"]
    reasoning: str
    clarifying_questions: list[str] = Field(default_factory=list)


class ServicePlacement(BaseModel):
    """Where a catalog-approved customization service should be placed."""

    layer: str
    connect_to: list[str] = Field(default_factory=list)


class SuggestedServiceCustomization(BaseModel):
    """One optional service suggested by the controlled customization layer."""

    service_id: str
    reasoning: str
    placement: ServicePlacement


class ServiceCustomizationResult(BaseModel):
    """Catalog-approved customization suggestions and application notes."""

    suggested_services: list[SuggestedServiceCustomization] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)
    confidence: Literal["high", "medium", "low"]


class PromptArchitectureResponse(BaseModel):
    """Response for AI-assisted requirement extraction and deterministic generation."""

    status: Literal["generated", "needs_clarification"] = "generated"
    extracted_requirements: ArchitectureRequirements
    selected_pattern: SelectedArchitecturePattern
    clarifying_questions: list[str] = Field(default_factory=list)
    base_architecture_graph: ArchitectureGraph | None = None
    customizations: ServiceCustomizationResult | None = None
    final_architecture_graph: ArchitectureGraph | None = None
    validation: ValidationSummary | None = None
    reasoning_report: dict[str, Any] | None = None

    @property
    def architecture_graph(self) -> ArchitectureGraph | None:
        """Backward-compatible alias for clients still reading architecture_graph."""

        return self.final_architecture_graph


SourceType = Literal["template", "ai_generated"]


class SavedArchitectureCreate(BaseModel):
    """Request model for saving a generated or template-based architecture."""

    id: str | None = None
    name: str
    description: str = ""
    source_type: SourceType
    original_prompt: str | None = None
    architecture_graph: ArchitectureGraph
    validation_result: ValidationSummary | None = None
    reasoning_report: dict[str, Any] | None = None


class SavedArchitecture(BaseModel):
    """Persisted architecture record stored as local JSON for now."""

    id: str
    name: str
    description: str = ""
    created_at: datetime
    updated_at: datetime
    source_type: SourceType
    original_prompt: str | None = None
    architecture_graph: ArchitectureGraph
    validation_result: ValidationSummary | None = None
    reasoning_report: dict[str, Any] | None = None


class SavedArchitectureListResponse(BaseModel):
    """Response model for the saved architecture sidebar."""

    architectures: list[SavedArchitecture]


class CustomArchitectureValidationRequest(BaseModel):
    """Request model for validating the user's currently edited graph."""

    architecture_graph: ArchitectureGraph


class EdgeSuggestionRequest(BaseModel):
    """Request model for suggesting possible manual graph connections."""

    architecture_graph: ArchitectureGraph
    selected_node_id: str


class EdgeSuggestion(BaseModel):
    """One suggested architecture connection that still requires user approval."""

    source: str
    target: str
    reason: str
    confidence: Literal["high", "medium", "low"]


class EdgeSuggestionResponse(BaseModel):
    """Response model for deterministic edge suggestions."""

    suggestions: list[EdgeSuggestion] = Field(default_factory=list)


OptimizationType = Literal["add_service", "add_edge", "update_node", "update_edge", "remove_service"]


class ArchitectureOptimizationRequest(BaseModel):
    """Request model for AI-assisted optimization suggestions."""

    architecture_graph: ArchitectureGraph
    validation_result: ValidationSummary


class ArchitectureOptimizationSuggestion(BaseModel):
    """One proposed graph improvement that requires user approval."""

    id: str
    type: OptimizationType
    title: str
    reasoning: str
    impact: str
    risk: str
    confidence: Literal["high", "medium", "low"]
    proposed_change: dict[str, Any] = Field(default_factory=dict)


class ArchitectureOptimizationResponse(BaseModel):
    """Response model for architecture optimization suggestions."""

    suggestions: list[ArchitectureOptimizationSuggestion] = Field(default_factory=list)


class ArchitectureDocumentationRequest(BaseModel):
    """Request model for generating architecture Markdown documentation."""

    architecture_graph: ArchitectureGraph
    validation_result: ValidationSummary | None = None
    reasoning_report: dict[str, Any] | None = None
    optimization_suggestions: list[ArchitectureOptimizationSuggestion] = Field(default_factory=list)


class ArchitectureDocumentationResponse(BaseModel):
    """Markdown documentation generated from existing architecture data only."""

    markdown: str
