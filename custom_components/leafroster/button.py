"""Explicit one-click completion of an actionable occurrence."""

from homeassistant.components.button import ButtonEntity

from .runtime import DUE, TaskEntity, add_tasks


async def async_setup_entry(hass, entry, async_add_entities):
    add_tasks(hass, entry, async_add_entities, Complete)


class Complete(TaskEntity, ButtonEntity):
    role = "complete"
    _attr_icon = "mdi:check-circle"

    @property
    def available(self):
        return super().available and self.task.get("status") in DUE

    async def async_press(self):
        await self.coordinator.change(
            "complete",
            {"plant_ids": [self.key[0]], "activity": self.key[1]},
            self._context.user_id if self._context else None,
        )
