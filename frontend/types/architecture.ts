// TypeScript mirror of the backend Pydantic architecture graph schema.

export type ExportType = "json" | "react_flow" | "drawio" | "html_walkthrough";

export interface ProjectMetadata {
  name: string;
  description: string;
  cloud_provider: string;
  architecture_type: string;
  assumptions: string[];
  open_questions: string[];
}

export interface Requirements {
  business_goal: string;
  data_sources: string[];
  outputs: string[];
  frequency: string;
  sensitivity: string;
  volume?: string;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  azure_service: string;
  category: string;
  layer: string;
  purpose: string;
  inputs: string[];
  outputs: string[];
  security_notes: string[];
  reasoning: string;
}

export interface EdgePayloadMetadata {
  data_classification: string;
  format: string;
  protocol: string;
  retry_strategy?: string | null;
  encryption?: string | null;
  metadata: Record<string, unknown>;
}

export interface ArchitectureEdge {
  source: string;
  target: string;
  label: string;
  payload_metadata: EdgePayloadMetadata;
  flow_type: string;
  description: string;
}

export interface ArchitectureGroup {
  id: string;
  label: string;
  layer: string;
  node_ids: string[];
  description: string;
}

export interface ValidationSection {
  warnings: string[];
  recommendations: string[];
  missing_details: string[];
}

export interface ExportSupport {
  supported_export_types: ExportType[];
}

export interface ArchitectureGraph {
  template_id: string;
  project: ProjectMetadata;
  requirements: Requirements;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  groups: ArchitectureGroup[];
  validation: ValidationSection;
  export_support: ExportSupport;
}

export interface TemplateSummary {
  template_id: string;
  name: string;
  description: string;
  cloud_provider: string;
  architecture_type: string;
}

export interface TemplateListResponse {
  templates: TemplateSummary[];
}

export interface ValidationSummary {
  is_valid: boolean;
  score: number;
  node_count: number;
  edge_count: number;
  group_count: number;
  warnings: string[];
  recommendations: string[];
  critical_issues: string[];
  missing_details: string[];
}

export interface TemplateValidationResponse {
  template_id: string;
  summary: ValidationSummary;
  graph: ArchitectureGraph;
}

export interface ArchitectureRequirements {
  business_goal: string;
  data_sources: string[];
  data_outputs: string[];
  frequency: string;
  volume: string;
  sensitivity: string;
}

export interface SelectedArchitecturePattern {
  pattern_id: string | null;
  confidence: "high" | "medium" | "low" | string;
  reasoning: string;
  clarifying_questions: string[];
}

export interface ServicePlacement {
  layer: string;
  connect_to: string[];
}

export interface SuggestedServiceCustomization {
  service_id: string;
  reasoning: string;
  placement: ServicePlacement;
}

export interface ServiceCustomizationResult {
  suggested_services: SuggestedServiceCustomization[];
  applied_services?: SuggestedServiceCustomization[];
  rejected_services?: SuggestedServiceCustomization[];
  notes: string[];
  confidence: "high" | "medium" | "low" | string;
}

export interface ClarificationAnswer {
  question: string;
  answer: string;
}

export interface PromptArchitectureResponse {
  status: "generated" | "needs_clarification";
  extracted_requirements: ArchitectureRequirements;
  selected_pattern: SelectedArchitecturePattern;
  clarifying_questions: string[];
  base_architecture_graph: ArchitectureGraph | null;
  customizations: ServiceCustomizationResult | null;
  final_architecture_graph: ArchitectureGraph | null;
  validation: ValidationSummary | null;
  reasoning_report?: Record<string, unknown> | null;
}

export type SourceType = "template" | "ai_generated";

export interface SavedArchitectureCreate {
  id?: string | null;
  name: string;
  description: string;
  source_type: SourceType;
  original_prompt: string | null;
  architecture_graph: ArchitectureGraph;
  validation_result: ValidationSummary | null;
  reasoning_report: PromptArchitectureResponse | null;
}

export interface SavedArchitecture extends SavedArchitectureCreate {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface SavedArchitectureListResponse {
  architectures: SavedArchitecture[];
}

export interface AzureServiceCatalogItem {
  id: string;
  name: string;
  category: string;
  description: string;
  common_use_cases: string[];
  good_for: string[];
  not_good_for: string[];
  pairs_well_with: string[];
  typical_inputs: string[];
  typical_outputs: string[];
  security_notes: string[];
  cost_notes: string[];
  related_patterns: string[];
}

export interface AzureServiceCatalogResponse {
  services: AzureServiceCatalogItem[];
}

export interface EdgeSuggestion {
  source: string;
  target: string;
  reason: string;
  confidence: "high" | "medium" | "low";
}

export interface EdgeSuggestionResponse {
  suggestions: EdgeSuggestion[];
}

export type OptimizationType =
  | "add_service"
  | "add_edge"
  | "update_node"
  | "update_edge"
  | "remove_service";

export interface ArchitectureOptimizationSuggestion {
  id: string;
  type: OptimizationType;
  title: string;
  reasoning: string;
  impact: string;
  risk: string;
  confidence: "high" | "medium" | "low";
  proposed_change: Record<string, unknown>;
}

export interface ArchitectureOptimizationResponse {
  suggestions: ArchitectureOptimizationSuggestion[];
}

export interface ArchitectureDocumentationResponse {
  markdown: string;
}
