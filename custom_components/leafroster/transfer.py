"""Portable LeafRoster snapshots; no direct access to private file paths from clients."""

import asyncio
import base64
import hashlib
import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import UUID

import probatio as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.util import dt as dt_util

from . import care, photos
from .models import PLANT_FIELDS, ROOM_DEFAULTS, validate_field, validate_text
from .scheduler import ACTIVITIES, parse, validate_rule
from .websocket import _repository

_MAX_JSON = 3_000_000
_PENDING = """CREATE TABLE IF NOT EXISTS pending_photos(
    id TEXT PRIMARY KEY, plant_id TEXT NOT NULL, metadata TEXT NOT NULL)"""


def _require(condition):
    if not condition:
        raise ValueError("Invalid snapshot")


def _uuid(value):
    _require(isinstance(value, str) and str(UUID(value)) == value)
    return value


def _validate_size(data):
    _require(
        len(json.dumps(data, ensure_ascii=False, allow_nan=False).encode()) <= _MAX_JSON
    )


def export_data(repo):
    """Read the whole logical collection in a single transaction."""
    with repo.transaction() as db:
        profiles, rooms, records = care._read(db)
        plants = [
            {**repo._record(row), **records[row[0]]}
            for row in db.execute(
                "SELECT id,name,area_id,revision,details,archived_at,created_at,updated_at FROM plants ORDER BY id"
            )
        ]
        metadata = []
        if db.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='photos'"
        ).fetchone():
            metadata = [
                dict(id=i, plant_id=p, date=d, caption=c, cover=bool(b), checksum=h)
                for i, p, d, c, b, h in db.execute(
                    "SELECT id,plant_id,date,caption,cover,checksum FROM photos ORDER BY rowid"
                )
            ]
        history = [
            json.loads(row[0])
            for row in db.execute("SELECT event FROM journal ORDER BY seq")
        ]
        for event in history:
            event.pop("actor", None)
            event.pop("request_id", None)
        data = dict(
            version=1,
            plants=plants,
            profiles=list(profiles.values()),
            rooms=rooms,
            history=history,
            photos=metadata,
            options=[
                list(row)
                for row in db.execute(
                    "SELECT field,value FROM options ORDER BY field,value"
                )
            ],
        )
        _validate_size(data)
        return data


def _rules(rules):
    _require(isinstance(rules, dict))
    for activity, rule in rules.items():
        validate_rule(activity, rule)
    return json.dumps(rules)


def _records(items):
    _require(isinstance(items, list))
    seen = set()
    for item in items:
        _require(isinstance(item, dict))
        key = _uuid(item["id"])
        _require(key not in seen)
        seen.add(key)
        yield key, item


def _state(states, today):
    _require(isinstance(states, dict))
    for action, state in states.items():
        _require(action in ACTIVITIES and isinstance(state, dict))
        for key, value in state.items():
            _require(
                key
                in {
                    "last_completed_date",
                    "first_due_date",
                    "next_date_override",
                    "preserved_date",
                    "snooze_until",
                    "last_skip_effective_date",
                }
            )
            if value is not None:
                day = parse(value)
                if key.startswith("last_"):
                    _require(day <= today)
    return json.dumps(states)


def _timestamp(value):
    if value is not None:
        _require(datetime.fromisoformat(value).tzinfo is not None)
    return value


def _relink(values, sensors, warnings):
    allowed = {
        "temperature_entity_id": {"temperature"},
        "humidity_entity_id": {"humidity"},
        "soil_moisture_entity_id": {"moisture", "humidity"},
    }
    for key, classes in allowed.items():
        if values.get(key) and sensors.get(values[key]) not in classes:
            warnings.add(f"Relink sensor: {values[key]}")
            values[key] = None


