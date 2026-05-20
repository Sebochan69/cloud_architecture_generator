"use client";

import { useMemo, useState } from "react";

import type { ArchitectureGraph, AzureServiceCatalogItem } from "@/types/architecture";

interface ServiceCatalogPanelProps {
  graph: ArchitectureGraph | null;
  services: AzureServiceCatalogItem[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onAddService: (service: AzureServiceCatalogItem) => void;
}

const categoryOrder = [
  "storage",
  "compute",
  "integration",
  "database",
  "ai",
  "security",
  "monitoring",
  "analytics",
];

function displayCategory(category: string) {
  const normalized = category.toLowerCase();
  if (["data_integration", "eventing", "messaging"].includes(normalized)) {
    return "integration";
  }
  if (["ai_service", "search"].includes(normalized)) {
    return "ai";
  }
  if (normalized === "observability") {
    return "monitoring";
  }
  if (normalized === "reporting") {
    return "analytics";
  }
  return normalized;
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      {items.length > 0 ? (
        <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-700">
          {items.map((item) => (
            <li key={item} className="rounded-md bg-slate-50 px-2 py-1">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-slate-500">None specified.</p>
      )}
    </section>
  );
}

export function ServiceCatalogPanel({
  graph,
  services,
  isLoading,
  error,
  onRefresh,
  onAddService,
}: ServiceCatalogPanelProps) {
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const groupedServices = useMemo(() => {
    const groups = new Map<string, AzureServiceCatalogItem[]>();
    for (const service of services) {
      const category = displayCategory(service.category);
      groups.set(category, [...(groups.get(category) ?? []), service]);
    }
    return Array.from(groups.entries()).sort(([left], [right]) => {
      const leftIndex = categoryOrder.indexOf(left);
      const rightIndex = categoryOrder.indexOf(right);
      return (leftIndex === -1 ? 99 : leftIndex) - (rightIndex === -1 ? 99 : rightIndex);
    });
  }, [services]);

  const selectedService =
    services.find((service) => service.id === selectedServiceId) ?? services[0] ?? null;
  const existingNodeIds = new Set(graph?.nodes.map((node) => node.id) ?? []);
  const pairingHints =
    selectedService?.pairs_well_with
      .filter((serviceId) => existingNodeIds.has(serviceId))
      .map((serviceId) => services.find((service) => service.id === serviceId)?.name ?? serviceId) ??
    [];

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Azure Service Catalog</h2>
          <p className="mt-1 text-xs text-slate-500">{services.length} approved services</p>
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

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {isLoading && <p className="px-2 text-sm text-slate-500">Loading services...</p>}

        {groupedServices.map(([category, categoryServices]) => (
          <section key={category} className="mb-4">
            <h3 className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {category}
            </h3>
            <div className="mt-2 space-y-2">
              {categoryServices.map((service) => {
                const isSelected = service.id === selectedService?.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelectedServiceId(service.id)}
                    className={`w-full rounded-md border px-3 py-2 text-left transition ${
                      isSelected
                        ? "border-azure bg-blue-50"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span className="block text-sm font-semibold text-ink">{service.name}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-600">
                      {service.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {selectedService && (
        <div className="max-h-[46%] overflow-y-auto border-t border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-ink">{selectedService.name}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{selectedService.description}</p>

          {pairingHints.length > 0 && (
            <div className="mt-3 rounded-md border border-teal/20 bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-900">
              This service commonly pairs with {pairingHints.join(", ")}.
            </div>
          )}

          <button
            type="button"
            disabled={!graph}
            onClick={() => onAddService(selectedService)}
            className="mt-4 w-full rounded-md bg-azure px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Add to Architecture
          </button>

          <ListBlock title="Common Use Cases" items={selectedService.common_use_cases} />
          <ListBlock title="Good For" items={selectedService.good_for} />
          <ListBlock title="Not Good For" items={selectedService.not_good_for} />
          <ListBlock title="Security Notes" items={selectedService.security_notes} />
          <ListBlock title="Cost Notes" items={selectedService.cost_notes} />
          <ListBlock
            title="Pairs Well With"
            items={selectedService.pairs_well_with.map(
              (serviceId) => services.find((service) => service.id === serviceId)?.name ?? serviceId,
            )}
          />
        </div>
      )}
    </div>
  );
}
