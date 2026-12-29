"""Exercise the actual HA flow, singleton constraint, unload and reload."""

from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType

from custom_components.leafroster.const import DOMAIN


async def test_collection_lifecycle(hass):
    flow = hass.config_entries.flow
    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"

    result = await flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    entry = result["result"]
    assert entry.state is ConfigEntryState.LOADED
    repo = entry.runtime_data
    plant = await hass.async_add_executor_job(repo.create_plant, "Fern", "office")

    duplicate = await flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert duplicate["type"] is FlowResultType.ABORT
    assert len(hass.config_entries.async_entries(DOMAIN)) == 1

    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert entry.runtime_data is not repo
    assert await hass.async_add_executor_job(entry.runtime_data.list_plants) == [plant]
    assert await hass.config_entries.async_unload(entry.entry_id)
