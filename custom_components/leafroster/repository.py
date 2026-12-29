"""Synchronous LeafRoster storage. Run all methods in a Home Assistant executor."""

from __future__ import annotations

import json
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from typing import Any, cast
from pathlib import Path
from threading import Lock
from uuid import uuid4

from .care import migrate
from .models import PLANT_FIELDS, ROOM_DEFAULTS, Plant, validate_field, validate_text

SCHEMA_VERSION = 3


class ConflictError(Exception):
    """Record has been modified since the client loaded it."""


def _check_revision(current: int, expected: int) -> None:
    if type(expected) is not int or expected != current:
        raise ConflictError


def _now() -> str:
    return datetime.now(UTC).isoformat()


class Repository:
    """Own one connection and serialize access across executor threads."""

    def __init__(self, path: str | Path) -> None:
        self._path = Path(path)
        self._lock = Lock()
        self._connection: sqlite3.Connection | None = None

    def open(self) -> None:
        """Initialize schema atomically, rejecting incompatible databases."""
        with self._lock:
            if self._connection is not None:
                return
            self._path.parent.mkdir(parents=True, exist_ok=True)
            db = sqlite3.connect(self._path, check_same_thread=False)
            try:
                with db:
                    db.execute("BEGIN IMMEDIATE")
                    version = db.execute("PRAGMA user_version").fetchone()[0]
                    if version == 0:
                        db.execute(
                            """
                            CREATE TABLE plants (
                                id TEXT PRIMARY KEY NOT NULL,
                                name TEXT NOT NULL,
                                area_id TEXT,
                                revision INTEGER NOT NULL CHECK (revision > 0)
                            )
                            """
                        )
                        version = 1
                    if version == 1:
                        # Keep original UUIDs and revisions. Legacy creation dates are unknown.
                        db.execute(
                            "ALTER TABLE plants ADD COLUMN details TEXT NOT NULL DEFAULT '{}'"
                        )
                        db.execute("ALTER TABLE plants ADD COLUMN archived_at TEXT")
                        db.execute("ALTER TABLE plants ADD COLUMN created_at TEXT")
                        db.execute("ALTER TABLE plants ADD COLUMN updated_at TEXT")
                        db.execute(
                            "CREATE TABLE rooms (area_id TEXT PRIMARY KEY, revision INTEGER NOT NULL, settings TEXT NOT NULL)"
                        )
                        db.execute(
                            "CREATE TABLE options (field TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(field, value))"
                        )
                        version = 2
                    if version == 2:
                        migrate(db)
                        db.execute("PRAGMA user_version = 3")
                    elif version != SCHEMA_VERSION:
                        raise RuntimeError(f"Unsupported LeafRoster schema {version}")
            except BaseException:
                db.close()
                raise
            self._connection = db

    def close(self) -> None:
        """Wait for pending writes and release the database on unload."""
        with self._lock:
            if self._connection is not None:
                self._connection.close()
                self._connection = None

    def _db(self) -> sqlite3.Connection:
        """Return the connection while the caller holds the lock."""
        if self._connection is None:
            raise RuntimeError("LeafRoster database is closed")
        return self._connection

    @contextmanager
    def transaction(self) -> Iterator[sqlite3.Connection]:
        """Serialize reads and writes across executor workers and atomically commit."""
        with self._lock, self._db() as db:
            db.execute("BEGIN")
            yield db

    @staticmethod
    def _record(row: tuple[Any, ...]) -> Plant:
        pid, name, area_id, revision, details, archived, created, updated = row
        return cast(
            Plant,
            {
                **dict.fromkeys(PLANT_FIELDS),
                **json.loads(details),
                "id": pid,
                "name": name,
                "area_id": area_id,
                "revision": revision,
                "archived_at": archived,
                "created_at": created,
                "updated_at": updated,
            },
        )

    @staticmethod
    def _details(db: sqlite3.Connection, values: dict[str, Any]) -> str:
        # Keep custom choices available even after the last specimen is edited.
        for field in ("pot_material", "soil_type"):
            if value := values.get(field):
                db.execute(
                    "INSERT OR IGNORE INTO options(field,value) VALUES (?,?)",
                    (field, value),
                )
        return json.dumps({key: values.get(key) for key in PLANT_FIELDS})

    def create_plant(
        self, name: str, area_id: str | None, fields: dict[str, Any] | None = None
    ) -> Plant:
        """Insert a specimen after the HA adapter checks the Area reference."""
        fields = fields or {}
        if fields.keys() - set(PLANT_FIELDS):
            raise ValueError("Unknown plant field")
        details = {key: validate_field(key, value) for key, value in fields.items()}
        plant_id = str(uuid4())
        now = _now()
        with self.transaction() as db:
            db.execute(
                "INSERT INTO plants(id,name,area_id,revision,details,created_at,updated_at) VALUES (?,?,?,1,?,?,?)",
                (
                    plant_id,
                    validate_text(name, "name"),
                    validate_field("area_id", area_id),
                    self._details(db, details),
                    now,
                    now,
                ),
            )
            return self._get(db, plant_id)

    def _get(self, db: sqlite3.Connection, plant_id: str) -> Plant:
        row = db.execute(
            "SELECT id,name,area_id,revision,details,archived_at,created_at,updated_at FROM plants WHERE id=?",
            (plant_id,),
        ).fetchone()
        if row is None:
            raise KeyError(plant_id)
        return self._record(row)

    def get_plant(self, plant_id: str) -> Plant:
        with self.transaction() as db:
            return self._get(db, plant_id)

    def list_plants(self) -> list[Plant]:
        """Read a consistent snapshot with stable ordering for duplicate names."""
        with self.transaction() as db:
            rows = db.execute(
                "SELECT id,name,area_id,revision,details,archived_at,created_at,updated_at FROM plants "
                "ORDER BY name COLLATE NOCASE, id"
            )
            return [self._record(row) for row in rows]

    def update_plant(
        self, plant_id: str, expected_revision: int, changes: dict[str, Any]
    ) -> Plant:
        if not changes or changes.keys() - {*PLANT_FIELDS, "name", "area_id"}:
            raise ValueError("Invalid fields")
        with self.transaction() as db:
            current = self._get(db, plant_id)
            _check_revision(current["revision"], expected_revision)
            values = {
                **current,
                **{k: validate_field(k, v) for k, v in changes.items()},
            }
            db.execute(
                "UPDATE plants SET name=?, area_id=?, details=?, updated_at=?, revision=revision+1 WHERE id=?",
                (
                    values["name"],
                    values["area_id"],
                    self._details(db, values),
                    _now(),
                    plant_id,
                ),
            )
            return self._get(db, plant_id)

    def set_archived(
        self, plant_id: str, expected_revision: int, archived: bool
    ) -> Plant:
        with self.transaction() as db:
            current = self._get(db, plant_id)
            _check_revision(current["revision"], expected_revision)
            if bool(current["archived_at"]) == archived:
                return current
            now = _now()
            db.execute(
                "UPDATE plants SET archived_at=?,updated_at=?,revision=revision+1 WHERE id=?",
                (now if archived else None, now, plant_id),
            )
            return self._get(db, plant_id)

    def room_data(self) -> tuple[dict[str, Any], dict[str, list[str]]]:
        with self.transaction() as db:
            rooms = {
                area_id: {**ROOM_DEFAULTS, **json.loads(settings), "revision": revision}
                for area_id, revision, settings in db.execute(
                    "SELECT area_id,revision,settings FROM rooms"
                )
            }
            options: dict[str, list[str]] = {"pot_materials": [], "soil_types": []}
            for field, value in db.execute(
                "SELECT field,value FROM options ORDER BY value COLLATE NOCASE"
            ):
                options[field + "s"].append(value)
            return rooms, options

    def update_room(
        self, area_id: str, expected_revision: int, changes: dict[str, Any]
    ) -> dict[str, Any]:
        area_id = validate_text(area_id, "area_id")
        if not changes or changes.keys() - ROOM_DEFAULTS.keys():
            raise ValueError("Invalid room fields")
        with self.transaction() as db:
            row = db.execute(
                "SELECT revision,settings FROM rooms WHERE area_id=?", (area_id,)
            ).fetchone()
            revision = row[0] if row else 0
            _check_revision(revision, expected_revision)
            settings = {
                **ROOM_DEFAULTS,
                **(json.loads(row[1]) if row else {}),
                **{k: validate_field(k, v) for k, v in changes.items()},
            }
            db.execute(
                "INSERT INTO rooms(area_id,revision,settings) VALUES(?,?,?) "
                "ON CONFLICT(area_id) DO UPDATE SET revision=excluded.revision,settings=excluded.settings",
                (area_id, revision + 1, json.dumps(settings)),
            )
            return {**settings, "revision": revision + 1, "area_id": area_id}
