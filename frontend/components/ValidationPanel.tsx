"use client";

import type { ValidationSummary } from "@/types/architecture";

interface ValidationPanelProps {
  selectedTemplateId: string | null;
  validation: ValidationSummary | null;
  isValidating: boolean;
  error: string | null;
  onValidate: () => void;
  canValidate?: boolean;
  validateLabel?: string;
}

function MessageList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-700">
          {items.map((item) => (
            <li key={item} className="rounded-md border border-slate-200 bg-white px-3 py-2">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-500">None.</p>
      )}
    </section>
  );
}

export function ValidationPanel({
  selectedTemplateId,
  validation,
  isValidating,
  error,
  onValidate,
  canValidate,
  validateLabel = "Validate Architecture",
}: ValidationPanelProps) {
  const isValidateEnabled = canValidate ?? Boolean(selectedTemplateId);

  return (
    <section className="px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Validation</h2>
          {validation && (
            <p className="mt-1 text-xs text-slate-500">
              {validation.node_count} nodes - {validation.edge_count} edges -{" "}
              {validation.group_count} groups
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={!isValidateEnabled || isValidating}
          onClick={onValidate}
          className="rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isValidating ? "Validating" : validateLabel}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {validation && (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
          <div
            className={`text-sm font-semibold ${
              validation.is_valid ? "text-teal" : "text-red-700"
            }`}
          >
            {validation.is_valid ? "Graph is structurally valid" : "Graph needs attention"}
          </div>
          <div className="mt-2 rounded-md bg-white px-3 py-2 text-sm text-slate-700">
            Production readiness score:{" "}
            <span className="font-semibold text-ink">{validation.score}/100</span>
          </div>
          <MessageList title="Critical Issues" items={validation.critical_issues ?? []} />
          <MessageList title="Warnings" items={validation.warnings} />
          <MessageList title="Recommendations" items={validation.recommendations} />
          <MessageList title="Missing Details" items={validation.missing_details} />
        </div>
      )}
    </section>
  );
}
