"use client";

import { useCallback, useEffect, useState } from "react";
import type { Edge, Node } from "@xyflow/react";

import { ArchitectureCanvas } from "@/components/ArchitectureCanvas";
import { DocumentationPanel } from "@/components/DocumentationPanel";
import { EdgeDetailPanel } from "@/components/EdgeDetailPanel";
import { ExportPanel } from "@/components/ExportPanel";
import { GraphEditorPanel } from "@/components/GraphEditorPanel";
import { NodeDetailPanel } from "@/components/NodeDetailPanel";
import { OptimizationSuggestionsPanel } from "@/components/OptimizationSuggestionsPanel";
import { PayloadFlowPanel } from "@/components/PayloadFlowPanel";
import { PresentationMode } from "@/components/PresentationMode";
import { PromptArchitectureForm } from "@/components/PromptArchitectureForm";
import { ReasoningReportPanel } from "@/components/ReasoningReportPanel";
import { SavedArchitecturesPanel } from "@/components/SavedArchitecturesPanel";
import { ServiceCatalogPanel } from "@/components/ServiceCatalogPanel";
import { TemplateSelector } from "@/components/TemplateSelector";
import { ValidationPanel } from "@/components/ValidationPanel";
import {
  deleteSavedArchitecture,
  fetchAzureServices,
  fetchSavedArchitecture,
  fetchSavedArchitectures,
  fetchTemplate,
  fetchTemplates,
  generateArchitectureDocumentation,
  generateArchitectureFromPrompt,
  generateArchitectureFromPromptWithClarifications,
  saveArchitecture,
  suggestArchitectureEdges,
  suggestArchitectureOptimizations,
  validateCustomArchitecture,
  validateTemplate,
} from "@/lib/api";
import type { ArchitectureEdgeData, ArchitectureNodeData } from "@/lib/graphMapper";
import type {
  ArchitectureEdge,
  ArchitectureGraph,
  ArchitectureNode,
  ArchitectureOptimizationSuggestion,
  AzureServiceCatalogItem,
  ClarificationAnswer,
  EdgeSuggestion,
  PromptArchitectureResponse,
  SavedArchitecture,
  SourceType,
  TemplateSummary,
  ValidationSummary,
} from "@/types/architecture";

type LeftTab = "templates" | "generate" | "saved" | "catalog";
type RightTab = "validation" | "reasoning" | "edit" | "optimize" | "docs" | "exports";

