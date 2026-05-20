"use client";

import type { ArchitectureOptimizationSuggestion } from "@/types/architecture";

interface OptimizationSuggestionsPanelProps {
  suggestions: ArchitectureOptimizationSuggestion[];
  isLoading: boolean;
  error: string | null;
  canSuggest: boolean;
  onSuggest: () => void;
  onApprove: (suggestion: ArchitectureOptimizationSuggestion) => void;
  onReject: (suggestionId: string) => void;
}

export function OptimizationSuggestionsPanel({
  suggestions,
  isLoading,
  error,
  canSuggest,
  onSuggest,
  onApprove,
  onReject,
}: OptimizationSuggestionsPanelProps) {
  return (
    <section className="px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Optimization Suggestions</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Suggestions require approval before changing the graph.
          </p>
        </div>
        <button
          type="button"
          disabled={!canSuggest || isLoading}
          onClick={onSuggest}
          className="rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isLoading ? "Checking" : "Suggest"}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {!isLoading && suggestions.length === 0 && (
        <p className="mt-4 text-sm leading-6 text-slate-500">
          Run validation, then request optimization suggestions.
        </p>
      )}

      <div className="mt-4 space-y-3">
        {suggestions.map((suggestion) => (
          <article key={suggestion.id} className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">{suggestion.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {suggestion.type} - {suggestion.confidence} confidence - {suggestion.risk} risk
                </p>
              </div>
            </div>

            <section className="mt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Reasoning
              </h4>
              <p className="mt-1 text-sm leading-6 text-slate-700">{suggestion.reasoning}</p>
            </section>

            <section className="mt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Impact
              </h4>
              <p className="mt-1 text-sm leading-6 text-slate-700">{suggestion.impact}</p>
            </section>

            <section className="mt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Proposed Change
              </h4>
              <pre className="mt-1 max-h-44 overflow-auto rounded-md bg-ink p-3 text-xs leading-5 text-white">
                {JSON.stringify(suggestion.proposed_change, null, 2)}
              </pre>
            </section>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => onReject(suggestion.id)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => onApprove(suggestion)}
                className="rounded-md bg-teal px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Approve
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
