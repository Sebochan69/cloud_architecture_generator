"use client";

import { useMemo, useState } from "react";

import type {
  ArchitectureEdge,
  ArchitectureGraph,
  ArchitectureNode,
  EdgeSuggestion,
} from "@/types/architecture";

interface GraphEditorPanelProps {
  graph: ArchitectureGraph | null;
  selectedNode: ArchitectureNode | null;
  selectedEdge: ArchitectureEdge | null;
  edgeSuggestions: EdgeSuggestion[];
  isLoadingEdgeSuggestions: boolean;
  onGraphChange: (graph: ArchitectureGraph) => void;
  onSelectionClear: () => void;
  onApproveEdgeSuggestion: (suggestion: EdgeSuggestion) => void;
  onRejectEdgeSuggestion: (suggestion: EdgeSuggestion) => void;
}

function linesToList(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function listToLines(items: string[]) {
  return items.join("\n");
}

function payloadExample(edge: ArchitectureEdge) {
  const example = edge.payload_metadata.metadata.payload_example;
  return JSON.stringify(example ?? {}, null, 2);
}

function edgePayloadName(edge: ArchitectureEdge) {
  const value = edge.payload_metadata.metadata.payload_name;
  return typeof value === "string" && value.trim() ? value : edge.label;
}

function nextCustomNodeId(graph: ArchitectureGraph) {
  let index = 1;
  const existing = new Set(graph.nodes.map((node) => node.id));
  while (existing.has(`custom_node_${index}`)) {
    index += 1;
  }
  return `custom_node_${index}`;
}

export function GraphEditorPanel({
  graph,
  selectedNode,
  selectedEdge,
  edgeSuggestions,
  isLoadingEdgeSuggestions,
  onGraphChange,
  onSelectionClear,
  onApproveEdgeSuggestion,
  onRejectEdgeSuggestion,
}: GraphEditorPanelProps) {
  const [newEdgeSource, setNewEdgeSource] = useState("");
  const [newEdgeTarget, setNewEdgeTarget] = useState("");
  const [newEdgeLabel, setNewEdgeLabel] = useState("Custom payload");

  const selectedEdgeIndex = useMemo(() => {
    if (!graph || !selectedEdge) {
      return -1;
    }
    const byReference = graph.edges.indexOf(selectedEdge);
    if (byReference >= 0) {
      return byReference;
    }
    return graph.edges.findIndex(
      (edge) =>
        edge.source === selectedEdge.source &&
        edge.target === selectedEdge.target &&
        edge.label === selectedEdge.label,
    );
  }, [graph, selectedEdge]);

  if (!graph) {
    return (
      <section className="px-5 py-5">
        <h2 className="text-sm font-semibold text-ink">Editor</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Load or generate an architecture before editing.
        </p>
      </section>
    );
  }

  const activeGraph = graph;

  function updateGraph(nextGraph: ArchitectureGraph) {
    onGraphChange(nextGraph);
  }

  function updateNode(patch: Partial<ArchitectureNode>) {
    if (!selectedNode) {
      return;
    }
    updateGraph({
      ...activeGraph,
      nodes: activeGraph.nodes.map((node) =>
        node.id === selectedNode.id ? { ...node, ...patch } : node,
      ),
    });
  }

  function updateEdge(patch: Partial<ArchitectureEdge>) {
    if (selectedEdgeIndex < 0) {
      return;
    }
    updateGraph({
      ...activeGraph,
      edges: activeGraph.edges.map((edge, index) =>
        index === selectedEdgeIndex ? { ...edge, ...patch } : edge,
      ),
    });
  }

  function updatePayloadMetadata(
    patch: Partial<ArchitectureEdge["payload_metadata"]>,
    metadataPatch?: Record<string, unknown>,
  ) {
    if (selectedEdgeIndex < 0) {
      return;
    }
    const edge = activeGraph.edges[selectedEdgeIndex];
    updateEdge({
      payload_metadata: {
        ...edge.payload_metadata,
        ...patch,
        metadata: {
          ...edge.payload_metadata.metadata,
          ...(metadataPatch ?? {}),
        },
      },
    });
  }

  function addNode() {
    const id = nextCustomNodeId(activeGraph);
    const node: ArchitectureNode = {
      id,
      label: "Custom Node",
      azure_service: "Custom / TBD",
      category: "custom",
      layer: "custom",
      purpose: "Describe this component's responsibility.",
      inputs: [],
      outputs: [],
      security_notes: [],
      reasoning: "Manually added by the planner.",
    };
    updateGraph({ ...activeGraph, nodes: [...activeGraph.nodes, node] });
  }

  function deleteSelectedNode() {
    if (!selectedNode) {
      return;
    }

    const connectedEdges = activeGraph.edges.filter(
      (edge) => edge.source === selectedNode.id || edge.target === selectedNode.id,
    );
    if (
      connectedEdges.length > 0 &&
      !window.confirm(
        `Deleting this node will also remove ${connectedEdges.length} connected edge(s). Continue?`,
      )
    ) {
      return;
    }

    updateGraph({
      ...activeGraph,
      nodes: activeGraph.nodes.filter((node) => node.id !== selectedNode.id),
      edges: activeGraph.edges.filter(
        (edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id,
      ),
      groups: activeGraph.groups.map((group) => ({
        ...group,
        node_ids: group.node_ids.filter((nodeId) => nodeId !== selectedNode.id),
      })),
    });
    onSelectionClear();
  }

  function addEdge() {
    if (!newEdgeSource || !newEdgeTarget || newEdgeSource === newEdgeTarget) {
      return;
    }

    const edge: ArchitectureEdge = {
      source: newEdgeSource,
      target: newEdgeTarget,
      label: newEdgeLabel.trim() || "Custom payload",
      flow_type: "manual",
      description: "Manually added architecture flow.",
      payload_metadata: {
        data_classification: activeGraph.requirements.sensitivity,
        format: "TBD",
        protocol: "TBD",
        retry_strategy: null,
        encryption: null,
        metadata: {
          payload_name: newEdgeLabel.trim() || "Custom payload",
          payload_example: {},
        },
      },
    };
    updateGraph({ ...activeGraph, edges: [...activeGraph.edges, edge] });
  }

  function deleteSelectedEdge() {
    if (selectedEdgeIndex < 0) {
      return;
    }
    updateGraph({
      ...activeGraph,
      edges: activeGraph.edges.filter((_, index) => index !== selectedEdgeIndex),
    });
    onSelectionClear();
  }

  return (
    <section className="px-5 py-5">
      <h2 className="text-sm font-semibold text-ink">Editor</h2>

      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Nodes</h3>
            <p className="mt-1 text-xs text-slate-500">{activeGraph.nodes.length} nodes</p>
          </div>
          <button
            type="button"
            onClick={addNode}
            className="rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Add Node
          </button>
        </div>
      </div>

      {selectedNode && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
          <h3 className="text-sm font-semibold text-ink">Suggested Connections</h3>
          {isLoadingEdgeSuggestions && (
            <p className="mt-2 text-sm text-slate-500">Finding likely connections...</p>
          )}
          {!isLoadingEdgeSuggestions && edgeSuggestions.length === 0 && (
            <p className="mt-2 text-sm leading-6 text-slate-500">
              No suggested connections for the selected node.
            </p>
          )}
          {!isLoadingEdgeSuggestions && edgeSuggestions.length > 0 && (
            <div className="mt-3 space-y-2">
              {edgeSuggestions.map((suggestion) => (
                <div
                  key={`${suggestion.source}-${suggestion.target}-${suggestion.reason}`}
                  className="rounded-md border border-slate-200 bg-white px-3 py-2"
                >
                  <div className="text-sm font-semibold text-ink">
                    {nodeLabel(activeGraph, suggestion.source)} to{" "}
                    {nodeLabel(activeGraph, suggestion.target)}
                  </div>
                  <div className="mt-1 text-xs leading-5 text-slate-600">
                    {suggestion.reason}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                      {suggestion.confidence}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRejectEdgeSuggestion(suggestion)}
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => onApproveEdgeSuggestion(suggestion)}
                        className="rounded-md bg-teal px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Approve Edge
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedNode && (
        <div className="mt-4 space-y-3 rounded-md border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink">Edit Selected Node</h3>
            <button
              type="button"
              onClick={deleteSelectedNode}
              className="rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
          <Field label="Label" value={selectedNode.label} onChange={(label) => updateNode({ label })} />
          <Field
            label="Azure service"
            value={selectedNode.azure_service}
            onChange={(azure_service) => updateNode({ azure_service })}
          />
          <Field label="Layer" value={selectedNode.layer} onChange={(layer) => updateNode({ layer })} />
          <Field
            label="Category"
            value={selectedNode.category}
            onChange={(category) => updateNode({ category })}
          />
          <TextArea
            label="Purpose"
            value={selectedNode.purpose}
            onChange={(purpose) => updateNode({ purpose })}
          />
          <TextArea
            label="Inputs"
            value={listToLines(selectedNode.inputs)}
            onChange={(value) => updateNode({ inputs: linesToList(value) })}
          />
          <TextArea
            label="Outputs"
            value={listToLines(selectedNode.outputs)}
            onChange={(value) => updateNode({ outputs: linesToList(value) })}
          />
          <TextArea
            label="Security notes"
            value={listToLines(selectedNode.security_notes)}
            onChange={(value) => updateNode({ security_notes: linesToList(value) })}
          />
          <TextArea
            label="Reasoning"
            value={selectedNode.reasoning}
            onChange={(reasoning) => updateNode({ reasoning })}
          />
        </div>
      )}

      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
        <h3 className="text-sm font-semibold text-ink">Add Edge</h3>
        <div className="mt-3 grid grid-cols-1 gap-3">
          <SelectField label="Source" value={newEdgeSource} nodes={activeGraph.nodes} onChange={setNewEdgeSource} />
          <SelectField label="Target" value={newEdgeTarget} nodes={activeGraph.nodes} onChange={setNewEdgeTarget} />
          <Field label="Label" value={newEdgeLabel} onChange={setNewEdgeLabel} />
          <button
            type="button"
            disabled={!newEdgeSource || !newEdgeTarget || newEdgeSource === newEdgeTarget}
            onClick={addEdge}
            className="rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Add Edge
          </button>
        </div>
      </div>

      {selectedEdge && selectedEdgeIndex >= 0 && (
        <div className="mt-4 space-y-3 rounded-md border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-ink">Edit Selected Edge</h3>
            <button
              type="button"
              onClick={deleteSelectedEdge}
              className="rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
          <Field label="Label" value={selectedEdge.label} onChange={(label) => updateEdge({ label })} />
          <TextArea
            label="Description"
            value={selectedEdge.description}
            onChange={(description) => updateEdge({ description })}
          />
          <Field
            label="Flow type"
            value={selectedEdge.flow_type}
            onChange={(flow_type) => updateEdge({ flow_type })}
          />
          <Field
            label="Payload name"
            value={edgePayloadName(selectedEdge)}
            onChange={(payloadName) => updatePayloadMetadata({}, { payload_name: payloadName })}
          />
          <Field
            label="Payload format"
            value={selectedEdge.payload_metadata.format}
            onChange={(format) => updatePayloadMetadata({ format })}
          />
          <TextArea
            label="Payload example JSON"
            value={payloadExample(selectedEdge)}
            onChange={(value) => {
              try {
                updatePayloadMetadata({}, { payload_example: JSON.parse(value || "{}") });
              } catch {
                updatePayloadMetadata({}, { payload_example: value });
              }
            }}
          />
        </div>
      )}
    </section>
  );
}

function nodeLabel(graph: ArchitectureGraph, nodeId: string) {
  return graph.nodes.find((node) => node.id === nodeId)?.label ?? nodeId;
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <input
        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-ink outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <textarea
        className="mt-1 min-h-20 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm leading-6 text-ink outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  nodes,
  onChange,
}: {
  label: string;
  value: string;
  nodes: ArchitectureNode[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <select
        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select node</option>
        {nodes.map((node) => (
          <option key={node.id} value={node.id}>
            {node.label}
          </option>
        ))}
      </select>
    </label>
  );
}