def profile_pack(repo, data, areas, today, replace, keep, confirmation=None):
    """Preview or atomically apply a plan for existing plants only."""
    from .scheduler import evaluate

    _validate_size(data)
    _require(
        data["kind"] == "leafroster.profiles"
        and type(data["version"]) is int
        and data["version"] == 1
    )
    _require(set(data) == {"kind", "version", "profiles", "assignments"})
    _require(type(replace) is bool and type(keep) is bool)
    _require(0 < len(data["profiles"]) <= 250 and 0 < len(data["assignments"]) <= 250)
    incoming = {}
    for key, profile in _records(data["profiles"]):
        rules = profile["rules"]
        _rules(rules)
        _require(rules and "next_date" not in rules.get("repotting", {}))
        incoming[key] = dict(
            id=key, name=validate_text(profile["name"], "name"), rules=rules
        )
    with repo.transaction() as db:
        profiles, rooms, plants = care._read(db)
        additions = []
        for key, profile in incoming.items():
            if key in profiles:
                if profile != profiles[key]:
                    raise ValueError("profile_conflict")
            else:
                additions.append(profile)
        changes = []
        writes = []
        for pid, assignment in _records(data["assignments"]):
            key = assignment["profile_id"]
            _require(key in incoming)
            if pid not in plants or plants[pid]["archived_at"]:
                raise ValueError("unknown_plant")
            plant = plants[pid]
            old = profiles.get(plant["profile_id"], {})
            new = incoming[key]
            overrides = plant["overrides"].copy()
            states = plant["states"]
            rows = []
            for a in ACTIVITIES:
                before = overrides.get(a, old.get("rules", {}).get(a))
                removed = replace and a in new["rules"] and a in overrides
                if removed:
                    overrides.pop(a)
                after = overrides.get(a, new["rules"].get(a))
                if not removed and before == after:
                    continue
                state = states.get(a, {}).copy()
                prior = evaluate(before, state, today)["due_date"]
                for field in ("preserved_date", "next_date_override", "snooze_until"):
                    state.pop(field, None)
                if (
                    prior
                    and after
                    and after["enabled"]
                    and any(after.get("intervals", [1]))
                ):
                    if keep:
                        state["preserved_date"] = prior
                    elif not any(
                        state.get(k)
                        for k in (
                            "last_completed_date",
                            "last_skip_effective_date",
                            "first_due_date",
                        )
                    ):
                        # Without history a recurrence needs its first appointment.
                        state["first_due_date"] = prior
                states[a] = state
                next_due = evaluate(after, state, today)["due_date"]
                area = plant["area_id"]
                blocked = a == "misting" and (
                    area not in areas or not rooms.get(area, {}).get("misting_enabled")
                )
                rows.append(
                    dict(
                        activity=a,
                        before=before,
                        after=after,
                        prior=prior,
                        next=next_due,
                        blocked=blocked,
                        removed=removed,
                    )
                )
            changes.append(
                dict(
                    id=pid,
                    name=plant["name"],
                    previous=old.get("name"),
                    profile=new["name"],
                    rows=rows,
                    retained=sorted(overrides),
                )
            )
            if rows or plant["profile_id"] != key:
                writes.append((pid, key, json.dumps(overrides), json.dumps(states)))
        revision = db.execute("SELECT value FROM care_revision").fetchone()[0]
        fingerprint = hashlib.sha256(
            json.dumps(
                [data, replace, keep, revision, today.isoformat(), changes],
                sort_keys=True,
            ).encode()
        ).hexdigest()
        if confirmation is not None:
            if confirmation != fingerprint:
                raise ValueError("stale_preview")
            for p in additions:
                db.execute(
                    "INSERT INTO profiles VALUES(?,?,?)",
                    (p["id"], p["name"], json.dumps(p["rules"])),
                )
            db.executemany("INSERT OR REPLACE INTO care VALUES(?,?,?,?)", writes)
            if additions or writes:
                db.execute("UPDATE care_revision SET value=value+1")
        return dict(
            token=fingerprint,
            added=len(additions),
            updated=len(writes),
            changes=changes,
        )


