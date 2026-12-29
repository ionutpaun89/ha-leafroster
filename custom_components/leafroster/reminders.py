"""Shared, opt-in reminders using local HA time and installed notify providers."""

import asyncio
import logging
import re
from collections import defaultdict
from datetime import timedelta

import probatio as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.helpers.event import async_track_time_change

from .const import DOMAIN
from .runtime import DUE
from .scheduler import ACTIVITIES

_LOG = logging.getLogger(__name__)
CARE = "/leafroster?view=care"
PERSISTENT = "persistent_notification.create"
DEFAULTS = {
    "enabled": False,
    "targets": [],
    "time": "09:00",
    "days": list(range(7)),
    "activities": list(ACTIVITIES),
    "evening": False,
    "evening_time": "19:00",
    "advance": 0,
}
LABELS = {
    "watering": ("💧 Water", "💧 Udare"),
    "fertilizing": ("🌱 Fertilize", "🌱 Fertilizare"),
    "misting": ("💦 Mist", "💦 Pulverizare"),
    "cleaning": ("🍃 Clean leaves", "🍃 Curățare frunze"),
    "repotting": ("🪴 Repot", "🪴 Replantare"),
}


def targets(hass):
    services = hass.services.async_services_for_domain("notify")
    result = {}
    if hass.services.has_service("persistent_notification", "create"):
        result[PERSISTENT] = "Home Assistant"
    for service in sorted(services):
        if service == "send_message":
            for state in hass.states.async_all("notify"):
                if state.state != "unavailable":
                    result["entity:" + state.entity_id] = state.name
        elif service not in ("notify", "persistent_notification", "reload"):
            result["notify." + service] = service.replace("_", " ")
    return result


def validate(cfg, available):
    if not isinstance(cfg, dict) or cfg.keys() != DEFAULTS.keys():
        raise ValueError
    for key in ("enabled", "evening"):
        if type(cfg[key]) is not bool:
            raise ValueError
    for key in ("time", "evening_time"):
        if not isinstance(cfg[key], str) or not re.fullmatch(
            r"(?:[01]\d|2[0-3]):[0-5]\d", cfg[key]
        ):
            raise ValueError
    if cfg["evening"] and cfg["evening_time"] <= cfg["time"]:
        raise ValueError
    if type(cfg["advance"]) is not int or cfg["advance"] not in (0, 7, 14, 30):
        raise ValueError
    for key, choices, kind in (
        ("targets", available, str),
        ("days", range(7), int),
        ("activities", ACTIVITIES, str),
    ):
        items = cfg[key]
        if (
            not isinstance(items, list)
            or (cfg["enabled"] and not items)
            or any(type(i) is not kind or i not in choices for i in items)
            or len(set(items)) != len(items)
        ):
            raise ValueError


def digest(data, cfg, today, evening, ro):
    """Include actual outstanding occurrences, plus one morning-only advance alert."""
    groups = defaultdict(list)
    plants = set()
    count = 0
    advance = (today + timedelta(days=cfg["advance"])).isoformat()
    for (pid, activity), task in data["tasks"].items():
        if activity not in cfg["activities"]:
            continue
        label = LABELS[activity][int(ro)]
        if task["status"] in DUE:
            count += 1
            plants.add(pid)
            if task["status"] == "overdue":
                label += " (restant)" if ro else " (overdue)"
        elif (
            not evening
            and cfg["advance"]
            and activity == "repotting"
            and task["status"] in ("upcoming", "inactive_season")
            and task["due_date"] == advance
        ):
            label += " · " + advance
        else:
            continue
        groups[label].append(data["plants"][pid]["name"])
    if not groups:
        return None
    lines = []
    if count:
        lines.append(
            f"Activități: {count} · Plante: {len(plants)}"
            if ro
            else f"Tasks: {count} · Plants: {len(plants)}"
        )
    lines.extend(f"{label} — {', '.join(names)}" for label, names in groups.items())
    return "\n".join(lines)


