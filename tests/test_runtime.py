"""Home Assistant dispatch and native entity roundtrips."""

from datetime import timedelta
from uuid import uuid4

import pytest
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.leafroster import care, runtime


async def test_native(hass):
    area = ar.async_get(hass).async_create("Kitchen")
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    repo = entry.runtime_data
    pid = (await hass.async_add_executor_job(repo.create_plant, "Ivy", None))["id"]
    today = dt_util.now().date()

    def configure():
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

    await hass.async_add_executor_job(configure)
    completed = []
    hass.bus.async_listen("leafroster_care_completed", completed.append)
    await runtime.async_refresh(hass)
    await hass.async_block_till_done()

    def read(key):
        return hass.states.get(key).state

    assert read("sensor.leafroster_due_today") == "1"
    assert read("sensor.leafroster_actionable") == "1"
    assert read("sensor.leafroster_watering_due") == "1"
    assert read("sensor.leafroster_ivy_watering_next") == today.isoformat()
    assert read("binary_sensor.leafroster_ivy_watering_due") == "on"
    await hass.services.async_call(
        "leafroster",
        "move_plants",
        {"plant_ids": [pid], "area_id": area.id},
        blocking=True,
    )
    assert (await hass.async_add_executor_job(repo.get_plant, pid))[
        "area_id"
    ] == area.id
    await hass.services.async_call(
        "button",
        "press",
        {"entity_id": "button.leafroster_ivy_watering_complete"},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert read("sensor.leafroster_due_today") == "0"
    assert read("binary_sensor.leafroster_ivy_watering_due") == "off"
    assert (
        read("sensor.leafroster_ivy_watering_next")
        == (today + timedelta(days=7)).isoformat()
    )
    assert len(completed) == 1 and completed[0].data["plant_id"] == pid
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            "leafroster",
            "mark_care_done",
            {"plant_ids": [pid], "activity": "watering"},
            blocking=True,
        )
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert read("sensor.leafroster_actionable") == "0"
    assert len(completed) == 1
    assert await hass.config_entries.async_unload(entry.entry_id)


async def test_midnight_and_postpone(hass, monkeypatch):
    from unittest.mock import Mock

    timer = Mock(return_value=lambda: None)
    monkeypatch.setattr(runtime, "async_track_time_change", timer)

    today = dt_util.now().date()
    tomorrow = today + timedelta(days=1)

    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    repo = entry.runtime_data
    pid = (await hass.async_add_executor_job(repo.create_plant, "Aloe", None))["id"]

    def setup():
        state = care.execute(repo, {}, today, "test")
        care.execute(
            repo,
            {},
            today,
            "test",
            dict(
                action="configure",
                plant_id=pid,
                activity="watering",
                first_due_date=tomorrow.isoformat(),
                rule={"enabled": True, "intervals": [7] * 12},
                request_id=str(uuid4()),
                expected_revision=state["revision"],
            ),
        )

    await hass.async_add_executor_job(setup)
    await runtime.async_refresh(hass)
    await hass.async_block_till_done()
    changes = []
    hass.bus.async_listen("leafroster_due_changed", changes.append)
    assert hass.states.get("sensor.leafroster_actionable").state == "0"
    midnight = dt_util.start_of_local_day(tomorrow)
    assert timer.call_args.kwargs == {"hour": 0, "minute": 0, "second": 0}
    monkeypatch.setattr(dt_util, "now", lambda *args: midnight)
    await timer.call_args.args[1](midnight)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.leafroster_due_today").state == "1"
    assert changes[-1].data["actionable"] == 1
    await hass.services.async_call(
        "leafroster",
        "postpone_care",
        {"activity": "watering", "plant_ids": [pid], "days": 2},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert (
        hass.states.get("sensor.leafroster_aloe_watering_next").state
        == (tomorrow + timedelta(days=2)).isoformat()
    )
    assert changes[-1].data["actionable"] == 0
    assert await hass.config_entries.async_unload(entry.entry_id)
