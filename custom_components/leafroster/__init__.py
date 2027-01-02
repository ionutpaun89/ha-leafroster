"""LeafRoster integration lifecycle."""

from __future__ import annotations

import sqlite3
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from . import photos, reminders, runtime, transfer, websocket
from .const import DOMAIN
from .repository import Repository


CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the WebSocket commands once across entry reloads."""
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                "/leafroster-assets/panel.js",
                str(Path(__file__).parent / "frontend" / "panel.js"),
                False,
            )
        ]
    )
    websocket.async_register(hass)
    photos.async_register(hass)
    runtime.async_register(hass)
    transfer.async_register(hass)
    return True


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry[Repository]
) -> bool:
    """Open the collection outside the event loop."""
    repository = Repository(Path(hass.config.path(DOMAIN, "leafroster.db")))
    try:
        await hass.async_add_executor_job(repository.open)
    except (OSError, RuntimeError, sqlite3.Error) as err:
        raise ConfigEntryError("Unable to open the LeafRoster database") from err

    try:
        if frontend.async_panel_exists(hass, DOMAIN):
            raise ConfigEntryError("The LeafRoster panel path is already in use")
        await panel_custom.async_register_panel(
            hass,
            DOMAIN,
            "leafroster-panel",
            sidebar_title="LeafRoster",
            sidebar_icon="mdi:leaf",
            module_url="/leafroster-assets/panel.js?v=1.3.2",
        )
    except BaseException:
        await hass.async_add_executor_job(repository.close)
        raise
    entry.runtime_data = repository
    try:
        await runtime.async_setup_entry(hass, entry)
        reminders.setup(hass, entry)
    except BaseException:
        frontend.async_remove_panel(hass, DOMAIN)
        await hass.async_add_executor_job(repository.close)
        raise
    return True


async def async_unload_entry(
    hass: HomeAssistant, entry: ConfigEntry[Repository]
) -> bool:
    """Release the database while retaining the collection on disk."""
    if not await runtime.async_unload_entry(hass, entry):
        return False
    frontend.async_remove_panel(hass, DOMAIN)
    await hass.async_add_executor_job(entry.runtime_data.close)
    return True
