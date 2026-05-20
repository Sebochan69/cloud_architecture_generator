"""FastAPI application entry point for architecture graph foundations."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.architectures import router as architectures_router
from app.api.routes.catalog import router as catalog_router
from app.api.routes.templates import router as templates_router
from app.core.config import settings

app = FastAPI(
    title=settings.app_name,
    version=settings.api_version,
    description=(
        "Deterministic backend for loading, validating, and returning "
        "architecture graph JSON. AI, diagram generation, and exports are "
        "reserved for later phases."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    """Simple health endpoint for local and deployment checks."""

    return {"status": "ok", "service": settings.app_name, "version": settings.api_version}


app.include_router(templates_router)
app.include_router(catalog_router)
app.include_router(architectures_router)
