"use client";

import { useMemo, useState } from "react";
import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node } from "@xyflow/react";

import { mapGraphToFlow, type ArchitectureEdgeData, type ArchitectureNodeData } from "@/lib/graphMapper";
import type { ArchitectureEdge, ArchitectureGraph, ValidationSummary } from "@/types/architecture";

type PresentationView = "business" | "technical" | "security";

interface PresentationModeProps {
  graph: ArchitectureGraph;
  validation: ValidationSummary | null;
  onExit: () => void;
}

function payloadName(edge: ArchitectureEdge) {
  const name = edge.payload_metadata.metadata.payload_name;
  return typeof name === "string" && name.trim() ? name : edge.label;
}

function nodeLabel(graph: ArchitectureGraph, nodeId: string) {
  return graph.nodes.find((node) => node.id === nodeId)?.label ?? nodeId;
}

function nodeSecurityNotes(graph: ArchitectureGraph, nodeId: string) {
  return graph.nodes.find((node) => node.id === nodeId)?.security_notes ?? [];
}

function relatedValidationWarnings(validation: ValidationSummary | null, edge: ArchitectureEdge) {
  if (!validation) {
    return [];
  }
  const terms = [edge.source, edge.target, edge.label, edge.flow_type].map((item) => item.toLowerCase());
  return [...validation.critical_issues, ...validation.warnings, ...validation.recommendations].filter((item) =>
    terms.some((term) => item.toLowerCase().includes(term)),
  );
}