export default function Home() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [graph, setGraph] = useState<ArchitectureGraph | null>(null);
  const [nodes, setNodes] = useState<Node<ArchitectureNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge<ArchitectureEdgeData>[]>([]);
  const [selectedNode, setSelectedNode] = useState<ArchitectureNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<ArchitectureEdge | null>(null);
  const [edgeSuggestions, setEdgeSuggestions] = useState<EdgeSuggestion[]>([]);
  const [optimizationSuggestions, setOptimizationSuggestions] = useState<ArchitectureOptimizationSuggestion[]>([]);
  const [documentationMarkdown, setDocumentationMarkdown] = useState("");
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [rejectedEdgeSuggestionKeys, setRejectedEdgeSuggestionKeys] = useState<Set<string>>(new Set());
  const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(null);
  const [pinnedNodeId, setPinnedNodeId] = useState<string | null>(null);
  const [validation, setValidation] = useState<ValidationSummary | null>(null);
  const [promptResponse, setPromptResponse] = useState<PromptArchitectureResponse | null>(null);
  const [savedArchitectures, setSavedArchitectures] = useState<SavedArchitecture[]>([]);
  const [azureServices, setAzureServices] = useState<AzureServiceCatalogItem[]>([]);
  const [selectedSavedArchitectureId, setSelectedSavedArchitectureId] = useState<string | null>(null);
  const [currentSourceType, setCurrentSourceType] = useState<SourceType>("template");
  const [originalPrompt, setOriginalPrompt] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<LeftTab>("templates");
  const [rightTab, setRightTab] = useState<RightTab>("validation");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [isLoadingEdgeSuggestions, setIsLoadingEdgeSuggestions] = useState(false);
  const [isLoadingOptimizations, setIsLoadingOptimizations] = useState(false);
  const [isGeneratingDocumentation, setIsGeneratingDocumentation] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [optimizationError, setOptimizationError] = useState<string | null>(null);
  const [documentationError, setDocumentationError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const loadTemplate = useCallback(async (templateId: string) => {
    setError(null);
    setValidation(null);
    setSelectedNode(null);
    setSelectedEdge(null);
    setHighlightedNodeId(null);
    setPinnedNodeId(null);
    setGraph(null);
    setSelectedTemplateId(templateId);
    setSelectedSavedArchitectureId(null);
    setCurrentSourceType("template");
    setOriginalPrompt(null);
    setPromptResponse(null);
    setGenerationError(null);
    setSaveStatus(null);
    setIsEdited(false);
    setDocumentationMarkdown("");
    setRightTab("validation");

    try {
      const nextGraph = await fetchTemplate(templateId);
      setGraph(nextGraph);
    } catch (err) {
      setGraph(null);
      setError(err instanceof Error ? err.message : "Unable to load template.");
    }
  }, []);

  const loadSavedArchitectures = useCallback(async () => {
    setIsLoadingSaved(true);
    setSavedError(null);

    try {
      const response = await fetchSavedArchitectures();
      setSavedArchitectures(response.architectures);
    } catch (err) {
      setSavedError(err instanceof Error ? err.message : "Unable to load saved architectures.");
    } finally {
      setIsLoadingSaved(false);
    }
  }, []);

  const loadAzureServices = useCallback(async () => {
    setIsLoadingServices(true);
    setCatalogError(null);

    try {
      const response = await fetchAzureServices();
      setAzureServices(response.services);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Unable to load Azure service catalog.");
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadTemplates() {
      try {
        const response = await fetchTemplates();
        if (!isMounted) {
          return;
        }

        setTemplates(response.templates);
        const firstTemplateId = response.templates[0]?.template_id ?? null;
        if (firstTemplateId) {
          await loadTemplate(firstTemplateId);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Unable to load templates.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadTemplates();

    return () => {
      isMounted = false;
    };
  }, [loadTemplate]);

  useEffect(() => {
    loadSavedArchitectures();
    loadAzureServices();
  }, [loadSavedArchitectures, loadAzureServices]);

  useEffect(() => {
    let isMounted = true;

    async function loadEdgeSuggestions() {
      if (!graph || !selectedNode) {
        setEdgeSuggestions([]);
        return;
      }

      setIsLoadingEdgeSuggestions(true);
      try {
        const response = await suggestArchitectureEdges(graph, selectedNode.id);
        if (!isMounted) {
          return;
        }
        setEdgeSuggestions(
          response.suggestions.filter(
            (suggestion) => !rejectedEdgeSuggestionKeys.has(edgeSuggestionKey(suggestion)),
          ),
        );
      } catch {
        if (isMounted) {
          setEdgeSuggestions([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingEdgeSuggestions(false);
        }
      }
    }

    loadEdgeSuggestions();

    return () => {
      isMounted = false;
    };
  }, [graph, rejectedEdgeSuggestionKeys, selectedNode]);

  async function handleValidate() {
    if (!graph) {
      return;
    }

    setIsValidating(true);
    setError(null);

    try {
      if (isEdited || !selectedTemplateId) {
        const response = await validateCustomArchitecture(graph);
        setValidation(response);
      } else {
        const response = await validateTemplate(selectedTemplateId);
        setValidation(response.summary);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to validate architecture.");
    } finally {
      setIsValidating(false);
    }
  }

  async function handleGenerateFromPrompt(prompt: string) {
    setIsGenerating(true);
    setError(null);
    setGenerationError(null);
    setValidation(null);
    setPromptResponse(null);
    setSelectedTemplateId(null);
    setSelectedSavedArchitectureId(null);
    setCurrentSourceType("ai_generated");
    setOriginalPrompt(prompt);
    setIsEdited(false);
    setDocumentationMarkdown("");
    setSelectedNode(null);
    setSelectedEdge(null);
    setHighlightedNodeId(null);
    setPinnedNodeId(null);

    try {
      const response = await generateArchitectureFromPrompt(prompt);
      setPromptResponse(response);
      setValidation(response.validation);
      setGraph(response.final_architecture_graph);
      setRightTab("reasoning");
      setSaveStatus(null);
      setIsEdited(false);
      setDocumentationMarkdown("");

      if (response.status === "needs_clarification") {
        const questions = response.clarifying_questions.join(" ");
        setGenerationError(
          questions || "The backend needs more detail before generating an architecture.",
        );
      }
    } catch (err) {
      setGraph(null);
      setGenerationError(
        err instanceof Error ? err.message : "Unable to generate architecture from prompt.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSubmitClarifications(
    originalPrompt: string,
    clarifications: ClarificationAnswer[],
  ) {
    setIsGenerating(true);
    setError(null);
    setGenerationError(null);
    setValidation(null);
    setCurrentSourceType("ai_generated");
    setOriginalPrompt(originalPrompt);
    setSelectedSavedArchitectureId(null);
    setIsEdited(false);
    setDocumentationMarkdown("");
    setSelectedNode(null);
    setSelectedEdge(null);
    setHighlightedNodeId(null);
    setPinnedNodeId(null);

    try {
      const response = await generateArchitectureFromPromptWithClarifications(
        originalPrompt,
        clarifications,
      );
      setPromptResponse(response);
      setValidation(response.validation);
      setGraph(response.final_architecture_graph);
      setRightTab("reasoning");
      setSaveStatus(null);
      setIsEdited(false);
      setDocumentationMarkdown("");

      if (response.status === "needs_clarification") {
        const questions = response.clarifying_questions.join(" ");
        setGenerationError(
          questions || "The backend still needs more detail before generating an architecture.",
        );
      }
    } catch (err) {
      setGraph(null);
      setGenerationError(
        err instanceof Error ? err.message : "Unable to generate architecture from clarifications.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSaveArchitecture() {
    if (!graph) {
      return;
    }

    setIsSaving(true);
    setSaveStatus(null);
    setError(null);

    try {
      const saved = await saveArchitecture({
        id: selectedSavedArchitectureId,
        name: graph.project.name,
        description: graph.project.description,
        source_type: currentSourceType,
        original_prompt: originalPrompt,
        architecture_graph: graph,
        validation_result: validation,
        reasoning_report: promptResponse
          ? {
              ...promptResponse,
              final_architecture_graph: graph,
              validation,
            }
          : null,
      });
      setSelectedSavedArchitectureId(saved.id);
      setSaveStatus("Saved.");
      setIsEdited(false);
      await loadSavedArchitectures();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save architecture.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLoadSavedArchitecture(architectureId: string) {
    setSavedError(null);
    setError(null);
    setGenerationError(null);
    setSaveStatus(null);
    setSelectedNode(null);
    setSelectedEdge(null);
    setHighlightedNodeId(null);
    setPinnedNodeId(null);

    try {
      const saved = await fetchSavedArchitecture(architectureId);
      setSelectedSavedArchitectureId(saved.id);
      setSelectedTemplateId(null);
      setCurrentSourceType(saved.source_type);
      setOriginalPrompt(saved.original_prompt);
      setGraph(saved.architecture_graph);
      setValidation(saved.validation_result);
      setPromptResponse(saved.reasoning_report);
      setIsEdited(false);
      setDocumentationMarkdown("");
      setRightTab(saved.reasoning_report ? "reasoning" : "validation");
    } catch (err) {
      setSavedError(err instanceof Error ? err.message : "Unable to load saved architecture.");
    }
  }

  async function handleDeleteSavedArchitecture(architectureId: string) {
    setSavedError(null);

    try {
      await deleteSavedArchitecture(architectureId);
      if (selectedSavedArchitectureId === architectureId) {
        setSelectedSavedArchitectureId(null);
      }
      await loadSavedArchitectures();
    } catch (err) {
      setSavedError(err instanceof Error ? err.message : "Unable to delete saved architecture.");
    }
  }

  const rightTabs: { id: RightTab; label: string }[] = [
    { id: "validation", label: "Validation" },
    { id: "reasoning", label: "Reasoning" },
    { id: "edit", label: "Edit" },
    { id: "optimize", label: "Optimize" },
    { id: "docs", label: "Docs" },
    { id: "exports", label: "Exports" },
  ];

  function handleGraphChange(nextGraph: ArchitectureGraph) {
    setGraph(nextGraph);
    setValidation(null);
    setIsEdited(true);
    setSaveStatus("Unsaved edits.");
    setRejectedEdgeSuggestionKeys(new Set());
    setOptimizationSuggestions([]);
    setDocumentationMarkdown("");

    if (selectedNode) {
      setSelectedNode(nextGraph.nodes.find((node) => node.id === selectedNode.id) ?? null);
    }
    if (selectedEdge) {
      const nextEdge = nextGraph.edges.find(
        (edge) =>
          edge.source === selectedEdge.source &&
          edge.target === selectedEdge.target &&
          (edge.label === selectedEdge.label || edge.flow_type === selectedEdge.flow_type),
      );
      setSelectedEdge(nextEdge ?? null);
    }
  }

  function uniqueCatalogNodeId(serviceId: string, activeGraph: ArchitectureGraph) {
    const existing = new Set(activeGraph.nodes.map((node) => node.id));
    if (!existing.has(serviceId)) {
      return serviceId;
    }

    let index = 2;
    while (existing.has(`${serviceId}_${index}`)) {
      index += 1;
    }
    return `${serviceId}_${index}`;
  }

  function catalogServiceById(serviceId: string) {
    return azureServices.find((service) => service.id === serviceId) ?? null;
  }

  function handleAddCatalogService(service: AzureServiceCatalogItem) {
    if (!graph) {
      setCatalogError("Load or generate an architecture before adding catalog services.");
      return;
    }

    const nodeId = uniqueCatalogNodeId(service.id, graph);
    const nextNode: ArchitectureNode = {
      id: nodeId,
      label: service.name,
      azure_service: service.name,
      category: service.category,
      layer: service.category,
      purpose: service.description,
      inputs: service.typical_inputs,
      outputs: service.typical_outputs,
      security_notes: service.security_notes,
      reasoning: "Manually added from Azure Service Catalog.",
    };
    const nextGraph = {
      ...graph,
      nodes: [...graph.nodes, nextNode],
    };
    setGraph(nextGraph);
    setSelectedNode(nextNode);
    setSelectedEdge(null);
    setHighlightedNodeId(nextNode.id);
    setPinnedNodeId(nextNode.id);
    setValidation(null);
    setIsEdited(true);
    setSaveStatus("Unsaved edits.");
    setRightTab("edit");
    setDocumentationMarkdown("");
  }

  function catalogNodeFromService(
    service: AzureServiceCatalogItem,
    activeGraph: ArchitectureGraph,
    layerOverride?: string,
  ): ArchitectureNode {
    return {
      id: uniqueCatalogNodeId(service.id, activeGraph),
      label: service.name,
      azure_service: service.name,
      category: service.category,
      layer: layerOverride || service.category,
      purpose: service.description,
      inputs: service.typical_inputs,
      outputs: service.typical_outputs,
      security_notes: service.security_notes,
      reasoning: "Manually approved from AI-assisted optimization suggestion.",
    };
  }

  function edgeFromOptimization(
    activeGraph: ArchitectureGraph,
    change: Record<string, unknown>,
  ): ArchitectureEdge | null {
    const source = typeof change.source === "string" ? change.source : "";
    const target = typeof change.target === "string" ? change.target : "";
    if (!source || !target) {
      return null;
    }

    const sourceNode = activeGraph.nodes.find((node) => node.id === source) ?? null;
    const targetNode = activeGraph.nodes.find((node) => node.id === target) ?? null;
    const label =
      typeof change.label === "string" && change.label.trim()
        ? change.label
        : inferPayloadName(sourceNode, targetNode);

    return {
      source,
      target,
      label,
      flow_type: typeof change.flow_type === "string" ? change.flow_type : inferFlowType(sourceNode, targetNode),
      description: typeof change.description === "string" ? change.description : "Approved optimization edge.",
      payload_metadata: {
        data_classification: activeGraph.requirements.sensitivity,
        format: typeof change.payload_format === "string" ? change.payload_format : "json",
        protocol: "Azure service integration",
        retry_strategy: null,
        encryption: "TLS in transit",
        metadata: {
          payload_name: label,
          payload_example:
            typeof change.payload_example === "object" && change.payload_example !== null
              ? change.payload_example
              : { source, target },
        },
      },
    };
  }

  function edgeSuggestionKey(suggestion: EdgeSuggestion) {
    return `${suggestion.source}->${suggestion.target}:${suggestion.reason}`;
  }

  function nodeById(nodeId: string) {
    return graph?.nodes.find((node) => node.id === nodeId) ?? null;
  }

  function inferFlowType(source: ArchitectureNode | null, target: ArchitectureNode | null) {
    const text = `${source?.azure_service ?? ""} ${source?.category ?? ""} ${target?.azure_service ?? ""} ${target?.category ?? ""}`.toLowerCase();
    if (text.includes("event grid") || text.includes("eventing")) {
      return "event";
    }
    if (text.includes("service bus") || text.includes("queue")) {
      return "queued";
    }
    if (text.includes("monitor") || text.includes("application insights")) {
      return "telemetry";
    }
    return "data_flow";
  }

  function inferPayloadName(source: ArchitectureNode | null, target: ArchitectureNode | null) {
    const text = `${source?.azure_service ?? ""} ${target?.azure_service ?? ""}`.toLowerCase();
    if (text.includes("blob storage") && text.includes("function")) {
      return "Uploaded file event";
    }
    if (text.includes("event grid")) {
      return "Cloud event";
    }
    if (text.includes("service bus")) {
      return "Queue message";
    }
    if (text.includes("monitor") || text.includes("application insights")) {
      return "Telemetry event";
    }
    return "Architecture payload";
  }

  function approveEdgeSuggestion(suggestion: EdgeSuggestion) {
    if (!graph) {
      return;
    }

    const source = nodeById(suggestion.source);
    const target = nodeById(suggestion.target);
    const payloadName = inferPayloadName(source, target);
    const edge: ArchitectureEdge = {
      source: suggestion.source,
      target: suggestion.target,
      label: payloadName,
      flow_type: inferFlowType(source, target),
      description: suggestion.reason,
      payload_metadata: {
        data_classification: graph.requirements.sensitivity,
        format: "json",
        protocol: "Azure service integration",
        retry_strategy: suggestion.reason.toLowerCase().includes("queue")
          ? "Retry and dead-letter handling recommended"
          : null,
        encryption: "TLS in transit",
        metadata: {
          payload_name: payloadName,
          payload_example: {
            source: suggestion.source,
            target: suggestion.target,
            reason: suggestion.reason,
          },
        },
      },
    };

    setGraph({ ...graph, edges: [...graph.edges, edge] });
    setSelectedEdge(edge);
    setValidation(null);
    setIsEdited(true);
    setSaveStatus("Unsaved edits.");
    setDocumentationMarkdown("");
    setRejectedEdgeSuggestionKeys((current) => {
      const next = new Set(current);
      next.add(edgeSuggestionKey(suggestion));
      return next;
    });
  }

  async function revalidateEditedGraph(nextGraph: ArchitectureGraph) {
    try {
      const response = await validateCustomArchitecture(nextGraph);
      setValidation(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to re-validate architecture.");
    }
  }

  async function handleSuggestOptimizations() {
    if (!graph) {
      return;
    }

    setIsLoadingOptimizations(true);
    setOptimizationError(null);

    try {
      const currentValidation = validation ?? (await validateCustomArchitecture(graph));
      setValidation(currentValidation);
      const response = await suggestArchitectureOptimizations(graph, currentValidation);
      setOptimizationSuggestions(response.suggestions);
    } catch (err) {
      setOptimizationError(
        err instanceof Error ? err.message : "Unable to generate optimization suggestions.",
      );
    } finally {
      setIsLoadingOptimizations(false);
    }
  }

  async function handleGenerateDocumentation() {
    if (!graph) {
      return;
    }

    setIsGeneratingDocumentation(true);
    setDocumentationError(null);

    try {
      const currentValidation = validation ?? (await validateCustomArchitecture(graph));
      setValidation(currentValidation);
      const response = await generateArchitectureDocumentation(
        graph,
        currentValidation,
        promptResponse,
        optimizationSuggestions,
      );
      setDocumentationMarkdown(response.markdown);
    } catch (err) {
      setDocumentationError(
        err instanceof Error ? err.message : "Unable to generate documentation.",
      );
    } finally {
      setIsGeneratingDocumentation(false);
    }
  }

  async function approveOptimizationSuggestion(suggestion: ArchitectureOptimizationSuggestion) {
    if (!graph) {
      return;
    }

    const change = suggestion.proposed_change;
    let nextGraph: ArchitectureGraph | null = null;

    if (suggestion.type === "add_service") {
      const serviceId = typeof change.service_id === "string" ? change.service_id : "";
      const service = catalogServiceById(serviceId);
      if (!service) {
        setOptimizationError(`Catalog service '${serviceId}' is not available.`);
        return;
      }
      const layer = typeof change.layer === "string" ? change.layer : undefined;
      const node = catalogNodeFromService(service, graph, layer);
      nextGraph = { ...graph, nodes: [...graph.nodes, node] };
      setSelectedNode(node);
      setSelectedEdge(null);
    }

    if (suggestion.type === "update_node") {
      const nodeId = typeof change.node_id === "string" ? change.node_id : "";
      const serviceId = typeof change.service_id === "string" ? change.service_id : "";
      const service = catalogServiceById(serviceId);
      if (!service || !nodeId) {
        setOptimizationError("The update-node suggestion is missing a valid catalog service or node.");
        return;
      }
      nextGraph = {
        ...graph,
        nodes: graph.nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                label: service.name,
                azure_service: service.name,
                category: service.category,
                layer: service.category,
                purpose: service.description,
                inputs: service.typical_inputs,
                outputs: service.typical_outputs,
                security_notes: service.security_notes,
                reasoning: "Manually approved from AI-assisted optimization suggestion.",
              }
            : node,
        ),
      };
    }

    if (suggestion.type === "add_edge") {
      const edge = edgeFromOptimization(graph, change);
      if (!edge) {
        setOptimizationError("The add-edge suggestion is missing source or target.");
        return;
      }
      nextGraph = { ...graph, edges: [...graph.edges, edge] };
      setSelectedEdge(edge);
      setSelectedNode(null);
    }

    if (!nextGraph) {
      setOptimizationError(`Suggestion type '${suggestion.type}' is not supported for approval yet.`);
      return;
    }

    setGraph(nextGraph);
    setOptimizationSuggestions((current) => current.filter((item) => item.id !== suggestion.id));
    setValidation(null);
    setIsEdited(true);
    setSaveStatus("Unsaved edits.");
    setDocumentationMarkdown("");
    await revalidateEditedGraph(nextGraph);
  }

  function rejectOptimizationSuggestion(suggestionId: string) {
    setOptimizationSuggestions((current) => current.filter((item) => item.id !== suggestionId));
  }

  function rejectEdgeSuggestion(suggestion: EdgeSuggestion) {
    setRejectedEdgeSuggestionKeys((current) => {
      const next = new Set(current);
      next.add(edgeSuggestionKey(suggestion));
      return next;
    });
    setEdgeSuggestions((current) =>
      current.filter((item) => edgeSuggestionKey(item) !== edgeSuggestionKey(suggestion)),
    );
  }

  function clearSelection() {
    setPinnedNodeId(null);
    setSelectedNode(null);
    setSelectedEdge(null);
    setHighlightedNodeId(null);
  }

  return (
    <main className="grid h-screen min-h-[720px] grid-cols-[280px_minmax(0,1fr)_380px] bg-cloud text-ink">
      <aside className="flex h-full min-h-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h1 className="text-lg font-semibold text-ink">Architecture Planner</h1>
          <p className="mt-1 text-sm leading-5 text-slate-600">
            Templates and backend-assisted generation
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 px-3 py-3">
          <button
            type="button"
            onClick={() => setLeftTab("templates")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
              leftTab === "templates"
                ? "bg-azure text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => setLeftTab("generate")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
              leftTab === "generate"
                ? "bg-azure text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Generate with AI
          </button>
          <button
            type="button"
            onClick={() => setLeftTab("saved")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
              leftTab === "saved"
                ? "bg-azure text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Saved
          </button>
          <button
            type="button"
            onClick={() => setLeftTab("catalog")}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
              leftTab === "catalog"
                ? "bg-azure text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Catalog
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {leftTab === "templates" ? (
            <TemplateSelector
              templates={templates}
              selectedTemplateId={selectedTemplateId}
              isLoading={isLoading}
              onSelect={loadTemplate}
            />
          ) : leftTab === "generate" ? (
            <PromptArchitectureForm
              isGenerating={isGenerating}
              error={generationError}
              clarifyingQuestions={promptResponse?.clarifying_questions ?? []}
              onGenerate={handleGenerateFromPrompt}
              onSubmitClarifications={handleSubmitClarifications}
            />
          ) : leftTab === "saved" ? (
            <SavedArchitecturesPanel
              architectures={savedArchitectures}
              selectedArchitectureId={selectedSavedArchitectureId}
              isLoading={isLoadingSaved}
              error={savedError}
              onRefresh={loadSavedArchitectures}
              onLoad={handleLoadSavedArchitecture}
              onDelete={handleDeleteSavedArchitecture}
            />
          ) : (
            <ServiceCatalogPanel
              graph={graph}
              services={azureServices}
              isLoading={isLoadingServices}
              error={catalogError}
              onRefresh={loadAzureServices}
              onAddService={handleAddCatalogService}
            />
          )}
        </div>
      </aside>

      <section className="flex min-w-0 flex-col">
        <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold text-ink">
              {graph?.project.name ?? "Architecture Diagram"}
            </h2>
            <p className="mt-1 truncate text-sm text-slate-600">
              {graph?.project.description ?? "Load a template or generate from a prompt."}
            </p>
          </div>
          {graph && (
            <div className="flex items-center gap-3">
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {graph.project.cloud_provider} - {graph.project.architecture_type}
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveArchitecture}
                className="rounded-md bg-teal px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isSaving ? "Saving" : "Save Architecture"}
              </button>
              <button
                type="button"
                onClick={() => setIsPresentationMode(true)}
                className="rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
              >
                Start Walkthrough
              </button>
              {saveStatus && <span className="text-xs text-slate-500">{saveStatus}</span>}
            </div>
          )}
        </header>

        {error && !graph && (
          <div className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="min-h-0 flex-1">
          <ArchitectureCanvas
            graph={graph}
            nodes={nodes}
            edges={edges}
            highlightedNodeId={highlightedNodeId}
            onNodesChange={setNodes}
            onEdgesChange={setEdges}
            onNodeHover={(node) => {
              if (pinnedNodeId) {
                return;
              }
              setSelectedNode(node);
              setSelectedEdge(null);
              setHighlightedNodeId(node.id);
            }}
            onNodeHoverEnd={() => {
              if (!pinnedNodeId) {
                setSelectedNode(null);
                setHighlightedNodeId(null);
              }
            }}
            onNodeClick={(node) => {
              setPinnedNodeId(node.id);
              setSelectedNode(node);
              setSelectedEdge(null);
              setHighlightedNodeId(node.id);
            }}
            onEdgeSelect={(edge) => {
              setPinnedNodeId(null);
              setSelectedEdge(edge);
              setSelectedNode(null);
              setHighlightedNodeId(edge.source);
            }}
            onCanvasReset={() => {
              setPinnedNodeId(null);
              setSelectedNode(null);
              setSelectedEdge(null);
              setHighlightedNodeId(null);
            }}
          />
        </div>
      </section>

      <aside className="h-full overflow-y-auto border-l border-slate-200 bg-white">
        <NodeDetailPanel node={selectedNode} />
        <EdgeDetailPanel edge={selectedEdge} />
        <PayloadFlowPanel graph={graph} selectedNode={selectedNode} selectedEdge={selectedEdge} />
        <div className="sticky top-0 z-10 grid grid-cols-3 gap-2 border-y border-slate-200 bg-white px-3 py-3">
          {rightTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRightTab(tab.id)}
              className={`rounded-md px-2 py-2 text-sm font-semibold transition ${
                rightTab === tab.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {rightTab === "validation" && (
          <ValidationPanel
            selectedTemplateId={selectedTemplateId}
            validation={validation}
            isValidating={isValidating}
            error={graph ? error : generationError}
            onValidate={handleValidate}
            canValidate={Boolean(graph)}
            validateLabel={isEdited || !selectedTemplateId ? "Re-validate Architecture" : "Validate Architecture"}
          />
        )}
        {rightTab === "reasoning" && (
          <ReasoningReportPanel response={promptResponse} graph={graph} />
        )}
        {rightTab === "edit" && (
          <GraphEditorPanel
            graph={graph}
            selectedNode={selectedNode}
            selectedEdge={selectedEdge}
            edgeSuggestions={edgeSuggestions}
            isLoadingEdgeSuggestions={isLoadingEdgeSuggestions}
            onGraphChange={handleGraphChange}
            onSelectionClear={clearSelection}
            onApproveEdgeSuggestion={approveEdgeSuggestion}
            onRejectEdgeSuggestion={rejectEdgeSuggestion}
          />
        )}
        {rightTab === "optimize" && (
          <OptimizationSuggestionsPanel
            suggestions={optimizationSuggestions}
            isLoading={isLoadingOptimizations}
            error={optimizationError}
            canSuggest={Boolean(graph)}
            onSuggest={handleSuggestOptimizations}
            onApprove={approveOptimizationSuggestion}
            onReject={rejectOptimizationSuggestion}
          />
        )}
        {rightTab === "docs" && (
          <DocumentationPanel
            markdown={documentationMarkdown}
            isLoading={isGeneratingDocumentation}
            error={documentationError}
            canGenerate={Boolean(graph)}
            onGenerate={handleGenerateDocumentation}
            onMarkdownChange={setDocumentationMarkdown}
          />
        )}
        {rightTab === "exports" && <ExportPanel graph={graph} flowNodes={nodes} />}
      </aside>
      {graph && isPresentationMode && (
        <PresentationMode
          graph={graph}
          validation={validation}
          onExit={() => setIsPresentationMode(false)}
        />
      )}
    </main>
  );
}
