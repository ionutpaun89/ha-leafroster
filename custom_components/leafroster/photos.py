"""Private photo gallery accessed exclusively through HA's authenticated socket."""

import asyncio
import base64
import hashlib
from datetime import date
from io import BytesIO
from pathlib import Path
import sqlite3
from tempfile import NamedTemporaryFile
from typing import Any
from uuid import UUID, uuid4

from PIL import Image, ImageOps
import probatio as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .repository import Repository

# Leave space for base64 expansion and the HA WebSocket envelope.
MAX_BYTES = 5 * 1024 * 1024 // 2
MAX_IMAGES = 100
_ID = vol.All(str, vol.Length(min=36, max=36))
_SCHEMA = """
CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY NOT NULL,
    plant_id TEXT NOT NULL REFERENCES plants(id),
    date TEXT NOT NULL,
    caption TEXT NOT NULL,
    cover INTEGER NOT NULL,
    size_bytes INTEGER NOT NULL,
    checksum TEXT NOT NULL,
    created_at TEXT NOT NULL
)
"""


def _encode(image: Image.Image, side: int) -> bytes:
    image.thumbnail((side, side), Image.Resampling.LANCZOS)
    output = BytesIO()
    image.save(output, "JPEG", quality=91)
    return output.getvalue()


def _decode(data: str) -> tuple[bytes, bytes]:
    """Normalize orientation, discard metadata and generate a smaller preview."""
    if len(data) > 4 * ((MAX_BYTES + 2) // 3):
        raise ValueError
    raw = base64.b64decode(data, validate=True)
    if len(raw) > MAX_BYTES:
        raise ValueError
    try:
        with Image.open(BytesIO(raw), formats=("JPEG", "PNG", "WEBP")) as source:
            if (
                max(source.size) > 8192
                or source.width * source.height > 16_000_000
                or getattr(source, "is_animated", False)
            ):
                raise ValueError
            image = ImageOps.exif_transpose(source).convert("RGB")
            image.info.clear()
            full = _encode(image, 3200)
            if len(full) > MAX_BYTES:
                full = _encode(image, 1600)
            return full, _encode(image, 384)
    except (OSError, SyntaxError, Image.DecompressionBombError, OverflowError) as err:
        raise ValueError from err


def _write(path: Path, data: bytes) -> None:
    with NamedTemporaryFile(dir=path.parent, delete_on_close=False) as tmp:
        tmp.write(data)
        tmp.close()
        Path(tmp.name).replace(path)


def _paths(folder: Path, photo_id: str) -> tuple[Path, Path]:
    key = str(UUID(photo_id))
    return folder / f"{key}.jpg", folder / f"{key}.thumb.jpg"


def _gallery(db: sqlite3.Connection, plant_id: str) -> list[dict[str, Any]]:
    return [
        {"id": key, "date": day, "caption": caption, "cover": bool(cover)}
        for key, day, caption, cover in db.execute(
            "SELECT id, date, caption, cover FROM photos WHERE plant_id = ? "
            "ORDER BY date DESC, rowid DESC",
            (plant_id,),
        )
    ]


def _handle(repo: Repository, folder: Path, msg: dict[str, Any]) -> dict[str, Any]:
    """Run in the executor. Never construct file names from display text."""
    plant = str(UUID(msg["plant_id"]))
    action = msg["type"].rsplit("/", 1)[1]
    repo.get_plant(plant)
    created: list[Path] = []
    removed: list[Path] = []
    if action == "upload":
        day = date.fromisoformat(msg.get("date", dt_util.now().date().isoformat()))
        if day > dt_util.now().date():
            raise ValueError
        full, thumb = _decode(msg["data"])

    try:
        with repo.transaction() as db:
            db.execute(_SCHEMA)
            gallery = _gallery(db, plant)
            if action == "upload":
                if len(gallery) >= MAX_IMAGES:
                    raise ValueError
                key = str(uuid4())
                folder.mkdir(parents=True, mode=0o700, exist_ok=True)
                for path, data in zip(_paths(folder, key), (full, thumb), strict=True):
                    _write(path, data)
                    created.append(path)
                db.execute(
                    "INSERT INTO photos "
                    "(id, plant_id, date, caption, cover, size_bytes, checksum, created_at) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        key,
                        plant,
                        day.isoformat(),
                        msg.get("caption", "").strip(),
                        not gallery,
                        len(full),
                        hashlib.sha256(full).hexdigest(),
                        dt_util.utcnow().isoformat(),
                    ),
                )
            elif action != "list":
                requested = msg.get("photo_id")
                item = next(
                    (
                        p
                        for p in gallery
                        if (p["id"] == requested if requested else p["cover"])
                    ),
                    None,
                )
                if item is None:
                    if requested is None and action == "get":
                        return {"data": None}
                    raise KeyError
                key = item["id"]
                if action == "get":
                    file = _paths(folder, key)[int(msg.get("thumbnail", False))]
                    encoded = base64.b64encode(file.read_bytes()).decode("ascii")
                    return {"data": f"data:image/jpeg;base64,{encoded}"}
                if action == "delete":
                    db.execute("DELETE FROM photos WHERE id = ?", (key,))
                    removed.extend(_paths(folder, key))
                    if item["cover"]:
                        db.execute(
                            "UPDATE photos SET cover = 1 WHERE id = "
                            "(SELECT id FROM photos WHERE plant_id = ? "
                            "ORDER BY date DESC, rowid DESC LIMIT 1)",
                            (plant,),
                        )
                elif action == "set_cover":
                    db.execute(
                        "UPDATE photos SET cover = (id = ?) WHERE plant_id = ?",
                        (key, plant),
                    )
            result = _gallery(db, plant) if action != "list" else gallery
    except Exception:
        for path in created:
            path.unlink(missing_ok=True)
        raise
    for path in removed:
        path.unlink(missing_ok=True)
    return {"photos": result}


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register authenticated handlers once and bound concurrent decode memory."""
    uploads = asyncio.Semaphore(1)
    folder = Path(hass.config.path(DOMAIN, "photos"))

    async def dispatch(hass, connection, msg):
        entry = next(
            (
                e
                for e in hass.config_entries.async_entries(DOMAIN)
                if e.state is ConfigEntryState.LOADED
            ),
            None,
        )
        if entry is None:
            connection.send_error(msg["id"], "not_loaded", "LeafRoster is unavailable")
            return
        try:
            if msg["type"].endswith("/upload"):
                async with uploads:
                    result = await hass.async_add_executor_job(
                        _handle, entry.runtime_data, folder, msg
                    )
            else:
                result = await hass.async_add_executor_job(
                    _handle, entry.runtime_data, folder, msg
                )
        except KeyError:
            connection.send_error(msg["id"], "not_found", "Plant or photo not found")
        except ValueError:
            connection.send_error(
                msg["id"], "invalid_photo", "Check format, size, date and gallery limit"
            )
        except (OSError, RuntimeError, sqlite3.Error):
            connection.send_error(
                msg["id"], "storage_error", "Photo storage unavailable"
            )
        else:
            connection.send_result(msg["id"], {"version": 1, **result})

    schemas: dict[str, dict[Any, Any]] = {
        "list": {},
        "upload": {
            vol.Required("data"): str,
            vol.Optional("date"): vol.All(str, vol.Length(min=10, max=10)),
            vol.Optional("caption"): vol.All(str, vol.Length(max=500)),
        },
        "get": {vol.Optional("photo_id"): _ID, vol.Optional("thumbnail"): bool},
        "set_cover": {vol.Required("photo_id"): _ID},
        "delete": {vol.Required("photo_id"): _ID},
    }
    for action, fields in schemas.items():
        fields[vol.Required("type")] = f"leafroster/photos/{action}"
        fields[vol.Required("plant_id")] = _ID
        handler = websocket_api.websocket_command(fields)(
            websocket_api.async_response(dispatch)
        )
        websocket_api.async_register_command(hass, handler)
