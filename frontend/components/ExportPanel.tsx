"use client";

import { useState } from "react";
import type { Node } from "@xyflow/react";

import { exportToDrawioXml } from "@/lib/drawioExporter";
import { exportToHtmlWalkthrough } from "@/lib/htmlWalkthroughExporter";
import { exportToMermaid } from "@/lib/mermaidExporter";
import type { ArchitectureGraph } from "@/types/architecture";

interface ExportPanelProps {
  graph: ArchitectureGraph | null;
  flowNodes: Node[];
}

export function ExportPanel({ graph, flowNodes }: ExportPanelProps) {
  const [mermaid, setMermaid] = useState("");
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  function downloadTextFile(content: string, fileName: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleGenerate() {
    if (!graph) {
      return;
    }

    setMermaid(exportToMermaid(graph));
    setCopyStatus(null);
  }

  async function handleCopy() {
    if (!mermaid) {
      return;
    }

    try {
      await navigator.clipboard.writeText(mermaid);
      setCopyStatus("Copied to clipboard.");
    } catch {
      setCopyStatus("Clipboard copy failed. Select the text and copy manually.");
    }
  }

  function handleDownloadDrawio() {
    if (!graph) {
      return;
    }

    downloadTextFile(
      exportToDrawioXml(graph, flowNodes),
      `${graph.template_id}.drawio`,
      "application/xml;charset=utf-8",
    );
  }

  function handleDownloadHtmlWalkthrough() {
    if (!graph) {
      return;
    }

    downloadTextFile(
      exportToHtmlWalkthrough(graph),
      "architecture-walkthrough.html",
      "text/html;charset=utf-8",
    );
  }

  return (
    <section className="border-t border-slate-200 px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Mermaid Export</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Generate a Markdown-ready flowchart from the loaded graph.
          </p>
        </div>
        <button
          type="button"
          disabled={!graph}
          onClick={handleGenerate}
          className="rounded-md bg-teal px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Generate Mermaid
        </button>
      </div>

      <textarea
        className="mt-4 h-64 w-full resize-y rounded-md border border-slate-300 bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-50 outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
        value={mermaid}
        readOnly
        placeholder="Mermaid flowchart output will appear here."
      />

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={!mermaid}
          onClick={handleCopy}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Copy to Clipboard
        </button>
        {copyStatus && <span className="text-xs text-slate-500">{copyStatus}</span>}
      </div>

      <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">draw.io Export</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Download editable diagrams.net XML using the current canvas layout.
            </p>
          </div>
          <button
            type="button"
            disabled={!graph}
            onClick={handleDownloadDrawio}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            Download draw.io XML
          </button>
        </div>
      </div>

      <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">HTML Walkthrough</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Download a standalone interactive diagram with embedded graph data.
            </p>
          </div>
          <button
            type="button"
            disabled={!graph}
            onClick={handleDownloadHtmlWalkthrough}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            Download HTML Walkthrough
          </button>
        </div>
      </div>
    </section>
  );
}
