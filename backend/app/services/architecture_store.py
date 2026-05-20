"""Local JSON storage for saved architecture graphs.

This is intentionally simple persistence for the prototype. A database and auth
boundary can replace this service later without changing the API route shape.
"""

import json
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from app.models.architecture import SavedArchitecture, SavedArchitectureCreate


STORE_PATH = Path(__file__).resolve().parents[1] / "data" / "saved_architectures.json"


class ArchitectureStoreError(ValueError):
    """Raised when a saved architecture cannot be found or stored."""


def _read_records() -> list[SavedArchitecture]:
    if not STORE_PATH.exists():
        return []

    with STORE_PATH.open("r", encoding="utf-8") as file:
        raw_records = json.load(file)

    return [SavedArchitecture.model_validate(record) for record in raw_records]


def _write_records(records: list[SavedArchitecture]) -> None:
    STORE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with STORE_PATH.open("w", encoding="utf-8") as file:
        json.dump(
            [record.model_dump(mode="json") for record in records],
            file,
            indent=2,
        )


def save_architecture(payload: SavedArchitectureCreate) -> SavedArchitecture:
    """Save or update an architecture graph and return the persisted record."""

    records = _read_records()
    now = datetime.now(UTC)
    if payload.id:
        for index, existing in enumerate(records):
            if existing.id == payload.id:
                record = SavedArchitecture(
                    id=existing.id,
                    name=payload.name,
                    description=payload.description,
                    created_at=existing.created_at,
                    updated_at=now,
                    source_type=payload.source_type,
                    original_prompt=payload.original_prompt,
                    architecture_graph=payload.architecture_graph,
                    validation_result=payload.validation_result,
                    reasoning_report=payload.reasoning_report,
                )
                records[index] = record
                _write_records(records)
                return record
        raise ArchitectureStoreError(f"Saved architecture '{payload.id}' was not found.")

    record = SavedArchitecture(
        id=str(uuid4()),
        name=payload.name,
        description=payload.description,
        created_at=now,
        updated_at=now,
        source_type=payload.source_type,
        original_prompt=payload.original_prompt,
        architecture_graph=payload.architecture_graph,
        validation_result=payload.validation_result,
        reasoning_report=payload.reasoning_report,
    )
    records.append(record)
    _write_records(records)
    return record


def list_architectures() -> list[SavedArchitecture]:
    """Return saved architectures, newest first."""

    return sorted(_read_records(), key=lambda record: record.updated_at, reverse=True)


def get_architecture(architecture_id: str) -> SavedArchitecture:
    """Return one saved architecture by ID."""

    for record in _read_records():
        if record.id == architecture_id:
            return record
    raise ArchitectureStoreError(f"Saved architecture '{architecture_id}' was not found.")


def delete_architecture(architecture_id: str) -> None:
    """Delete one saved architecture by ID."""

    records = _read_records()
    remaining = [record for record in records if record.id != architecture_id]
    if len(remaining) == len(records):
        raise ArchitectureStoreError(f"Saved architecture '{architecture_id}' was not found.")
    _write_records(remaining)
