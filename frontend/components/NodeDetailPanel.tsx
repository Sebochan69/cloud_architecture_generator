"use client";

import type { ArchitectureNode } from "@/types/architecture";

interface NodeDetailPanelProps {
  node: ArchitectureNode | null;
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm leading-5 text-slate-700">
          {items.map((item) => (
            <li key={item} className="rounded-md bg-slate-50 px-2 py-1">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-500">None specified.</p>
      )}
    </section>
  );
}

export function NodeDetailPanel({ node }: NodeDetailPanelProps) {
  if (!node) {
    return (
      <section className="border-b border-slate-200 px-5 py-5">
        <h2 className="text-sm font-semibold text-ink">Node Details</h2>
        <p className="mt-2 text-sm leading-5 text-slate-500">
          Click or hover a node to inspect its metadata.
        </p>
      </section>
    );
  }

  return (
    <section className="border-b border-slate-200 px-5 py-5">
      <h2 className="text-base font-semibold text-ink">{node.label}</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-md bg-mist px-2 py-2">
          <span className="block font-semibold text-slate-500">Azure service</span>
          <span className="mt-1 block text-ink">{node.azure_service}</span>
        </div>
        <div className="rounded-md bg-mist px-2 py-2">
          <span className="block font-semibold text-slate-500">Layer</span>
          <span className="mt-1 block text-ink">{node.layer}</span>
        </div>
        <div className="rounded-md bg-mist px-2 py-2">
          <span className="block font-semibold text-slate-500">Category</span>
          <span className="mt-1 block text-ink">{node.category}</span>
        </div>
        <div className="rounded-md bg-mist px-2 py-2">
          <span className="block font-semibold text-slate-500">Node ID</span>
          <span className="mt-1 block text-ink">{node.id}</span>
        </div>
      </div>

      <section className="mt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Purpose</h3>
        <p className="mt-2 text-sm leading-6 text-slate-700">{node.purpose}</p>
      </section>

      <ListBlock title="Inputs" items={node.inputs} />
      <ListBlock title="Outputs" items={node.outputs} />
      <ListBlock title="Security Notes" items={node.security_notes} />

      <section className="mt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Reasoning</h3>
        <p className="mt-2 text-sm leading-6 text-slate-700">{node.reasoning}</p>
      </section>
    </section>
  );
}
