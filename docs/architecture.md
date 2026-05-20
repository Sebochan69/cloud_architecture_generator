# Architecture Documentation

## Overview

The platform has two main parts:

- FastAPI backend for graph schemas, templates, validation, catalog loading, deterministic generation, persistence, suggestions, and documentation generation.
- Next.js frontend for visualization, editing, exporting, documentation preview, and presentation mode.

The central object is an `ArchitectureGraph`. Every workflow either creates, edits, validates, exports, saves, or presents this graph.

## Backend Overview

Backend responsibilities:

- Load deterministic templates from `backend/app/templates`.
- Validate graph JSON using Pydantic models.
- Serve catalog data from `backend/app/catalog`.
- Generate deterministic graphs from architecture patterns.
- Extract requirements and select patterns through a controlled AI boundary.
- Suggest catalog-approved service customizations and optimizations.
- Store saved architectures in local JSON.
- Generate Markdown documentation from existing graph data.

Important modules:

- `app/models/architecture.py`: Pydantic models for graph, validation, persistence, suggestions, and documentation.
- `app/services/template_loader.py`: Loads and validates template JSON.
- `app/services/graph_validator.py`: Checks structural and production-readiness risks.
- `app/services/catalog_loader.py`: Loads Azure services and pattern libraries.
- `app/services/architecture_generator.py`: Deterministic pattern-based graph generation.
- `app/services/architecture_store.py`: Local JSON save/load/delete.
- `app/services/edge_suggester.py`: Rule-based edge suggestions.
- `app/ai/llm_client.py`: Shared provider factory and helper functions for AI calls.
- `app/ai/providers/*`: Provider abstraction and OpenAI provider implementation.
- `app/ai/*`: Controlled AI boundary helpers with deterministic fallbacks.

## Frontend Overview

Frontend responsibilities:

- Fetch templates, generated graphs, catalog services, saved architectures, and suggestions from the backend.
- Render architecture graphs with React Flow.
- Support workflow highlighting and payload inspection.
- Provide controlled graph editing.
- Add catalog-approved Azure services as nodes.
- Approve/reject edge and optimization suggestions.
- Export Mermaid, draw.io XML, and standalone HTML walkthroughs.
- Generate Markdown documentation.
- Present the architecture in full-screen walkthrough mode.

Important modules:

- `app/page.tsx`: Main planner state and page composition.
- `components/ArchitectureCanvas.tsx`: React Flow rendering and highlighting.
- `components/GraphEditorPanel.tsx`: Node and edge editing.
- `components/ServiceCatalogPanel.tsx`: Azure service browsing and node insertion.
- `components/OptimizationSuggestionsPanel.tsx`: User-approved optimization flow.
- `components/PresentationMode.tsx`: Full-screen guided walkthrough.
- `lib/api.ts`: Backend API client.
- `lib/graphMapper.ts`: Converts backend graph to React Flow nodes/edges.
- `lib/*Exporter.ts`: Mermaid, draw.io, and HTML exports.
- `types/architecture.ts`: TypeScript mirror of backend schema.

## Graph Schema

`ArchitectureGraph` contains:

- Project metadata: name, description, cloud provider, architecture type, assumptions, open questions.
- Requirements: business goal, data sources, outputs, frequency, sensitivity.
- Nodes: service/component metadata such as Azure service, category, layer, purpose, inputs, outputs, security notes, and reasoning.
- Edges: source, target, label, flow type, description, payload metadata, retry, encryption, and example payloads.
- Groups: logical node groupings.
- Validation section: warnings, recommendations, missing details.
- Export support metadata.

This schema is intentionally frontend-ready and export-ready.

## AI Workflow

AI is introduced through controlled backend boundaries:

1. Requirement extraction from prompt.
2. Pattern selection from the approved pattern library.
3. Optional catalog-approved service customization.
4. Optimization suggestions.
5. Documentation drafting.

Important constraints:

- The AI does not directly create the final architecture graph. It extracts requirements, selects patterns, suggests customizations, and generates explanations. The deterministic architecture engine and validation layer remain the source of truth.
- Unsupported services are rejected.
- Pattern IDs and service IDs must come from local catalogs.
- User approval is required for optimization suggestions.
- Deterministic fallbacks exist when no provider is configured.

Provider flow:

```text
AI feature module -> app.ai.llm_client -> BaseLLMProvider -> OpenAIProvider
```

OpenAI is configured only in the backend. API keys should never be added to frontend environment files or client-side code.

Current AI modules:

- `requirement_extractor.py`
- `pattern_selector.py`
- `service_customizer.py`
- `reasoning_reporter.py`
- `architecture_optimizer.py`
- `documentation_generator.py`

Task-based model routing is configured with backend environment variables such as `OPENAI_REQUIREMENT_MODEL`, `OPENAI_PATTERN_MODEL`, `OPENAI_OPTIMIZER_MODEL`, and `OPENAI_DOCUMENTATION_MODEL`.

Future providers can be added by implementing `BaseLLMProvider`, registering the provider in `llm_client.py`, and keeping feature modules pointed at the shared `generate_json` or `generate_text` helpers.

## Validation Engine

The validation engine checks:

- Unique node IDs.
- Edge source/target references.
- Group node references.
- Missing security notes.
- Missing identity/authentication.
- PII without Key Vault/secrets management.
- Event-driven flows without retry/queue/dead-letter handling.
- Missing backup/recovery notes.
- Missing monitoring/logging.
- Data pipeline raw and curated layer gaps.
- Analytics output without reporting/serving layer.
- Missing payload metadata and examples.

Validation returns:

- `is_valid`
- `score`
- `critical_issues`
- `warnings`
- `recommendations`
- count metadata

## Export System

Exports are generated from the current graph:

- Mermaid: Markdown-ready flowchart.
- draw.io XML: editable diagrams.net diagram.
- HTML walkthrough: standalone interactive diagram with embedded graph data.
- Markdown documentation: narrative architecture documentation.

No export should invent services, requirements, or flows.

## Persistence

Saved architectures are stored in:

```text
backend/app/data/saved_architectures.json
```

Saved records include:

- id
- name
- description
- created_at
- updated_at
- source_type
- original_prompt
- architecture_graph
- validation_result
- reasoning_report

This is prototype storage. A production version should use SQLite, Postgres, or another durable store.

## Future Feature Plug-ins

Future features can plug in at these points:

- AI provider configuration in `app/ai/llm_client.py`.
- New Azure services in `catalog/azure_services.json`.
- New patterns in `catalog/architecture_patterns.json`.
- New validation rules in `services/graph_validator.py`.
- New export formats in `frontend/lib`.
- Collaboration/versioning around `architecture_store.py`.
- Deployment planning as a separate workflow after validation.
