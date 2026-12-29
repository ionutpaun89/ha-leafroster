"""Portable collection and photo transfer across two isolated installations."""

import base64
from datetime import date
from io import BytesIO
from uuid import uuid4

from PIL import Image
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.leafroster import care, photos, transfer
from custom_components.leafroster.repository import Repository

TODAY = date(2025, 5, 1)


@pytest.fixture
def repos(tmp_path):
    a = Repository(tmp_path / "a.db")
    b = Repository(tmp_path / "b.db")
    a.open()
    b.open()
    yield a, b
    a.close()
    b.close()


def test_restore_idempotency(repos):
    source, target = repos
    source.update_room("room", 0, {"misting_enabled": True})
    pid = source.create_plant(
        "Lămâi", "room", {"pot_material": "Lut", "height_cm": 15}
    )["id"]

    def execute(cmd):
        state = care.execute(source, {"room": "Dormitor"}, TODAY, "demo")
        return care.execute(
            source,
            {"room": "Dormitor"},
            TODAY,
            "demo",
            dict(request_id=str(uuid4()), expected_revision=state["revision"], **cmd),
        )

    profile = execute(
        dict(
            action="profile_save",
            name="Summer",
            rules={"watering": {"enabled": True, "intervals": [7] * 12}},
        )
    )["profiles"][0]
    execute(dict(action="configure", plant_id=pid, profile_id=profile["id"]))
    execute(dict(action="complete", plant_id=pid, activity="watering"))
    data = transfer.export_data(source)
    assert "actor" not in data["history"][0]

    def run(apply=False):
        return transfer.import_data(target, data, {"room"}, {}, TODAY, apply)

    assert run()["added"] == 1
    assert target.list_plants() == []
    assert run(True)["added"] == 1
    assert run(True)["skipped"] == 1
    target.close()
    target.open()
    assert transfer.export_data(target) == data
    target.update_plant(pid, 1, {"name": "Edited"})
    run(True)
    assert target.get_plant(pid)["name"] == "Edited"


def test_relink_warnings(repos):
    source, target = repos
    source.create_plant("Mint", "room", {"soil_moisture_entity_id": "sensor.test"})
    result = transfer.import_data(
        target, transfer.export_data(source), set(), {}, TODAY, True
    )
    assert len(result["warnings"]) == 2
    plant = target.list_plants()[0]
    assert plant["area_id"] is None
    assert plant["soil_moisture_entity_id"] is None


@pytest.mark.parametrize(
    "change", ["duplicate", "version", "rules", "profile", "event"]
)
def test_invalid_rollback(repos, change):
    source, target = repos
    source.create_plant("Mint", None)
    source.create_plant("Pine", None)
    data = transfer.export_data(source)
    plant = data["plants"][-1]
    if change == "duplicate":
        data["plants"].append(plant)
    elif change == "version":
        data["version"] = 2
    elif change == "rules":
        plant["overrides"] = {"watering": {"enabled": True, "intervals": [2]}}
    elif change == "profile":
        plant["profile_id"] = str(uuid4())
    else:
        data["history"] = [{"id": str(uuid4()), "plant_id": str(uuid4())}]
    with pytest.raises(ValueError):
        transfer.import_data(target, data, set(), {}, TODAY, True)
    assert target.list_plants() == []


def test_photo_retry_and_checksum(repos, tmp_path):
    source, target = repos
    pid = source.create_plant("Fern", None)["id"]
    fp = BytesIO()
    Image.new("RGB", (24, 18), "green").save(fp, "PNG")
    photos._handle(
        source,
        tmp_path / "src",
        {
            "type": "leafroster/photos/upload",
            "plant_id": pid,
            "data": base64.b64encode(fp.getvalue()).decode(),
            "date": "2024-01-03",
            "caption": "First leaf",
        },
    )
    manifest = transfer.export_data(source)
    key = manifest["photos"][0]["id"]
    raw = transfer.export_photo(source, tmp_path / "src", key)["data"]
    transfer.import_data(target, manifest, set(), {}, TODAY, True)
    with pytest.raises(ValueError):
        transfer.import_photo(target, tmp_path / "dst", key, "AAAA")
    assert transfer.export_data(target)["photos"] == []
    transfer.import_data(target, manifest, set(), {}, TODAY, True)
    assert transfer.import_photo(target, tmp_path / "dst", key, raw)["added"] == 1
    assert transfer.import_photo(target, tmp_path / "dst", key, raw)["added"] == 0
    restored = transfer.export_data(target)["photos"]
    assert (
        len(restored) == 1
        and restored[0]["cover"]
        and restored[0]["caption"] == "First leaf"
    )
    with pytest.raises(ValueError):
        transfer.import_photo(target, tmp_path / "dst", "../invalid", raw)


async def test_ws_transfer(hass, hass_ws_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client(hass)

    async def call(command, **fields):
        await client.send_json_auto_id({"type": "leafroster/" + command, **fields})
        return await client.receive_json()

    try:
        data = (await call("export"))["result"]["data"]
        data["plants"] = [{"id": str(uuid4()), "name": "Mango"}]
        assert (await call("import/preview", data=data))["result"]["added"] == 1
        assert (await call("export"))["result"]["data"]["plants"] == []
        assert (await call("import/apply", data=data))["result"]["added"] == 1
        assert (await call("export"))["result"]["data"]["plants"][0]["name"] == "Mango"
        data["version"] = 2
        assert not (await call("import/apply", data=data))["success"]
    finally:
        await hass.config_entries.async_unload(entry.entry_id)
