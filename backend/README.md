# Architecture Planning Backend

Deterministic FastAPI foundation for an AI-assisted cloud architecture planning
platform.

This phase intentionally does not implement AI, OpenAI, LangGraph, RAG, agents,
prompting, diagram generation, React Flow rendering, draw.io export, or HTML
walkthrough generation.

## What This Backend Does

- Loads predefined architecture templates from `app/templates`.
- Validates template JSON with strongly typed Pydantic models.
- Checks graph references and basic architecture risks.
- Returns frontend-ready architecture graph JSON.

## Run Locally

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Endpoints

- `GET /health`
- `GET /templates`
- `GET /templates/{template_id}`
- `POST /templates/{template_id}/validate`

Example template IDs:

- `ai_document_pipeline`
- `etl_pipeline`
- `rag_pipeline`

## Future Integration Points

Later phases can add AI-assisted graph generation before the Pydantic validation
boundary, React Flow mapping after the graph schema, and export services for
draw.io or HTML walkthrough output.
