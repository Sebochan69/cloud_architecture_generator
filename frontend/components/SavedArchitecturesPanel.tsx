"use client";

import type { SavedArchitecture } from "@/types/architecture";

interface SavedArchitecturesPanelProps {
  architectures: SavedArchitecture[];
  selectedArchitectureId: string | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onLoad: (architectureId: string) => void;
  onDelete: (architectureId: string) => void;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function SavedArchitecturesPanel({
  architectures,
  selectedArchitectureId,
  isLoading,
  error,
  onRefresh,
  onLoad,
  onDelete,
}: SavedArchitecturesPanelProps) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Saved Architectures</h2>
          <p className="mt-1 text-xs text-slate-500">{architectures.length} saved</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-ink shadow-sm hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="mx-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {isLoading && <p className="px-2 text-sm text-slate-500">Loading saved graphs...</p>}
        {!isLoading && architectures.length === 0 && (
          <p className="px-2 text-sm leading-6 text-slate-500">
            Saved architectures will appear here after you save a template or generated graph.
          </p>
        )}

        {architectures.map((architecture) => {
          const isSelected = architecture.id === selectedArchitectureId;

          return (
            <div
              key={architecture.id}
              className={`mb-2 rounded-md border px-3 py-3 ${
                isSelected ? "border-azure bg-blue-50" : "border-slate-200 bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => onLoad(architecture.id)}
                className="block w-full text-left"
              >
                <div className="text-sm font-semibold text-ink">{architecture.name}</div>
                <div className="mt-1 text-xs leading-5 text-slate-600">
                  {architecture.description || architecture.architecture_graph.project.description}
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  {architecture.source_type} - {formatDate(architecture.updated_at)}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDelete(architecture.id)}
                className="mt-3 rounded-md border border-red-200 bg-white px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
