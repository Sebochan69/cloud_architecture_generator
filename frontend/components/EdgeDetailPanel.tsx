"use client";

import type { ArchitectureEdge } from "@/types/architecture";

interface EdgeDetailPanelProps {
  edge: ArchitectureEdge | null;
}

function payloadExample(edge: ArchitectureEdge) {
  return JSON.stringify(
    {
      classification: edge.payload_metadata.data_classification,
      format: edge.payload_metadata.format,
      protocol: edge.payload_metadata.protocol,
      metadata: edge.payload_metadata.metadata,
    },
    null,
    2,
  );
}

export function EdgeDetailPanel({ edge }: EdgeDetailPanelProps) {
  if (!edge) {
    return (
      <section className="border-b border-slate-200 px-5 py-5">
        <h2 className="text-sm font-semibold text-ink">Edge Details</h2>
        <p className="mt-2 text-sm leading-5 text-slate-500">
          Click an edge to inspect payload metadata.
        </p>
      </section>
    );
  }

  return (
    <section className="border-b border-slate-200 px-5 py-5">
      <h2 className="text-base font-semibold text-ink">{edge.label}</h2>
      <div className="mt-3 space-y-2 text-sm text-slate-700">
        <div>
          <span className="font-semibold text-slate-500">Source:</span> {edge.source}
        </div>
        <div>
          <span className="font-semibold text-slate-500">Target:</span> {edge.target}
        </div>
        <div>
          <span className="font-semibold text-slate-500">Flow type:</span> {edge.flow_type}
        </div>
        <div>
          <span className="font-semibold text-slate-500">Description:</span> {edge.description}
        </div>
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        <div>
          <span className="font-semibold text-slate-500">Payload name:</span> {edge.label}
        </div>
        <div className="mt-2">
          <span className="font-semibold text-slate-500">Payload format:</span>{" "}
          {edge.payload_metadata.format}
        </div>
        <div className="mt-2">
          <span className="font-semibold text-slate-500">Retry:</span>{" "}
          {edge.payload_metadata.retry_strategy ?? "None specified"}
        </div>
        <div className="mt-2">
          <span className="font-semibold text-slate-500">Encryption:</span>{" "}
          {edge.payload_metadata.encryption ?? "None specified"}
        </div>
      </div>

      <section className="mt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Payload Example
        </h3>
        <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-ink p-3 text-xs leading-5 text-white">
          {payloadExample(edge)}
        </pre>
      </section>
    </section>
  );
}
