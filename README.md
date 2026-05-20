# AI-Assisted Cloud Architecture Planner

An interactive cloud architecture planning and visualization platform for Azure solution design. The project combines deterministic architecture graph foundations with controlled AI-assisted planning features, validation, export tooling, and presentation workflows.

The current system is intentionally constrained: AI can suggest or summarize, but the graph remains typed, validated, catalog-aware, and user-approved.

## Problem Statement

Architecture planning often starts as a mix of whiteboard diagrams, unstructured requirements, and partially documented assumptions. That makes it hard to validate production readiness, explain data flow, preserve reasoning, or convert a design into reusable documentation.

This project turns architecture planning into a structured workflow:

1. Capture or select requirements.
2. Generate or load a graph.
3. Validate risks and missing components.
4. Visualize and edit the architecture.
5. Export diagrams, walkthroughs, and documentation.
6. Present the data flow step by step.

## Target Users

- Cloud solution architects
- Data and AI engineers
- Pre-sales and consulting teams
- Technical product teams
- Portfolio reviewers evaluating AI/cloud engineering work

## Core Features

- Deterministic Azure architecture templates
- Natural-language architecture generation through backend APIs
- Clarifying questions for vague prompts
- React Flow architecture visualization
- Node and edge inspection
- Workflow highlighting for upstream/downstream paths
- Manual node and edge editing
- Azure Service Catalog sidebar
- Smart edge suggestions
- Backend validation and production-readiness scoring
- AI-assisted optimization suggestions requiring user approval
- Save/load/delete architecture records with local JSON storage
- Mermaid export
- draw.io / diagrams.net XML export
- Standalone HTML walkthrough export
- Markdown documentation generation
- Full-screen presentation mode / guided walkthrough

## Tech Stack

Backend:

- Python
- FastAPI
- Pydantic
- Local JSON persistence

Frontend:

- Next.js
- TypeScript
- React Flow
- Tailwind CSS

Architecture knowledge:

- Static Azure Service Catalog JSON
- Static Architecture Pattern Library JSON
- Deterministic validation and suggestion services

## Architecture Workflow

1. The user selects a deterministic template or enters a natural-language prompt.
2. The backend extracts requirements and selects an approved pattern.
3. The deterministic generator creates an architecture graph from catalog-backed services.
4. The validation engine scores the graph and returns warnings, recommendations, and critical issues.
5. The frontend renders the graph in React Flow.
6. The user can inspect, edit, validate, optimize, save, export, document, or present the architecture.

## Project Structure

```text
backend/
  app/
    ai/                  AI boundary and controlled suggestion/documentation helpers
    api/routes/          FastAPI route modules
    catalog/             Azure services, patterns, and connection rules
    models/              Pydantic graph and response models
    services/            Validation, catalog loading, generation, persistence
    templates/           Deterministic architecture templates
    main.py              FastAPI app entry point
  requirements.txt

frontend/
  app/page.tsx           Main planner interface
  components/            Panels, canvas, exports, editor, presentation mode
  lib/                   API client, graph mapping, exporters
  types/                 TypeScript schema mirror

docs/
  architecture.md
  demo_script.md
  sample_prompts.md
```

## Setup

Prerequisites:

- Python 3.11+
- Node.js 20+
- npm

Clone or open the project, then install backend and frontend dependencies.

### Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate
pip install -r requirements.txt
cp .env.example .env
```

OpenAI is optional for local deterministic demos, but required for live AI-backed extraction, selection, customization, optimization, reasoning, and documentation.

Backend-only AI environment variables:

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=your_backend_only_key
OPENAI_DEFAULT_MODEL=gpt-5.5
OPENAI_FAST_MODEL=gpt-5.5-mini
OPENAI_REASONING_MODEL=gpt-5.5
OPENAI_REQUIREMENT_MODEL=gpt-5.5-mini
OPENAI_PATTERN_MODEL=gpt-5.5-mini
OPENAI_CUSTOMIZATION_MODEL=gpt-5.5
OPENAI_REASONING_REPORT_MODEL=gpt-5.5
OPENAI_OPTIMIZER_MODEL=gpt-5.5
OPENAI_DOCUMENTATION_MODEL=gpt-5.5
```

