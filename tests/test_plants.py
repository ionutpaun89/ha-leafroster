"""Legacy schema migration and HA-backed collection management."""

from contextlib import closing
import sqlite3

from homeassistant.helpers import area_registry as ar
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.leafroster.repository import Repository


def test_v1_migration(tmp_path):
    path = tmp_path / "v1.db"
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("PRAGMA user_version=1")
        db.execute(
            "CREATE TABLE plants(id TEXT PRIMARY KEY, name TEXT, area_id TEXT, revision INTEGER)"
        )
        db.execute("INSERT INTO plants VALUES ('old','23','den',4)")
    repo = Repository(path)
    repo.open()
    try:
        plant = repo.get_plant("old")
        assert plant["revision"] == 4 and plant["area_id"] == "den"
        assert plant["created_at"] is None
        assert repo.update_plant("old", 4, {"notes": "legacy"})["revision"] == 5
    finally:
        repo.close()


@pytest.mark.parametrize(
    "invalid",
    [
        {"height_cm": -1},
        {"diameter_cm": float("inf")},
        {"height_cm": True},
        {"has_drainage": 1},
        {"planting_date": "2025-02-29"},
        {"light_override": "bright"},
        {"plant_size": {}},
        {"notes": "a" * 10001},
        {"id": "forged"},
    ],
)
def test_bad_details(tmp_path, invalid):
    repo = Repository(tmp_path / "data.db")
    repo.open()
    try:
        with pytest.raises(ValueError):
            repo.create_plant("23", None, invalid)
        assert repo.list_plants() == []
    finally:
        repo.close()


async def test_manage_collection(hass, hass_ws_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client(hass)
    area = ar.async_get(hass).async_create("Balcon")
    hass.states.async_set("sensor.temp", "unknown", {"device_class": "temperature"})

    async def api(command, **fields):
        await client.send_json_auto_id({"type": f"leafroster/{command}", **fields})
        return await client.receive_json()

    rooms = (await api("rooms/list", include_settings=True))["result"]["rooms"]
    initial = next(r for r in rooms if r["area_id"] == area.id)
    assert not initial["misting_enabled"] and initial["revision"] == 0
    editing = {"area_id": area.id, "expected_revision": 0}
    bad = await api("rooms/update", **editing, humidity_entity_id="sensor.temp")
    assert bad["error"]["code"] == "invalid_sensor"
    room = await api(
        "rooms/update",
        **editing,
        room_type="outdoor",
        misting_enabled=True,
        temperature_entity_id="sensor.temp",
    )
    assert room["result"]["room"]["revision"] == 1
    assert (await api("rooms/update", **editing, notes="stale"))["error"][
        "code"
    ] == "conflict"

    assert not (await api("plants/create", name="27", planting_date="2999-01-01"))[
        "success"
    ]
    created = await api(
        "plants/create",
        name="27",
        area_id=area.id,
        pot_material="Lut",
        soil_type="Mixt",
        height_cm=12.5,
        has_drainage=False,
        light_override=None,
    )
    plant = created["result"]["plant"]
    changes = {"plant_id": plant["id"], "expected_revision": 1}
    update = await api(
        "plants/update",
        **changes,
        area_id=None,
        pot_material=None,
        light_override="sunny",
    )
    assert update["result"]["plant"]["area_id"] is None
    assert update["result"]["plant"]["has_drainage"] is False
    assert (await api("plants/update", **changes, name="stale"))["error"][
        "code"
    ] == "conflict"
    changes["expected_revision"] = 2
    assert (await api("plants/archive", **changes))["result"]["plant"]["archived_at"]
    changes["expected_revision"] = 3
    assert (await api("plants/restore", **changes))["result"]["plant"][
        "archived_at"
    ] is None
    assert await hass.config_entries.async_reload(entry.entry_id)
    loaded = (await api("plants/get", plant_id=plant["id"]))["result"]["plant"]
    assert loaded["light_override"] == "sunny" and loaded["name"] == "27"
    settings = (await api("rooms/list", include_settings=True))["result"]
    assert "Lut" in settings["pot_materials"] and "Mixt" in settings["soil_types"]
    assert next(r for r in settings["rooms"] if r["area_id"] == area.id)[
        "misting_enabled"
    ]
    assert await hass.config_entries.async_unload(entry.entry_id)
