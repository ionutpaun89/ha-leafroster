"""Verify the deployed JS path as well as sidebar lifecycle."""

from homeassistant.components import frontend
from pytest_homeassistant_custom_component.common import MockConfigEntry


async def test_panel(hass, hass_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_client()
    for _ in range(2):
        assert frontend.async_panel_exists(hass, "leafroster")
        panel = hass.data[frontend.DATA_PANELS]["leafroster"]
        assert not panel.require_admin
        url = panel.config["_panel_custom"]["module_url"]
        response = await client.get(url)
        assert response.status == 200
        assert "javascript" in response.content_type
        assert "leafroster-panel" in await response.text()
        assert await hass.config_entries.async_unload(entry.entry_id)
        assert not frontend.async_panel_exists(hass, "leafroster")
        assert await hass.config_entries.async_setup(entry.entry_id)
    assert await hass.config_entries.async_unload(entry.entry_id)