def import_data(repo, data, areas, sensors, today, apply=False):
    """Insert new specimens only. Preview exercises the same writes in a savepoint."""
    _validate_size(data)
    _require(type(data["version"]) is int and data["version"] == 1)
    warnings: set[str] = set()
    incoming: set[str] = set()
    added: set[str] = set()
    profiles: set[str] = set()
    with repo.transaction() as db:
        db.execute("SAVEPOINT transfer")
        db.execute(_PENDING)
        db.execute(photos._SCHEMA)
        for key, profile in _records(data["profiles"]):
            rules = _rules(profile["rules"])
            _require("next_date" not in profile["rules"].get("repotting", {}))
            name = validate_text(profile["name"], "name")
            profiles.add(key)
            prior = db.execute(
                "SELECT name,rules FROM profiles WHERE id=?", (key,)
            ).fetchone()
            if prior:
                if prior[0] != name or json.loads(prior[1]) != profile["rules"]:
                    warnings.add(f"Existing profile retained: {prior[0]}")
                continue
            db.execute("INSERT INTO profiles VALUES(?,?,?)", (key, name, rules))
            db.execute("UPDATE care_revision SET value=value+1")
        _require(isinstance(data["rooms"], dict))
        for area, settings in data["rooms"].items():
            _require(
                isinstance(settings, dict) and settings.keys() <= ROOM_DEFAULTS.keys()
            )
            room = {k: validate_field(k, v) for k, v in settings.items()}
            _relink(room, sensors, warnings)
            if area not in areas:
                warnings.add(f"Unknown Area: {area}")
                continue
            db.execute(
                "INSERT OR IGNORE INTO rooms VALUES(?,1,?)", (area, json.dumps(room))
            )
        for key, label in data.get("options", []):
            _require(key in ("pot_material", "soil_type"))
            db.execute(
                "INSERT OR IGNORE INTO options VALUES(?,?)",
                (key, validate_text(label, key)),
            )
        for key, plant in _records(data["plants"]):
            incoming.add(key)
            profile = plant.get("profile_id")
            _require(profile is None or profile in profiles)
            overrides = _rules(plant.get("overrides", {}))
            states = _state(plant.get("states", {}), today)
            fields = {k: validate_field(k, plant.get(k)) for k in PLANT_FIELDS}
            if fields["planting_date"]:
                _require(parse(fields["planting_date"]) <= today)
            _relink(fields, sensors, warnings)
            name = validate_text(plant["name"], "name")
            area = validate_field("area_id", plant.get("area_id"))
            if area and area not in areas:
                warnings.add(f"{name}: relink Area {area}")
                area = None
            stamps = [
                _timestamp(plant.get(k))
                for k in ("archived_at", "created_at", "updated_at")
            ]
            if db.execute("SELECT 1 FROM plants WHERE id=?", (key,)).fetchone():
                continue
            db.execute(
                "INSERT INTO plants(id,name,area_id,revision,details,archived_at,created_at,updated_at) VALUES(?,?,?,1,?,?,?,?)",
                (key, name, area, repo._details(db, fields), *stamps),
            )
            db.execute(
                "INSERT INTO care VALUES(?,?,?,?)", (key, profile, overrides, states)
            )
            added.add(key)
        known_events = {
            x[0] for x in db.execute("SELECT json_extract(event,'$.id') FROM journal")
        }
        for key, event in _records(data["history"]):
            pid = event["plant_id"]
            _require(
                pid in incoming
                and event["activity"] in ACTIVITIES
                and event["action"] in ("complete", "skip", "postpone")
            )
            _require(parse(event["effective_date"]) <= today)
            _require(_timestamp(event["recorded_at"]))
            validate_text(event["name"], "name")
            for k in ("due_date", "postponed_to"):
                if event.get(k) is not None:
                    parse(event[k])
            for k in ("room", "area_id"):
                validate_field(k, event.get(k))
            if pid in added:
                _require(key not in known_events)
                db.execute(
                    "INSERT INTO journal(plant_id,event) VALUES(?,?)",
                    (pid, json.dumps({**event, "actor": None, "request_id": None})),
                )
        covers: set[str] = set()
        counts: dict[str, int] = {}
        for key, photo in _records(data["photos"]):
            pid = photo["plant_id"]
            _require(pid in incoming and parse(photo["date"]) <= today)
            _require(isinstance(photo["caption"], str) and len(photo["caption"]) <= 500)
            _require(
                type(photo["cover"]) is bool
                and len(bytes.fromhex(photo["checksum"])) == 32
            )
            counts[pid] = counts.get(pid, 0) + 1
            _require(counts[pid] <= photos.MAX_IMAGES)
            if photo["cover"]:
                _require(pid not in covers)
                covers.add(pid)
            existing = db.execute(
                "SELECT plant_id FROM photos WHERE id=?", (key,)
            ).fetchone()
            pending = db.execute(
                "SELECT plant_id,metadata FROM pending_photos WHERE id=?", (key,)
            ).fetchone()
            if existing:
                _require(existing[0] == pid)
            elif pending:
                _require(
                    pending[0] == pid
                    and json.loads(pending[1])["checksum"] == photo["checksum"]
                )
            else:
                if pid not in added:
                    warnings.add(
                        "Missing photos will be added to matching plants. Existing covers will be retained."
                    )
                    if db.execute(
                        "SELECT 1 FROM photos WHERE plant_id=?", (pid,)
                    ).fetchone():
                        photo = {**photo, "cover": False}

                db.execute(
                    "INSERT INTO pending_photos VALUES(?,?,?)",
                    (key, pid, json.dumps(photo)),
                )
        _require(covers == set(counts))
        if not apply:
            db.execute("ROLLBACK TO transfer")
        db.execute("RELEASE transfer")
    return dict(
        added=len(added), skipped=len(incoming) - len(added), warnings=sorted(warnings)
    )


def export_photo(repo, folder, key):
    with repo.transaction() as db:
        _require(
            db.execute("SELECT 1 FROM photos WHERE id=?", (_uuid(key),)).fetchone()
        )
        return {
            "data": base64.b64encode(
                photos._paths(folder, key)[0].read_bytes()
            ).decode()
        }


