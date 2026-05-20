"use client";

interface DocumentationPanelProps {
  markdown: string;
  isLoading: boolean;
  error: string | null;
  canGenerate: boolean;
  onGenerate: () => void;
  onMarkdownChange: (markdown: string) => void;
}

function downloadMarkdown(markdown: string) {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "architecture-documentation.md";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function DocumentationPanel({
  markdown,
  isLoading,
  error,
  canGenerate,
  onGenerate,
  onMarkdownChange,
}: DocumentationPanelProps) {
  async function copyMarkdown() {
    if (!markdown) {
      return;
    }
    await navigator.clipboard.writeText(markdown);
  }

  return (
    <section className="px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Documentation</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Generate Markdown from the current graph and validation data.
          </p>
        </div>
        <button
          type="button"
          disabled={!canGenerate || isLoading}
          onClick={onGenerate}
          className="rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isLoading ? "Generating" : "Generate Documentation"}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <textarea
        className="mt-4 h-[520px] w-full resize-y rounded-md border border-slate-300 bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-50 outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
        value={markdown}
        onChange={(event) => onMarkdownChange(event.target.value)}
        placeholder="Generated Markdown documentation will appear here."
      />

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          disabled={!markdown}
          onClick={copyMarkdown}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Copy Markdown
        </button>
        <button
          type="button"
          disabled={!markdown}
          onClick={() => downloadMarkdown(markdown)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Download .md
        </button>
      </div>
    </section>
  );
}
