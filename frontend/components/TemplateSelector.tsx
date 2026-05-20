"use client";

import type { TemplateSummary } from "@/types/architecture";

interface TemplateSelectorProps {
  templates: TemplateSummary[];
  selectedTemplateId: string | null;
  isLoading: boolean;
  onSelect: (templateId: string) => void;
}

export function TemplateSelector({
  templates,
  selectedTemplateId,
  isLoading,
  onSelect,
}: TemplateSelectorProps) {
  return (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="px-5 py-4">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Template
        </label>
        <select
          className="mt-2 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-ink shadow-sm outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
          value={selectedTemplateId ?? ""}
          disabled={isLoading || templates.length === 0}
          onChange={(event) => onSelect(event.target.value)}
        >
          {templates.map((template) => (
            <option key={template.template_id} value={template.template_id}>
              {template.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {templates.map((template) => {
          const isSelected = template.template_id === selectedTemplateId;

          return (
            <button
              key={template.template_id}
              type="button"
              onClick={() => onSelect(template.template_id)}
              className={`mb-2 w-full rounded-md border px-3 py-3 text-left transition ${
                isSelected
                  ? "border-azure bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="text-sm font-semibold text-ink">{template.name}</div>
              <div className="mt-1 text-xs leading-5 text-slate-600">{template.description}</div>
              <div className="mt-2 text-xs text-slate-500">
                {template.cloud_provider} - {template.architecture_type}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
