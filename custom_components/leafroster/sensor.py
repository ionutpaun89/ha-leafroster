"""Summary counts and scheduled care dates."""

from datetime import date

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .runtime import Collection, TaskEntity, add_tasks
from .const import DOMAIN
from .scheduler import ACTIVITIES


async def async_setup_entry(hass, entry, async_add_entities):
    keys = ["due_today", "overdue", "actionable", *(a + "_due" for a in ACTIVITIES)]
    async_add_entities([Count(hass.data[DOMAIN], k) for k in keys])
    add_tasks(hass, entry, async_add_entities, NextDate)


class Count(CoordinatorEntity[Collection], SensorEntity):
    _attr_icon = "mdi:leaf"

    def __init__(self, collection, key):
        super().__init__(collection)
        self.key = key
        self._attr_unique_id = "collection:" + key
        self._attr_name = "LeafRoster " + key.replace("_", " ")

    @property
    def native_value(self):
        return self.coordinator.data["counts"][self.key]

    async def async_update(self):
        await self.coordinator.publish()


class NextDate(TaskEntity, SensorEntity):
    role = "next"
    _attr_device_class = SensorDeviceClass.DATE

    @property
    def native_value(self):
        due = self.task.get("due_date")
        return date.fromisoformat(due) if due else None
