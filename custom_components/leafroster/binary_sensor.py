"""Due state, including overdue care."""

from homeassistant.components.binary_sensor import BinarySensorEntity

from .runtime import DUE, TaskEntity, add_tasks


async def async_setup_entry(hass, entry, async_add_entities):
    add_tasks(hass, entry, async_add_entities, Due)


class Due(TaskEntity, BinarySensorEntity):
    role = "due"

    @property
    def is_on(self):
        return self.task.get("status") in DUE
