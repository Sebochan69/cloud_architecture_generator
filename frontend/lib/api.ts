import type {
  ArchitectureGraph,
  ArchitectureDocumentationResponse,
  ArchitectureOptimizationSuggestion,
  ArchitectureOptimizationResponse,
  AzureServiceCatalogResponse,
  ClarificationAnswer,
  EdgeSuggestionResponse,
  PromptArchitectureResponse,
  SavedArchitecture,
  SavedArchitectureCreate,
  SavedArchitectureListResponse,
  TemplateListResponse,
  TemplateValidationResponse,
  ValidationSummary,
} from "@/types/architecture";

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8010";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

async function requestNoContent(path: string, init?: RequestInit): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }
}

export function fetchTemplates(): Promise<TemplateListResponse> {
  return requestJson<TemplateListResponse>("/templates");
}

export function fetchTemplate(templateId: string): Promise<ArchitectureGraph> {
  return requestJson<ArchitectureGraph>(`/templates/${templateId}`);
}

export function fetchAzureServices(): Promise<AzureServiceCatalogResponse> {
  return requestJson<AzureServiceCatalogResponse>("/catalog/services");
}

export function validateTemplate(templateId: string): Promise<TemplateValidationResponse> {
  return requestJson<TemplateValidationResponse>(`/templates/${templateId}/validate`, {
    method: "POST",
  });
}

export function validateCustomArchitecture(
  architectureGraph: ArchitectureGraph,
): Promise<ValidationSummary> {
  return requestJson<ValidationSummary>("/architectures/validate-custom", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ architecture_graph: architectureGraph }),
  });
}

export function suggestArchitectureEdges(
  architectureGraph: ArchitectureGraph,
  selectedNodeId: string,
): Promise<EdgeSuggestionResponse> {
  return requestJson<EdgeSuggestionResponse>("/architectures/suggest-edges", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      architecture_graph: architectureGraph,
      selected_node_id: selectedNodeId,
    }),
  });
}

export function suggestArchitectureOptimizations(
  architectureGraph: ArchitectureGraph,
  validationResult: ValidationSummary,
): Promise<ArchitectureOptimizationResponse> {
  return requestJson<ArchitectureOptimizationResponse>("/architectures/suggest-optimizations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      architecture_graph: architectureGraph,
      validation_result: validationResult,
    }),
  });
}

export function generateArchitectureDocumentation(
  architectureGraph: ArchitectureGraph,
  validationResult: ValidationSummary | null,
  reasoningReport: PromptArchitectureResponse | null,
  optimizationSuggestions: ArchitectureOptimizationSuggestion[],
): Promise<ArchitectureDocumentationResponse> {
  return requestJson<ArchitectureDocumentationResponse>("/architectures/generate-documentation", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      architecture_graph: architectureGraph,
      validation_result: validationResult,
      reasoning_report: reasoningReport,
      optimization_suggestions: optimizationSuggestions,
    }),
  });
}

export function generateArchitectureFromPrompt(
  prompt: string,
): Promise<PromptArchitectureResponse> {
  return requestJson<PromptArchitectureResponse>("/architectures/generate-from-prompt", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt }),
  });
}

export function generateArchitectureFromPromptWithClarifications(
  originalPrompt: string,
  clarifications: ClarificationAnswer[],
): Promise<PromptArchitectureResponse> {
  return requestJson<PromptArchitectureResponse>(
    "/architectures/generate-from-prompt-with-clarifications",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        original_prompt: originalPrompt,
        clarifications,
      }),
    },
  );
}

export function saveArchitecture(
  payload: SavedArchitectureCreate,
): Promise<SavedArchitecture> {
  return requestJson<SavedArchitecture>("/architectures/save", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export function fetchSavedArchitectures(): Promise<SavedArchitectureListResponse> {
  return requestJson<SavedArchitectureListResponse>("/architectures");
}

export function fetchSavedArchitecture(architectureId: string): Promise<SavedArchitecture> {
  return requestJson<SavedArchitecture>(`/architectures/${architectureId}`);
}

export function deleteSavedArchitecture(architectureId: string): Promise<void> {
  return requestNoContent(`/architectures/${architectureId}`, {
    method: "DELETE",
  });
}
