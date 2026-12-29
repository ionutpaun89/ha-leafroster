"""Private photo storage and authenticated gallery operations."""

import base64
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from PIL import Image
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.leafroster.photos import MAX_BYTES, _decode, _paths


def sample(size=(500, 300), fmt="JPEG"):
    buffer = BytesIO()
    exif = Image.Exif()
    exif[274] = 6
    exif[270] = "Remove this private comment"
    Image.new("RGB", size, (0, 170, 35)).save(buffer, fmt, exif=exif)
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def test_decode_rotates_without_metadata():
    full, thumb = _decode(sample())
    with Image.open(BytesIO(full)) as photo:
        assert photo.size == (300, 500)
        assert not photo.getexif()
        assert photo.getpixel((0, 0))[1] > 160
    with Image.open(BytesIO(thumb)) as preview:
        assert max(preview.size) == 384


def test_reject_unsafe_images(tmp_path):
    with pytest.raises(ValueError):
        _paths(tmp_path, "../test")
    for value in [
        "invalid",
        base64.b64encode(b"<svg></svg>").decode("ascii"),
        base64.b64encode(bytes(MAX_BYTES + 1)).decode("ascii"),
        sample((8193, 10), "PNG"),
        sample(fmt="GIF"),
    ]:
        with pytest.raises(ValueError):
            _decode(value)


async def test_gallery(hass, hass_ws_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client(hass)
    plant = await hass.async_add_executor_job(
        entry.runtime_data.create_plant, "27", None
    )
    other = await hass.async_add_executor_job(
        entry.runtime_data.create_plant, "28", None
    )

    async def request(action, plant_id=plant["id"], **fields):
        await client.send_json_auto_id(
            {"type": f"leafroster/photos/{action}", "plant_id": plant_id, **fields}
        )
        return await client.receive_json()

    assert (await request("get"))["result"]["data"] is None
    assert (await request("get", str(uuid4())))["error"]["code"] == "not_found"
    assert (await request("upload", data="abc"))["error"]["code"] == "invalid_photo"
    result = await request("upload", data=sample(), date="2020-06-01", caption="Nouă")
    first = result["result"]["photos"][0]
    assert first["cover"] and first["caption"] == "Nouă"
    assert not (await request("get", other["id"], photo_id=first["id"]))["success"]
    assert not (await request("delete", other["id"], photo_id=first["id"]))["success"]
    result = await request("upload", data=sample(), date="2020-06-20")
    second = result["result"]["photos"][0]
    assert not second["cover"]
    assert (await request("set_cover", photo_id=second["id"]))["success"]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert (await request("list"))["result"]["photos"][0]["cover"]
    assert (await request("get", thumbnail=True))["result"]["data"].startswith(
        "data:image/jpeg;base64,"
    )
    assert (await request("delete", photo_id=second["id"]))["result"]["photos"] == [
        first
    ]
    assert (await request("delete", photo_id=first["id"]))["result"]["photos"] == []

    folder = Path(hass.config.path("leafroster", "photos"))
    assert await hass.async_add_executor_job(lambda: not any(folder.iterdir()))
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert (await request("list"))["error"]["code"] == "not_loaded"


def test_upload_cleanup_on_failure(tmp_path, monkeypatch):
    from custom_components.leafroster import photos
    from custom_components.leafroster.repository import Repository

    repo = Repository(tmp_path / "test.db")
    repo.open()
    folder = tmp_path / "photos"

    def fail_preview(path, data):
        if path.name.endswith(".thumb.jpg"):
            raise OSError
        path.write_bytes(data)

    try:
        plant = repo.create_plant("Fern", None)
        fields = {"plant_id": plant["id"]}
        monkeypatch.setattr(photos, "_write", fail_preview)
        with pytest.raises(OSError):
            photos._handle(
                repo,
                folder,
                {"type": "leafroster/photos/upload", "data": sample(), **fields},
            )
        assert not any(folder.iterdir())
        assert photos._handle(
            repo, folder, {"type": "leafroster/photos/list", **fields}
        ) == {"photos": []}
    finally:
        repo.close()