Do not put OpenAI keys in `frontend/.env.local` or any browser-exposed variable. The frontend only calls the FastAPI backend.

The AI does not directly create the final architecture graph. It extracts requirements, selects patterns, suggests customizations, and generates explanations. The deterministic architecture engine and validation layer remain the source of truth.

Model routing strategy:

- Fast model: requirement extraction and pattern selection.
- Default/reasoning model: service customization, reasoning reports, optimization suggestions, and documentation.
- Task-specific overrides: use the `OPENAI_*_MODEL` variables when a workflow needs a different model.

Future providers can be added by implementing the backend `BaseLLMProvider` interface and registering the provider in `app/ai/llm_client.py`. Feature modules should continue to call the shared `generate_json` and `generate_text` helpers.

PowerShell activation alternative:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
```

For Git Bash on Windows, make sure `.env.local` contains:

```text
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8010
```

## Run Backend

From a backend terminal:

```bash
cd backend
source .venv/Scripts/activate
python -m uvicorn app.main:app --host 127.0.0.1 --port 8010
```

Open API docs:

```text
http://127.0.0.1:8010/docs
```

Health check:

```bash
curl http://127.0.0.1:8010/health
```

## Run Frontend

From a separate frontend terminal:

```bash
cd frontend
rm -rf .next
npm run dev -- -H 127.0.0.1 --port 3000
```

Open:

```text
http://127.0.0.1:3000
```

Note: avoid running `npm run build` while `npm run dev` is running. Next.js can rewrite `.next` into a production-build shape and cause dev CSS 404s. If the frontend looks broken, stop the dev server, delete `.next`, and restart.

## Sample Prompts

AI Document Processing:

```text
Build an Azure document processing pipeline where users upload PDFs, extract fields, store results, and view dashboard analytics.
```

ETL:

```text
Create a batch ETL pipeline that extracts source data daily, stores raw files, transforms data, writes curated outputs, and supports analytics reporting.
```

RAG:

```text
Design an Azure RAG pipeline that ingests documents, chunks content, creates embeddings, indexes vectors, exposes an API, and supports a chat UI.
```

More examples are in [docs/sample_prompts.md](docs/sample_prompts.md).

## Demo Flow

1. Start backend and frontend.
2. Load the AI Document Processing template.
3. Click nodes and edges to show metadata and workflow highlighting.
4. Switch to Generate with AI and submit a sample prompt.
5. Show validation score and warnings.
6. Open Reasoning and Optimization tabs.
7. Approve a catalog-safe suggestion.
8. Re-validate the edited graph.
9. Export Mermaid, draw.io XML, or HTML walkthrough.
10. Generate Markdown documentation.
11. Start Walkthrough and present step-by-step data flow.

Full script: [docs/demo_script.md](docs/demo_script.md).

## Known Limitations

- No authentication or multi-user collaboration yet.
- Persistence is local JSON storage, not a production database.
- AI provider integration is intentionally minimal and guarded by deterministic fallbacks.
- Optimization suggestions do not auto-apply changes.
- draw.io export uses a simple layout and styling.
- React Flow layout is readable but not a full auto-layout engine.
- Service catalog is Azure-focused and intentionally incomplete.

## Future Roadmap

- Add user/project workspaces and authentication.
- Replace local JSON persistence with SQLite or Postgres.
- Add authenticated cloud deployment.
- Add richer auto-layout and layout persistence.
- Add catalog-driven drag-and-drop service placement.
- Add cost estimation and SKU guidance.
- Add policy/compliance validation.
- Add deeper AI planning with stricter structured outputs.
- Add collaborative review comments and architecture versioning.
- Add deployment artifact generation as a future, separate workflow.

## Safety Model

The system is designed around controlled AI:

- Graphs use typed schemas.
- Services come from catalog-approved entries.
- Suggestions require user approval.
- Validation runs after edits.
- Exports and documentation use the current graph instead of invented data.