export function PresentationMode({ graph, validation, onExit }: PresentationModeProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [view, setView] = useState<PresentationView>("business");
  const steps = graph.edges;
  const currentEdge = steps[stepIndex] ?? null;

  const mapped = useMemo(() => mapGraphToFlow(graph), [graph]);

  const displayNodes = useMemo(() => {
    if (!currentEdge) {
      return mapped.nodes;
    }

    return mapped.nodes.map((node): Node<ArchitectureNodeData> => {
      const isActive = node.id === currentEdge.source || node.id === currentEdge.target;
      const isSource = node.id === currentEdge.source;
      const isTarget = node.id === currentEdge.target;

      return {
        ...node,
        style: {
          ...node.style,
          opacity: isActive ? 1 : 0.18,
          border: isSource
            ? "4px solid #0f766e"
            : isTarget
              ? "4px solid #2764c9"
              : node.style?.border,
          boxShadow: isActive
            ? "0 0 0 6px rgba(39, 100, 201, 0.16), 0 20px 40px rgba(15, 23, 42, 0.18)"
            : "none",
        },
      };
    });
  }, [currentEdge, mapped.nodes]);

  const displayEdges = useMemo(() => {
    if (!currentEdge) {
      return mapped.edges;
    }

    return mapped.edges.map((edge): Edge<ArchitectureEdgeData> => {
      const architectureEdge = edge.data?.architectureEdge;
      const isActive =
        architectureEdge?.source === currentEdge.source &&
        architectureEdge?.target === currentEdge.target &&
        architectureEdge?.label === currentEdge.label;

      return {
        ...edge,
        animated: isActive,
        style: {
          ...edge.style,
          opacity: isActive ? 1 : 0.12,
          stroke: isActive ? "#0f172a" : edge.style?.stroke,
          strokeWidth: isActive ? 5 : 1.5,
        },
        labelStyle: {
          ...edge.labelStyle,
          opacity: isActive ? 1 : 0.18,
          fontWeight: isActive ? 800 : edge.labelStyle?.fontWeight,
        },
      };
    });
  }, [currentEdge, mapped.edges]);

  function nextStep() {
    setStepIndex((current) => Math.min(current + 1, Math.max(steps.length - 1, 0)));
  }

  function previousStep() {
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  if (!currentEdge) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <h2 className="text-xl font-semibold">No Walkthrough Steps</h2>
          <p className="mt-2 text-sm text-slate-300">Add edges to the architecture before presenting.</p>
          <button
            type="button"
            onClick={onExit}
            className="mt-5 rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950"
          >
            Exit Presentation
          </button>
        </div>
      </div>
    );
  }

  const sourceLabel = nodeLabel(graph, currentEdge.source);
  const targetLabel = nodeLabel(graph, currentEdge.target);
  const securityNotes = [
    ...nodeSecurityNotes(graph, currentEdge.source),
    ...nodeSecurityNotes(graph, currentEdge.target),
  ];
  const failurePoints = relatedValidationWarnings(validation, currentEdge);

  return (
    <div className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)_390px] bg-slate-950 text-white">
      <section className="flex min-w-0 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-800 px-6">
          <div>
            <h1 className="text-lg font-semibold">{graph.project.name}</h1>
            <p className="text-xs text-slate-400">
              Step {stepIndex + 1} of {steps.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="rounded-md border border-slate-600 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Exit Presentation
          </button>
        </header>

        <div className="min-h-0 flex-1 bg-slate-100">
          <ReactFlow
            nodes={displayNodes}
            edges={displayEdges}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
          >
            <Background color="#cbd5e1" gap={20} />
            <MiniMap pannable zoomable nodeStrokeWidth={3} />
            <Controls />
          </ReactFlow>
        </div>
      </section>

      <aside className="flex min-h-0 flex-col border-l border-slate-800 bg-slate-950">
        <div className="border-b border-slate-800 p-5">
          <div className="grid grid-cols-3 gap-2">
            {(["business", "technical", "security"] as PresentationView[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setView(item)}
                className={`rounded-md px-3 py-2 text-sm font-semibold capitalize ${
                  view === item ? "bg-white text-slate-950" : "bg-slate-800 text-slate-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <h2 className="text-xl font-semibold">
            {sourceLabel} to {targetLabel}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">{currentEdge.description}</p>

          {view === "business" && (
            <section className="mt-6 space-y-4 text-sm leading-6 text-slate-200">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Current Flow
                </h3>
                <p className="mt-2">
                  {sourceLabel} sends {payloadName(currentEdge)} to {targetLabel}.
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  What Happens
                </h3>
                <p className="mt-2">{currentEdge.description}</p>
              </div>
            </section>
          )}

          {view === "technical" && (
            <section className="mt-6 space-y-4 text-sm leading-6 text-slate-200">
              <Info label="Payload" value={payloadName(currentEdge)} />
              <Info label="Format" value={currentEdge.payload_metadata.format} />
              <Info label="Protocol" value={currentEdge.payload_metadata.protocol} />
              <Info label="Flow Type" value={currentEdge.flow_type} />
              <Info label="Retry Strategy" value={currentEdge.payload_metadata.retry_strategy ?? "None specified"} />
              <Info label="Encryption" value={currentEdge.payload_metadata.encryption ?? "None specified"} />
            </section>
          )}

          {view === "security" && (
            <section className="mt-6 space-y-4 text-sm leading-6 text-slate-200">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Security Notes
                </h3>
                {securityNotes.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {securityNotes.map((note) => (
                      <li key={note} className="rounded-md bg-slate-900 px-3 py-2">
                        {note}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-slate-400">No security notes for this step.</p>
                )}
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Possible Failure Points
                </h3>
                {failurePoints.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {failurePoints.map((item) => (
                      <li key={item} className="rounded-md bg-slate-900 px-3 py-2">
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-slate-400">No validation findings tied to this step.</p>
                )}
              </div>
            </section>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-slate-800 p-5">
          <button
            type="button"
            onClick={previousStep}
            disabled={stepIndex === 0}
            className="rounded-md border border-slate-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-600"
          >
            Previous
          </button>
          <span className="text-xs text-slate-400">
            Step {stepIndex + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={nextStep}
            disabled={stepIndex >= steps.length - 1}
            className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            Next
          </button>
        </footer>
      </aside>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-900 px-3 py-2">
      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <span className="mt-1 block text-slate-100">{value}</span>
    </div>
  );
}