def import_photo(repo, folder, key, data):
    """Allow retries for pending files. Restrict paths to validated photo IDs."""
    created = []
    try:
        with repo.transaction() as db:
            db.execute(_PENDING)
            db.execute(photos._SCHEMA)
            row = db.execute(
                "SELECT plant_id,metadata FROM pending_photos WHERE id=?", (_uuid(key),)
            ).fetchone()
            if not row:
                _require(
                    db.execute("SELECT 1 FROM photos WHERE id=?", (key,)).fetchone()
                )
                return {"added": 0}
            pid, metadata = row
            photo = json.loads(metadata)
            gallery = photos._gallery(db, pid)
            _require(len(gallery) < photos.MAX_IMAGES)
            _require(
                hashlib.sha256(base64.b64decode(data, validate=True)).hexdigest()
                == photo["checksum"]
            )
            full, thumb = photos._decode(data)
            folder.mkdir(parents=True, mode=0o700, exist_ok=True)
            for path, raw in zip(
                photos._paths(folder, key), (full, thumb), strict=True
            ):
                photos._write(path, raw)
                created.append(path)
            if photo["cover"]:
                db.execute("UPDATE photos SET cover=0 WHERE plant_id=?", (pid,))
            db.execute(
                "INSERT INTO photos(id,plant_id,date,caption,cover,size_bytes,checksum,created_at) VALUES(?,?,?,?,?,?,?,?)",
                (
                    key,
                    pid,
                    photo["date"],
                    photo["caption"],
                    photo["cover"] or not gallery,
                    len(full),
                    hashlib.sha256(full).hexdigest(),
                    datetime.now(UTC).isoformat(),
                ),
            )
            db.execute("DELETE FROM pending_photos WHERE id=?", (key,))
    except Exception:
        for path in created:
            path.unlink(missing_ok=True)
        raise
    return {"added": 1}


@callback
def async_register(hass: HomeAssistant) -> None:
    gate = asyncio.Semaphore(1)
    folder = Path(hass.config.path("leafroster", "photos"))

    async def dispatch(hass, connection, msg):
        repo = _repository(hass)
        if not repo:
            connection.send_error(msg["id"], "not_loaded", "LeafRoster unavailable")
            return
        command = msg["type"].split("/", 1)[1]
        job = hass.async_add_executor_job
        try:
            async with gate:
                if command == "export":
                    result = {"data": await job(export_data, repo)}
                elif command == "profiles/import":
                    result = await job(
                        profile_pack,
                        repo,
                        msg["data"],
                        {a.id for a in ar.async_get(hass).async_list_areas()},
                        dt_util.now().date(),
                        msg["replace"],
                        msg["keep"],
                        msg.get("confirmation"),
                    )
                    if "confirmation" in msg:
                        from .runtime import async_refresh

                        await async_refresh(hass)
                elif command == "export/photo":
                    result = await job(export_photo, repo, folder, msg["photo_id"])
                elif command == "import/photo":
                    result = await job(
                        import_photo, repo, folder, msg["photo_id"], msg["data"]
                    )
                else:
                    areas = {a.id for a in ar.async_get(hass).async_list_areas()}
                    sensors = {
                        s.entity_id: s.attributes.get("device_class")
                        for s in hass.states.async_all("sensor")
                    }
                    apply = command == "import/apply"
                    result = await job(
                        import_data,
                        repo,
                        msg["data"],
                        areas,
                        sensors,
                        dt_util.now().date(),
                        apply,
                    )
                    if apply:
                        from .runtime import async_refresh

                        await async_refresh(hass)
        except ValueError as err:
            code = str(err)
            if code not in {"profile_conflict", "stale_preview", "unknown_plant"}:
                code = "invalid_transfer"
            connection.send_error(msg["id"], code, "Check the file and preview again.")
        except (
            TypeError,
            KeyError,
            AttributeError,
            OverflowError,
            RecursionError,
            sqlite3.IntegrityError,
        ):
            connection.send_error(
                msg["id"],
                "invalid_transfer",
                "Check file version, IDs, dates, rules, size or photo checksum.",
            )
        except (sqlite3.Error, RuntimeError, OSError):
            connection.send_error(msg["id"], "storage_error", "Transfer unavailable")
        else:
            connection.send_result(msg["id"], result)

    for command, fields in (
        ("export", {}),
        (
            "profiles/import",
            {
                vol.Required("data"): dict,
                vol.Required("replace"): bool,
                vol.Required("keep"): bool,
                vol.Optional("confirmation"): str,
            },
        ),
        ("import/preview", {vol.Required("data"): dict}),
        ("import/apply", {vol.Required("data"): dict}),
        ("export/photo", {vol.Required("photo_id"): str}),
        ("import/photo", {vol.Required("photo_id"): str, vol.Required("data"): str}),
    ):
        schema: dict[Any, Any] = {
            vol.Required("type"): "leafroster/" + command,
            **fields,
        }
        websocket_api.async_register_command(
            hass,
            websocket_api.websocket_command(schema)(
                websocket_api.async_response(dispatch)
            ),
        )
