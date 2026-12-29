"""Opt-in reminders via real HA services with isolated local recipients."""

from datetime import date, datetime, timedelta
from uuid import uuid4

import pytest
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.leafroster import care, reminders as r


@pytest.mark.parametrize("days", [7, 14, 30])
def test_digest(days):
    today = date(2027, 3, 15) - timedelta(days=days)
    data = {
        "plants": {"1": {"name": "Ananas"}},
        "tasks": {
            ("1", "repotting"): {"status": "inactive_season", "due_date": "2027-03-15"},
            ("1", "misting"): {"status": "suppressed"},
        },
    }
    cfg = {**r.DEFAULTS, "advance": days}
    assert (
        r.digest(data, cfg, today, False, True) == "🪴 Replantare · 2027-03-15 — Ananas"
    )
    assert not r.digest(data, cfg, today, True, True)
    assert not r.digest(data, cfg, today - timedelta(days=1), False, True)
    data["tasks"][("1", "watering")] = {"status": "overdue"}
    data["tasks"][("1", "cleaning")] = {"status": "due_today"}
    msg = r.digest(data, cfg, today, True, False)
    assert "Tasks: 2 · Plants: 1" in msg and "overdue" in msg and "Repot" not in msg
    assert not r.digest(data, {**cfg, "activities": ["misting"]}, today, False, True)


async def test_reminders(hass, hass_ws_client):
    calls = []

    async def record(call):
        calls.append(call)

    hass.services.async_register("notify", "mobile_app_test", record)
    hass.services.async_register("notify", "send_message", record)
    hass.states.async_set("notify.kitchen", "unknown")
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client(hass)

    async def request(action, **fields):
        await client.send_json_auto_id(
            {"type": "leafroster/reminders", "action": action, **fields}
        )
        return await client.receive_json()

    initial = (await request("get"))["result"]
    assert initial["settings"] == r.DEFAULTS
    recipients = ["notify.mobile_app_test", "entity:notify.kitchen"]
    cfg = {**r.DEFAULTS, "targets": recipients, "evening": True}
    assert (await request("test", settings=cfg))["result"] == {"failed": []}
    assert calls[0].data["data"]["url"] == r.CARE
    assert calls[1].data["entity_id"] == "notify.kitchen"
    assert not entry.options
    calls.clear()
    today = dt_util.now().date()
    now = datetime.combine(today, datetime.min.time()).replace(hour=9)
    cfg.update(enabled=True, days=[today.weekday()])
    for patch in (
        {"targets": ["homeassistant.stop"]},
        {"time": "25:00"},
        {"evening_time": "08:00"},
        {"days": []},
        {"activities": ["unknown"]},
        {"advance": 1},
    ):
        assert not (await request("save", settings={**cfg, **patch}))["success"]
    assert (await request("save", settings=cfg))["success"]
    await r.tick(hass, entry, now)
    assert not calls
    repo = entry.runtime_data

    def configure():
        pid = repo.create_plant("Ananas", None)["id"]
        data = care.execute(repo, {}, today, "test")
        care.execute(
            repo,
            {},
            today,
            "test",
            dict(
                action="configure",
                plant_id=pid,
                activity="watering",
                first_due_date=today.isoformat(),
                rule={"enabled": True, "intervals": [7] * 12},
                request_id=str(uuid4()),
                expected_revision=data["revision"],
            ),
        )
        return pid

    pid = await hass.async_add_executor_job(configure)
    await r.tick(hass, entry, now + timedelta(days=1))
    await r.tick(hass, entry, now.replace(hour=8))
    assert not calls
    await r.tick(hass, entry, now)
    assert len(calls) == 2 and "Ananas" in calls[0].data["message"]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert (await request("get"))["result"]["settings"] == cfg
    await r.tick(hass, entry, now)
    assert len(calls) == 2
    await hass.services.async_call(
        "leafroster",
        "mark_care_done",
        {"plant_ids": [pid], "activity": "watering"},
        blocking=True,
    )
    await r.tick(hass, entry, now.replace(hour=19))
    assert len(calls) == 2
    assert await hass.config_entries.async_unload(entry.entry_id)


async def test_local_timer(hass, freezer):
    from pytest_homeassistant_custom_component.common import async_fire_time_changed
    from unittest.mock import patch

    freezer.move_to("2027-03-08T06:00:10Z")
    start = dt_util.now()
    alarm = start + timedelta(minutes=1)
    cfg = {
        **r.DEFAULTS,
        "enabled": True,
        "time": alarm.strftime("%H:%M"),
        "advance": 7,
        "targets": ["notify.mobile_app_clock"],
    }
    calls = []

    async def record(call):
        calls.append(call)

    hass.services.async_register("notify", "mobile_app_clock", record)
    entry = MockConfigEntry(domain="leafroster", data={}, options={"reminders": cfg})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    with patch.object(r, "digest", return_value="Ananas") as render:
        freezer.tick(timedelta(minutes=1))
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done(wait_background_tasks=True)
        assert len(calls) == 1
        assert render.call_args.args[2] == alarm.date()
    assert await hass.config_entries.async_unload(entry.entry_id)