async def deliver(hass, recipients, message, ro, context=None):
    available = targets(hass)

    async def send(target):
        if target not in available:
            return False
        domain, service = target.removeprefix("entity:").split(".", 1)
        payload = {"title": "🌱 Leafy · LeafRoster", "message": message}
        if target == PERSISTENT:
            payload["message"] += (
                f"\n\n[{'Deschide' if ro else 'Open'} LeafRoster]({CARE})"
            )
        elif not target.startswith("entity:") and service.startswith("mobile_app_"):
            payload["data"] = {"url": CARE, "clickAction": CARE}
        else:
            if target.startswith("entity:"):
                service = "send_message"
                payload["entity_id"] = target.removeprefix("entity:")
            base = hass.config.external_url or hass.config.internal_url or ""
            payload["message"] += "\n" + base.rstrip("/") + CARE
        try:
            async with asyncio.timeout(30):
                await hass.services.async_call(
                    domain, service, payload, blocking=True, context=context
                )
        except Exception:
            _LOG.exception("LeafRoster reminder failed for %s", target)
            return False
        return True

    results = await asyncio.gather(*(send(t) for t in recipients))
    return [t for t, ok in zip(recipients, results, strict=True) if not ok]


async def tick(hass, entry, now):
    cfg = entry.options.get("reminders")
    if not cfg or not cfg["enabled"] or now.weekday() not in cfg["days"]:
        return
    clock = now.strftime("%H:%M")
    evening = clock == cfg["evening_time"] and cfg["evening"]
    if not evening and clock != cfg["time"]:
        return
    key = "last_evening" if evening else "last_daily"
    today = now.date()
    if entry.options.get(key) == today.isoformat():
        return
    collection = hass.data[DOMAIN]
    await collection.publish()
    if (
        hass.data.get(DOMAIN) is not collection
        or cfg != entry.options.get("reminders")
        or entry.options.get(key) == today.isoformat()
    ):
        return
    ro = hass.config.language.startswith("ro")
    message = digest(collection.data, cfg, today, evening, ro)
    if message:
        # Claim this local day before dispatch, including on repeated DST hours.
        hass.config_entries.async_update_entry(
            entry, options={**entry.options, key: today.isoformat()}
        )
        failed = await deliver(hass, cfg["targets"], message, ro)
        if failed:
            _LOG.warning("Undelivered LeafRoster reminders: %s", failed)


def setup(hass, entry):
    async def check(now):
        await tick(hass, entry, now)

    entry.async_on_unload(async_track_time_change(hass, check, second=0))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "leafroster/reminders",
        vol.Required("action"): vol.In(["get", "save", "test"]),
        vol.Optional("settings"): dict,
    }
)
@websocket_api.async_response
async def command(hass, connection, msg):
    entry = next(
        (
            e
            for e in hass.config_entries.async_entries(DOMAIN)
            if e.state is ConfigEntryState.LOADED
        ),
        None,
    )
    if entry is None:
        connection.send_error(msg["id"], "not_loaded", "LeafRoster unavailable")
        return
    available = targets(hass)
    if msg["action"] != "get":
        cfg = msg.get("settings")
        try:
            validate(cfg, available)
            if msg["action"] == "test" and not cfg["targets"]:
                raise ValueError
        except ValueError:
            connection.send_error(
                msg["id"], "invalid_settings", "Check notification settings"
            )
            return
        if msg["action"] == "test":
            ro = hass.config.language.startswith("ro")
            failed = await deliver(
                hass,
                cfg["targets"],
                "Notificare de test" if ro else "Test notification",
                ro,
                connection.context(msg),
            )
            connection.send_result(msg["id"], {"failed": failed})
            return
        hass.config_entries.async_update_entry(
            entry, options={**entry.options, "reminders": cfg}
        )
    connection.send_result(
        msg["id"],
        {
            "settings": entry.options.get("reminders", DEFAULTS),
            "targets": available,
            "timezone": hass.config.time_zone,
        },
    )
