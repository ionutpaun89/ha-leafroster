"""Authenticated commands for the shared LeafRoster collection."""

import logging
import sqlite3
from datetime import date

import probatio as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers.typing import VolDictType
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from . import reminders
from .models import PLANT_FIELDS, ROOM_DEFAULTS
from .repository import ConflictError, Repository

_LOGGER = logging.getLogger(__name__)
_ID = vol.All(str, vol.Length(min=1, max=255))
_EDIT: VolDictType = {
    vol.Required("plant_id"): _ID,
    vol.Required("expected_revision"): int,
}
_PLANT: VolDictType = {vol.Optional(key): object for key in (*PLANT_FIELDS, "area_id")}
_SENSORS = {
    "temperature_entity_id": ("temperature",),
    "humidity_entity_id": ("humidity",),
    "soil_moisture_entity_id": ("moisture", "humidity"),
}


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register once per HA lifetime, independent of entry reloads."""
    websocket_api.async_register_command(hass, reminders.command)
    websocket_api.async_register_command(hass, _care_list)
    websocket_api.async_register_command(hass, _care_apply)
    websocket_api.async_register_command(hass, _calendar)
    schemas: dict[str, VolDictType] = {
        "rooms/list": {vol.Optional("include_settings"): bool},
        "rooms/update": {
            vol.Required("area_id"): _ID,
            vol.Required("expected_revision"): int,
            **{vol.Optional(key): object for key in ROOM_DEFAULTS},
        },
        "plants/list": {},
        "plants/get": {vol.Required("plant_id"): _ID},
        "plants/create": {vol.Required("name"): _ID, **_PLANT},
        "plants/update": {vol.Optional("name"): _ID, **_EDIT, **_PLANT},
        "plants/archive": _EDIT,
        "plants/restore": _EDIT,
    }
    for action, fields in schemas.items():
        handler = websocket_api.websocket_command(
            {vol.Required("type"): f"leafroster/{action}", **fields}
        )(websocket_api.async_response(_run))
        websocket_api.async_register_command(hass, handler)


def _repository(hass: HomeAssistant) -> Repository | None:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry.runtime_data
    return None


async def _run(hass, connection, msg):
    repo = _repository(hass)
    if repo is None:
        connection.send_error(msg["id"], "not_loaded", "LeafRoster is unavailable")
        return
    area_id = msg.get("area_id")
    registry = ar.async_get(hass)
    area = registry.async_get_area(area_id) if isinstance(area_id, str) else None
    if area_id is not None and area is None:
        connection.send_error(msg["id"], "unknown_area", "Choose an existing HA Area")
        return
    for field, classes in _SENSORS.items():
        entity_id = msg.get(field)
        if entity_id is None:
            continue
        state = (
            hass.states.get(entity_id)
            if isinstance(entity_id, str) and entity_id.startswith("sensor.")
            else None
        )
        if not state or state.attributes.get("device_class") not in classes:
            connection.send_error(
                msg["id"], "invalid_sensor", f"Select a valid {field}"
            )
            return

    try:
        if msg.get("planting_date") is not None:
            planted = msg["planting_date"]
            if (
                not isinstance(planted, str)
                or date.fromisoformat(planted) > dt_util.now().date()
            ):
                raise ValueError("Invalid planting date")
        fields = {
            k: v
            for k, v in msg.items()
            if k not in ("type", "id", "plant_id", "expected_revision")
        }
        job = hass.async_add_executor_job
        command = msg["type"]
        if command == "leafroster/rooms/list":
            detailed = msg.get("include_settings", False)
            saved, options = await job(repo.room_data) if detailed else ({}, {})
            rooms = []
            for item in registry.async_list_areas():
                record = {"name": item.name, "area_id": item.id}
                if detailed:
                    record.update(saved.get(item.id, {**ROOM_DEFAULTS, "revision": 0}))
                rooms.append(record)
            result = {"rooms": rooms, **options}
        elif command == "leafroster/rooms/update":
            assert area is not None
            settings = await job(
                repo.update_room,
                fields.pop("area_id"),
                msg["expected_revision"],
                fields,
            )
            result = {"room": {**settings, "name": area.name}}
        elif command == "leafroster/plants/list":
            result = {"plants": await job(repo.list_plants)}
        elif command == "leafroster/plants/get":
            result = {"plant": await job(repo.get_plant, msg["plant_id"])}
        elif command == "leafroster/plants/create":
            result = {
                "plant": await job(
                    repo.create_plant,
                    fields.pop("name"),
                    fields.pop("area_id", None),
                    fields,
                )
            }
        elif command == "leafroster/plants/update":
            result = {
                "plant": await job(
                    repo.update_plant, msg["plant_id"], msg["expected_revision"], fields
                )
            }
        elif command in ("leafroster/plants/archive", "leafroster/plants/restore"):
            result = {
                "plant": await job(
                    repo.set_archived,
                    msg["plant_id"],
                    msg["expected_revision"],
                    command == "leafroster/plants/archive",
                )
            }
        else:
            raise ValueError("Unsupported command")
    except ConflictError:
        connection.send_error(msg["id"], "conflict", "Refresh before saving changes")
        return
    except KeyError:
        connection.send_error(msg["id"], "not_found", "Plant not found")
        return
    except ValueError:
        connection.send_error(msg["id"], "invalid_data", "Invalid LeafRoster details")
        return
    except (sqlite3.Error, RuntimeError, OSError):
        _LOGGER.exception("LeafRoster database operation failed")
        connection.send_error(msg["id"], "storage_error", "Collection unavailable")
        return
    if not command.endswith(("/list", "/get")):
        await _refresh(hass)
    connection.send_result(msg["id"], {"version": 1, **result})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "leafroster/care/list",
        vol.Optional("history_area_id"): _ID,
        vol.Optional("history_plant_id"): _ID,
        vol.Optional("history_activity"): _ID,
        vol.Optional("history_date"): _ID,
        vol.Optional("offset"): vol.All(int, vol.Range(min=0, max=10000000)),
    }
)
@websocket_api.async_response
async def _care_list(hass, connection, msg):
    await _care(hass, connection, msg, None)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "leafroster/care/apply",
        vol.Required("request_id"): str,
        vol.Optional("preview"): bool,
        vol.Required("expected_revision"): int,
        vol.Required("action"): vol.In(
            [
                "profile_save",
                "profile_delete",
                "configure",
                "move",
                "archive",
                "complete",
                "skip",
                "postpone",
            ]
        ),
        vol.Optional("plant_ids"): vol.All([_ID], vol.Length(min=1, max=250)),
        vol.Optional("area_id"): _ID,
        vol.Optional("items"): vol.All(
            [{vol.Required("plant_id"): _ID, vol.Required("activity"): _ID}],
            vol.Length(min=1, max=250),
        ),
        vol.Optional("plant_id"): _ID,
        vol.Optional("activity"): _ID,
        vol.Optional("profile_id"): vol.Any(str, None),
        vol.Optional("name"): _ID,
        vol.Optional("rules"): dict,
        vol.Optional("rule"): vol.Any(dict, None),
        vol.Optional("first_due_date"): vol.Any(str, None),
        vol.Optional("effective_date"): str,
        vol.Optional("days"): int,
    }
)
@websocket_api.async_response
async def _care_apply(hass, connection, msg):
    await _care(
        hass, connection, msg, {k: v for k, v in msg.items() if k not in ("id", "type")}
    )


async def _care(hass, connection, msg, cmd):
    from .care import execute

    repo = _repository(hass)
    if repo is None:
        connection.send_error(msg["id"], "not_loaded", "LeafRoster is unavailable")
        return
    areas = {a.id: a.name for a in ar.async_get(hass).async_list_areas()}
    try:
        result = await hass.async_add_executor_job(
            execute,
            repo,
            areas,
            dt_util.now().date(),
            connection.user.id,
            cmd,
            msg.get("offset", 0),
            msg,
        )
    except ConflictError:
        connection.send_error(
            msg["id"], "conflict", "Collection changed. Refresh and retry."
        )
    except (ValueError, TypeError, KeyError, OverflowError):
        connection.send_error(
            msg["id"],
            "invalid_care",
            "Check activity, dates, intervals and profile assignments.",
        )
    except (sqlite3.Error, RuntimeError):
        connection.send_error(msg["id"], "storage_error", "Care storage unavailable")
    else:
        if cmd and not cmd.get("preview"):
            await _refresh(hass)
        connection.send_result(msg["id"], result)


async def _refresh(hass):
    from .runtime import async_refresh

    try:
        await async_refresh(hass)
    except Exception:
        _LOGGER.exception("State committed but entity refresh failed")


@websocket_api.websocket_command(
    {
        vol.Required("type"): "leafroster/calendar/list",
        vol.Required("month"): vol.All(str, vol.Length(min=7, max=7)),
    }
)
@websocket_api.async_response
async def _calendar(hass, connection, msg):
    from .care import calendar

    repo = _repository(hass)
    if not repo:
        connection.send_error(msg["id"], "not_loaded", "LeafRoster unavailable")
        return
    areas = {a.id: a.name for a in ar.async_get(hass).async_list_areas()}
    try:
        result = await hass.async_add_executor_job(
            calendar, repo, areas, dt_util.now().date(), msg["month"]
        )
    except (ValueError, OverflowError):
        connection.send_error(
            msg["id"], "invalid_month", "Choose a month within three years"
        )
    else:
        connection.send_result(msg["id"], result)
