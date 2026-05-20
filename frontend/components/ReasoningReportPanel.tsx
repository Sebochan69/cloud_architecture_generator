"use client";

import type { ReactNode } from "react";
import type { ArchitectureGraph, PromptArchitectureResponse } from "@/types/architecture";

interface ReasoningReportPanelProps {
  response: PromptArchitectureResponse | null;
  graph: ArchitectureGraph | null;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      <div className="mt-2 text-sm leading-6 text-slate-700">{children}</div>
    </section>
  );
}

function List({ items, empty = "None yet." }: { items: string[]; empty?: string }) {
  if (items.length === 0) {
    return <p className="text-slate-500">{empty}</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="rounded-md border border-slate-200 bg-white px-3 py-2">
          {item}
        </li>
      ))}
    </ul>
  );
}

function includesAny(value: string, terms: string[]) {
  const normalized = value.toLowerCase();
  return terms.some((term) => normalized.includes(term));
}

export function ReasoningReportPanel({ response, graph }: ReasoningReportPanelProps) {
  if (!response) {
    return (
      <section className="px-5 py-5">
        <h2 className="text-sm font-semibold text-ink">Reasoning</h2>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Generate an architecture from a prompt to view backend extraction, pattern selection, and
          catalog-approved service reasoning.
        </p>
      </section>
    );
  }

  const activeGraph = response.final_architecture_graph ?? graph;
  const validation = response.validation;
  const selectedPattern = response.selected_pattern;
  const customizations = response.customizations;
  const suggestedServices = customizations?.suggested_services ?? [];
  const serviceReasoning =
    activeGraph?.nodes.map((node) => `${node.label}: ${node.reasoning}`) ?? [];
  const flowSummary =
    activeGraph?.edges.map(
      (edge) =>
        `${edge.source} to ${edge.target}: ${edge.label} (${edge.flow_type}). ${edge.description}`,
    ) ?? [];
  const allWarnings = [...(validation?.critical_issues ?? []), ...(validation?.warnings ?? [])];
  const securityReview = allWarnings.filter((item) =>
    includesAny(item, ["security", "pii", "identity", "authentication", "key vault", "secret"]),
  );
  const reliabilityReview = [...allWarnings, ...(validation?.recommendations ?? [])].filter(
    (item) =>
      includesAny(item, [
        "retry",
        "queue",
        "dead-letter",
        "backup",
        "recovery",
        "monitor",
        "logging",
        "reliability",
      ]),
  );
  const risks = allWarnings.length > 0 ? allWarnings : customizations?.notes ?? [];
  const questions = [
    ...(selectedPattern.clarifying_questions ?? []),
    ...(activeGraph?.project.open_questions ?? []),
  ];

  return (
    <section className="px-5 py-5">
      <h2 className="text-sm font-semibold text-ink">Reasoning</h2>

      <Section title="Executive Summary">
        {response.status === "needs_clarification" ? (
          <p>
            Backend paused generation because the request needs clarification. Answer the questions
            in the prompt panel, then submit them to generate a stronger architecture.
          </p>
        ) : (
          <p>
            Backend selected{" "}
            <span className="font-semibold text-ink">
              {selectedPattern.pattern_id ?? "no pattern"}
            </span>{" "}
            with <span className="font-semibold text-ink">{selectedPattern.confidence}</span>{" "}
            confidence and returned{" "}
            <span className="font-semibold text-ink">{activeGraph?.nodes.length ?? 0}</span> nodes
            with <span className="font-semibold text-ink">{activeGraph?.edges.length ?? 0}</span>{" "}
            flows.
          </p>
        )}
      </Section>

      <Section title="Selected Architecture Pattern">
        <p>{selectedPattern.reasoning || "No pattern reasoning returned."}</p>
      </Section>

      <Section title="Service Reasoning">
        <List items={serviceReasoning} empty="No service reasoning returned." />
      </Section>

      <Section title="Customization Reasoning">
        <List
          items={suggestedServices.map(
            (service) =>
              `${service.service_id}: ${service.reasoning} Placement: ${service.placement.layer}.`,
          )}
          empty="No optional catalog-approved services were suggested."
        />
      </Section>

      <Section title="Data Flow Summary">
        <List items={flowSummary} empty="No data flow summary is available." />
      </Section>

      <Section title="Security Review">
        <List
          items={securityReview}
          empty="No security-specific risks were returned by validation."
        />
      </Section>

      <Section title="Reliability Review">
        <List
          items={reliabilityReview}
          empty="No reliability-specific risks were returned by validation."
        />
      </Section>

      <Section title="Scalability Review">
        <p>
          Requested volume is{" "}
          <span className="font-semibold text-ink">
            {response.extracted_requirements.volume || "unknown"}
          </span>
          . Review service sizing, partitioning, and throughput limits before production use.
        </p>
      </Section>

      <Section title="Assumptions">
        <List items={activeGraph?.project.assumptions ?? []} />
      </Section>

      <Section title="Risks">
        <List items={risks} empty="No risks were returned." />
      </Section>

      <Section title="Recommended Next Questions">
        <List
          items={[...response.clarifying_questions, ...questions]}
          empty="No clarifying questions were returned."
        />
      </Section>
    </section>
  );
}
