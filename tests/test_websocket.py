"""Exercise the API through HA's authenticated WebSocket test client."""

from homeassistant.helpers import area_registry as ar
from pytest_homeassistant_custom_component.common import MockConfigEntry


async def test_collection(hass, hass_ws_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client(hass)
    registry = ar.async_get(hass)
    area = registry.async_create("Terasă")

    async def request(command, **fields):
        await client.send_json_auto_id({"type": f"leafroster/{command}", **fields})
        return await client.receive_json()

    rooms = await request("rooms/list")
    assert {"name": area.name, "area_id": area.id} in rooms["result"]["rooms"]
    bad = await request("plants/create", name="27", area_id="missing")
    assert bad["error"]["code"] == "unknown_area"
    assert not (await request("plants/create", name="  "))["success"]
    created = await request("plants/create", name="27", area_id=area.id)
    plant = created["result"]["plant"]
    assert plant["area_id"] == area.id
    registry.async_delete(area.id)
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert (await request("plants/list"))["result"] == {"version": 1, "plants": [plant]}
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert (await request("plants/list"))["error"]["code"] == "not_loaded"
