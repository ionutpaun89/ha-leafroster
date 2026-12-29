"""Public records and validation shared by LeafRoster storage and the API."""

from __future__ import annotations

from datetime import date
from typing import Any, TypedDict

LIGHTS = ("sunny", "partly_sunny", "partly_shaded", "shaded")


class PlantDetails(TypedDict):
    common_name: str | None
    scientific_name: str | None
    cultivar: str | None
    light_override: str | None
    plant_size: str | None
    height_cm: float | None
    planting_date: str | None
    pot_material: str | None
    diameter_cm: float | None
    has_drainage: bool | None
    soil_type: str | None
    soil_moisture_entity_id: str | None
    notes: str | None


class Plant(PlantDetails):
    """A specimen with a stable identity independent of its label and HA Area."""

    id: str
    name: str
    area_id: str | None
    revision: int
    archived_at: str | None
    created_at: str | None
    updated_at: str | None


class RoomSettings(TypedDict):
    """Area-specific care configuration, independent of HA's area name."""

    room_type: str
    default_light: str
    temperature_entity_id: str | None
    humidity_entity_id: str | None
    misting_enabled: bool
    notes: str | None


ROOM_DEFAULTS = RoomSettings(
    room_type="indoor",
    default_light="partly_sunny",
    temperature_entity_id=None,
    humidity_entity_id=None,
    misting_enabled=False,
    notes=None,
)
PLANT_FIELDS = tuple(PlantDetails.__annotations__)


def validate_text(value: str, field: str) -> str:
    """Reject blank, oversized and NUL-containing labels and identifiers."""
    if not isinstance(value, str):
        raise ValueError(f"Expected text for {field}")
    value = value.strip()
    limit = 10000 if field == "notes" else 255
    if not 1 <= len(value) <= limit or "\x00" in value:
        raise ValueError(f"Invalid {field}")
    return value


def validate_field(field: str, value: Any) -> Any:
    """Normalize writable values only after checking the field allowlist."""
    if value is None and field not in (
        "name",
        "room_type",
        "default_light",
        "misting_enabled",
    ):
        return None
    if field in ("height_cm", "diameter_cm"):
        if type(value) not in (int, float) or not 0 < value <= 100000:
            raise ValueError(f"Invalid {field}")
        return value
    if field in ("has_drainage", "misting_enabled"):
        if not isinstance(value, bool):
            raise ValueError(f"Invalid {field}")
        return value
    value = validate_text(value, field)
    if field == "room_type" and value not in ("indoor", "outdoor"):
        raise ValueError("Invalid room type")
    if field in ("light_override", "default_light") and value not in LIGHTS:
        raise ValueError("Invalid light exposure")
    if field == "planting_date" and date.fromisoformat(value).isoformat() != value:
        raise ValueError("Invalid planting date")
    return value
