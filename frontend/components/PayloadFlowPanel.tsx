"use client";

import type { ArchitectureEdge, ArchitectureGraph, ArchitectureNode } from "@/types/architecture";

interface PayloadFlowPanelProps {
  graph: ArchitectureGraph | null;
  selectedNode: ArchitectureNode | null;
  selectedEdge: ArchitectureEdge | null;
}

function payloadName(edge: ArchitectureEdge) {
  return `${edge.label} payload`;
}

function FlowItem({ edge, direction }: { edge: ArchitectureEdge; direction: "incoming" | "outgoing" }) {
  const nextDestination = direction === "incoming" ? edge.source : edge.target;

  return (
    <li className="rounded-md border border-slate-200 bg-white px-3 py-2">
      <div className="text-sm font-semibold text-ink">{payloadName(edge)}</div>
      <div className="mt-1 text-xs leading-5 text-slate-600">
        {edge.payload_metadata.format} · {edge.flow_type}
      </div>
      <div className="mt-2 text-xs leading-5 text-slate-700">
        {direction === "incoming" ? "From" : "Next"}: {nextDestination}
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-600">{edge.description}</p>
    </li>
  );
}

export function PayloadFlowPanel({ graph, selectedNode, selectedEdge }: PayloadFlowPanelProps) {
  if (!graph || (!selectedNode && !selectedEdge)) {
    return (
      <section className="border-b border-slate-200 px-5 py-5">
        <h2 className="text-sm font-semibold text-ink">Payload Flow</h2>
        <p className="mt-2 text-sm leading-5 text-slate-500">
          Select a node or edge to see how payloads move through the workflow.
        </p>
      </section>
    );
  }

  if (selectedEdge) {
    return (
      <section className="border-b border-slate-200 px-5 py-5">
        <h2 className="text-sm font-semibold text-ink">Payload Flow</h2>
        <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
          <div>
            <span className="font-semibold text-slate-500">Current component:</span>{" "}
            {selectedEdge.source}
          </div>
          <div className="mt-2">
            <span className="font-semibold text-slate-500">Outgoing payload:</span>{" "}
            {payloadName(selectedEdge)}
          </div>
          <div className="mt-2">
            <span className="font-semibold text-slate-500">Next destination:</span>{" "}
            {selectedEdge.target}
          </div>
          <div className="mt-2">
            <span className="font-semibold text-slate-500">Flow type:</span>{" "}
            {selectedEdge.flow_type}
          </div>
          <p className="mt-3 leading-6 text-slate-700">{selectedEdge.description}</p>
        </div>
      </section>
    );
  }

  const incoming = graph.edges.filter((edge) => edge.target === selectedNode?.id);
  const outgoing = graph.edges.filter((edge) => edge.source === selectedNode?.id);

  return (
    <section className="border-b border-slate-200 px-5 py-5">
      <h2 className="text-sm font-semibold text-ink">Payload Flow</h2>
      <div className="mt-3 rounded-md bg-mist px-3 py-2 text-sm">
        <span className="font-semibold text-slate-500">Current component:</span>{" "}
        {selectedNode?.label}
      </div>

      <section className="mt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Incoming Payloads
        </h3>
        {incoming.length > 0 ? (
          <ul className="mt-2 space-y-2">
            {incoming.map((edge) => (
              <FlowItem key={`${edge.source}-${edge.target}-${edge.label}`} edge={edge} direction="incoming" />
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No incoming payloads.</p>
        )}
      </section>

      <section className="mt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Outgoing Payloads
        </h3>
        {outgoing.length > 0 ? (
          <ul className="mt-2 space-y-2">
            {outgoing.map((edge) => (
              <FlowItem key={`${edge.source}-${edge.target}-${edge.label}`} edge={edge} direction="outgoing" />
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No outgoing payloads.</p>
        )}
      </section>
    </section>
  );
}
