# Product Roadmap

This roadmap organizes future development into practical phases. The current project already has the typed graph foundation, deterministic templates, validation, visualization, editing, save/load, exports, documentation, and presentation mode.

Future work should keep the same principle: the architecture graph remains the source of truth, catalog data constrains service selection, and AI suggestions require validation and user approval before changing a design.

## Guiding Principles

- Keep architecture graphs typed, validated, and export-ready.
- Prefer deterministic services for generation, validation, import, export, and persistence.
- Use AI for extraction, reasoning, summarization, and suggestions, not unbounded graph mutation.
- Keep cloud service catalogs as the source of truth for supported services.
- Preserve user approval for changes that affect diagrams, architecture decisions, or exports.
- Make every new feature usable in the demo flow and understandable to future contributors.

## Phase 1: Foundation Stabilization

Focus:

- Improve test coverage around graph validation, export utilities, save/load, and API contracts.
- Harden local persistence and error handling.
- Add clearer UI empty states and failure states.
- Improve graph layout consistency after editing, loading, and exporting.

Representative epics:

- Architecture Intelligence
- Diagram Features
- Export Features

## Phase 2: AI Planning Quality

Focus:

- Improve requirement extraction.
- Add multi-step clarification reasoning.
- Add confidence scoring and architecture comparison.
- Keep AI outputs catalog-constrained and backend-validated.

Representative epics:

- AI Improvements
- Advanced AI Features
- Architecture Intelligence

## Phase 3: Multi-Cloud Expansion

Focus:

- Add AWS and GCP service catalogs.
- Introduce provider-neutral architecture patterns.
- Support multi-cloud and hybrid architectures.
- Keep provider-specific validation rules isolated and testable.

Representative epics:

- Cloud Expansion
- Architecture Intelligence
- Infrastructure-as-Code

## Phase 4: Collaboration and Enterprise Readiness

Focus:

- Add authentication, RBAC, teams, projects, shared reviews, comments, version history, and audit logging.
- Move from local JSON persistence to a production database.
- Add project-level permission and ownership models.

Representative epics:

- Collaboration Features
- Enterprise Features

## Phase 5: Import, Reverse Engineering, and IaC

Focus:

- Generate infrastructure-as-code from approved architecture graphs.
- Import existing infrastructure definitions and convert them into architecture graphs.
- Add architecture diffing between generated, edited, imported, and deployed states.

Representative epics:

- Infrastructure-as-Code
- Import Systems
- Architecture Intelligence

## Epic Overview

| Epic | Purpose | Priority |
| --- | --- | --- |
| AI Improvements | Improve prompt understanding, pattern selection, comparison, and estimation quality. | High |
| Cloud Expansion | Extend the platform beyond Azure to AWS, GCP, multi-cloud, and hybrid designs. | Medium |
| Architecture Intelligence | Detect risks, bottlenecks, anti-patterns, compliance gaps, and performance issues. | High |
| Collaboration Features | Enable teams to review, comment, version, and share architectures. | Medium |
| Diagram Features | Improve diagram layout, grouping, payload animation, and navigation. | High |
| Export Features | Add more stakeholder-friendly and documentation-friendly export formats. | Medium |
| Enterprise Features | Add auth, RBAC, teams, audit logging, and analytics. | Medium |
| Infrastructure-as-Code | Export and reverse engineer Terraform, Bicep, Pulumi, and ARM templates. | High |
| Import Systems | Import existing diagrams, IaC files, ARM templates, and screenshots. | Medium |
| Advanced AI Features | Add architecture chat, explanation, transformation, and optimization workflows. | Medium |

## Suggested Milestones

### Milestone: Demo Hardening

- Add frontend smoke tests for template loading, graph rendering, validation, and exports.
- Add backend tests for all route modules.
- Add layout improvements for dense graphs.
- Add clearer error states when backend is offline.

### Milestone: AI Quality Upgrade

- Add structured LLM provider integration behind `llm_client.py`.
- Add model-agnostic schemas for requirement extraction, pattern selection, and documentation.
- Add fallback behavior when AI confidence is low.
- Add evaluation cases for common architecture prompts.

### Milestone: IaC Prototype

- Add Terraform export for a small approved subset of Azure services.
- Add validation warnings when graph metadata is insufficient for IaC.
- Add generated IaC preview and download.
- Add docs explaining what is and is not production-ready.

### Milestone: Collaboration Prototype

- Replace local JSON persistence with a database-backed project model.
- Add project list, project details, version history, and comments.
- Add authentication and simple ownership rules.

### Milestone: Multi-Cloud Prototype

- Add provider-neutral service categories.
- Add AWS service catalog and AWS validation rules.
- Add provider selection during generation.
- Add side-by-side Azure and AWS architecture comparison.

