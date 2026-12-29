"""Publish committed scheduler state and adapt Home Assistant actions."""

from __future__ import annotations

import asyncio
from collections import Counter
import json
import logging
import sqlite3
from uuid import uuid4

import probatio as vol
from homeassistant.const import EVENT_CORE_CONFIG_UPDATE, Platform
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.update_coordinator import (
    CoordinatorEntity,
    DataUpdateCoordinator,
)
from homeassistant.util import dt as dt_util

from .care import execute
from .const import DOMAIN
from .repository import ConflictError
from .scheduler import ACTIVITIES

_LOG = logging.getLogger(__name__)
PLATFORMS = [Platform.SENSOR, Platform.BINARY_SENSOR, Platform.BUTTON]
DUE = ("due_today", "overdue")
ACTIONS = {
    "mark_care_done": "complete",
    "postpone_care": "postpone",
    "move_plants": "move",
}


def _read(repo, areas, today, cursor):
    # Capture the event boundary first, so a concurrent commit will never be lost.
    with repo.transaction() as db:
        end = db.execute("SELECT coalesce(max(seq),0) FROM journal").fetchone()[0]
        events = (
            []
            if cursor is None
            else [
                json.loads(row[0])
                for row in db.execute(
                    "SELECT event FROM journal WHERE seq>? AND seq<=? AND json_extract(event,'$.request_id') IS NOT NULL ORDER BY seq",
                    (cursor, end),
                )
            ]
        )
    data = execute(repo, areas, today, "homeassistant")
    tasks = {(t["plant_id"], t["activity"]): t for t in data["tasks"]}
    due = {key: t["status"] for key, t in tasks.items() if t["status"] in DUE}
    counts = Counter(due.values())
    counts["actionable"] = len(due)
    counts.update(activity + "_due" for _, activity in due)
    return (
        dict(
            plants={p["id"]: p for p in data["plants"]},
            tasks=tasks,
            counts=counts,
            due=due,
            revision=data["revision"],
        ),
        end,
        events,
    )


def _areas(hass):
    return {area.id: area.name for area in ar.async_get(hass).async_list_areas()}


class Collection(DataUpdateCoordinator[dict]):
    """Single push coordinator shared by all three platforms."""

    def __init__(self, hass, entry):
        super().__init__(hass, _LOG, config_entry=entry, name=DOMAIN)
        self.repo = entry.runtime_data
        self.lock = asyncio.Lock()
        self.cursor = None

    async def publish(self):
        async with self.lock:
            if self.hass.data.get(DOMAIN) is not self:
                return
            data, end, events = await self.hass.async_add_executor_job(
                _read, self.repo, _areas(self.hass), dt_util.now().date(), self.cursor
            )
            previous = self.data
            self.cursor = end
            self.async_set_updated_data(data)
            if previous is not None and previous["due"] != data["due"]:
                self.hass.bus.async_fire(
                    "leafroster_due_changed",
                    {k: data["counts"][k] for k in (*DUE, "actionable")},
                )
            for event in events:
                if event["action"] == "complete":
                    self.hass.bus.async_fire(
                        "leafroster_care_completed",
                        {
                            k: event.get(k)
                            for k in (
                                "plant_id",
                                "activity",
                                "effective_date",
                                "area_id",
                                "id",
                            )
                        },
                    )

    async def change(self, action, fields, actor):
        if self.hass.data.get(DOMAIN) is not self or not self.data:
            raise HomeAssistantError("LeafRoster is unavailable")
        if action != "move" and any(
            (pid, fields["activity"]) not in self.data["due"]
            for pid in fields["plant_ids"]
        ):
            raise ServiceValidationError("Select due or overdue care only")
        cmd = dict(
            action=action,
            request_id=str(uuid4()),
            expected_revision=self.data["revision"],
            **fields,
        )
        try:
            await self.hass.async_add_executor_job(
                execute,
                self.repo,
                _areas(self.hass),
                dt_util.now().date(),
                actor or "automation",
                cmd,
            )
        except (ValueError, KeyError, ConflictError) as err:
            raise ServiceValidationError(
                "Check the selected plants, activity and current schedule"
            ) from err
        except (sqlite3.Error, RuntimeError) as err:
            raise HomeAssistantError("LeafRoster database unavailable") from err
        await async_refresh(self.hass)


async def async_refresh(hass):
    collection = hass.data.get(DOMAIN)
    if collection is not None:
        try:
            await collection.publish()
        except (sqlite3.Error, RuntimeError, OSError) as exc:
            collection.async_set_update_error(exc)


@callback
def async_register(hass):
    async def handle(call):
        collection = hass.data.get(DOMAIN)
        if collection is None:
            raise HomeAssistantError("LeafRoster is unavailable")
        await collection.change(ACTIONS[call.service], call.data, call.context.user_id)

    for name in ACTIONS:
        fields: dict = {
            vol.Required("plant_ids"): vol.All([str], vol.Length(min=1, max=250))
        }
        if name == "move_plants":
            fields[vol.Required("area_id")] = str
        else:
            fields[vol.Required("activity")] = vol.In(ACTIVITIES)
        if name == "postpone_care":
            fields[vol.Required("days")] = vol.All(int, vol.Range(min=1, max=730))
        hass.services.async_register(DOMAIN, name, handle, schema=vol.Schema(fields))


async def async_setup_entry(hass, entry):
    collection = Collection(hass, entry)
    hass.data[DOMAIN] = collection

    @callback
    def clear():
        hass.data.pop(DOMAIN, None)

    entry.async_on_unload(clear)
    await collection.publish()
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    async def refresh(_):
        await async_refresh(hass)

    entry.async_on_unload(
        async_track_time_change(hass, refresh, hour=0, minute=0, second=0)
    )
    for event_type in (ar.EVENT_AREA_REGISTRY_UPDATED, EVENT_CORE_CONFIG_UPDATE):
        entry.async_on_unload(hass.bus.async_listen(event_type, refresh))


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


class TaskEntity(CoordinatorEntity[Collection]):
    """One stable registry entry per configured plant/activity and role."""

    role: str

    def __init__(self, collection, key):
        super().__init__(collection)
        self.key = key
        self._attr_unique_id = ":".join((*key, self.role))

    @property
    def name(self) -> str:
        plant = self.coordinator.data["plants"].get(self.key[0], {})
        return f"LeafRoster {plant.get('name', self.key[0])} {self.key[1]} {self.role}"

    @property
    def task(self):
        return self.coordinator.data["tasks"].get(self.key, {})

    @property
    def available(self):
        return super().available and self.task.get("status") in (
            *DUE,
            "upcoming",
            "inactive_season",
        )

    @property
    def extra_state_attributes(self):
        return {
            "plant_id": self.key[0],
            "activity": self.key[1],
            "status": self.task.get("status"),
            "last_completed": self.task.get("last_completed_date"),
        }

    async def async_update(self):
        await async_refresh(self.hass)


@callback
def add_tasks(hass, entry, add, entity):
    collection = hass.data[DOMAIN]
    known = set()

    @callback
    def discover():
        new = []
        for key, task in collection.data["tasks"].items():
            if key not in known and task.get("rule"):
                new.append(entity(collection, key))
                known.add(key)
        if new:
            add(new)

    entry.async_on_unload(collection.async_add_listener(discover))
    discover()
