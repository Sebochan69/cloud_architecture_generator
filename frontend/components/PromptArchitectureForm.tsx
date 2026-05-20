"use client";

import { FormEvent, useEffect, useState } from "react";

import type { ClarificationAnswer } from "@/types/architecture";

const examplePrompt =
  "Build an Azure document processing pipeline where users upload PDFs, extract fields, store results, and view dashboard analytics.";

interface PromptArchitectureFormProps {
  isGenerating: boolean;
  error: string | null;
  clarifyingQuestions: string[];
  onGenerate: (prompt: string) => Promise<void>;
  onSubmitClarifications: (
    originalPrompt: string,
    clarifications: ClarificationAnswer[],
  ) => Promise<void>;
}

// Sends natural language to the backend only; all AI and graph generation stay server-side.
export function PromptArchitectureForm({
  isGenerating,
  error,
  clarifyingQuestions,
  onGenerate,
  onSubmitClarifications,
}: PromptArchitectureFormProps) {
  const [prompt, setPrompt] = useState(examplePrompt);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    setAnswers({});
  }, [clarifyingQuestions]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();

    if (!trimmedPrompt || isGenerating) {
      return;
    }

    await onGenerate(trimmedPrompt);
  }

  async function handleClarificationSubmit() {
    const clarifications = clarifyingQuestions.map((question) => ({
      question,
      answer: answers[question]?.trim() ?? "",
    }));

    await onSubmitClarifications(prompt.trim(), clarifications);
  }

  const canSubmitClarifications =
    clarifyingQuestions.length > 0 &&
    clarifyingQuestions.every((question) => (answers[question]?.trim() ?? "").length > 0);

  return (
    <form onSubmit={handleSubmit} className="flex h-full flex-col px-5 py-4">
      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Natural Language Request
      </label>
      <textarea
        className="mt-2 min-h-44 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm leading-6 text-ink shadow-sm outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        placeholder={examplePrompt}
      />

      {error && (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-700">
          {error}
        </div>
      )}

      {clarifyingQuestions.length > 0 && (
        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3">
          <h2 className="text-sm font-semibold text-ink">Clarifying Questions</h2>
          <div className="mt-3 space-y-3">
            {clarifyingQuestions.map((question) => (
              <label key={question} className="block">
                <span className="text-xs font-semibold text-slate-700">{question}</span>
                <input
                  className="mt-1 w-full rounded-md border border-amber-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-azure focus:ring-2 focus:ring-blue-100"
                  value={answers[question] ?? ""}
                  onChange={(event) =>
                    setAnswers((current) => ({
                      ...current,
                      [question]: event.target.value,
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            disabled={isGenerating || !canSubmitClarifications}
            onClick={handleClarificationSubmit}
            className="mt-4 w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isGenerating ? "Generating" : "Submit Answers"}
          </button>
        </div>
      )}

      <button
        type="submit"
        disabled={isGenerating || prompt.trim().length === 0}
        className="mt-4 rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isGenerating ? "Generating" : "Generate Architecture"}
      </button>

      <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600">
        The frontend calls the backend generation endpoint and renders the returned graph. It does
        not select services or create AI output locally.
      </div>
    </form>
  );
}
