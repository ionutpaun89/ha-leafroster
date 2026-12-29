"""Profile migrations must not replace collection data or silently change dates."""

from datetime import date
from uuid import uuid4

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from custom_components.leafroster import transfer, scheduler
from custom_components.leafroster.repository import Repository

TODAY = date(2026, 12, 29)


def make_plan(pid):
    key = str(uuid4())
    rules = {
        "fertilizing": dict(
            enabled=True, intervals=[0, 0, 30, 30, 30, 30, 30, 30, 30, 0, 0, 0]
        ),
        "repotting": dict(enabled=True, interval_months=24, allowed_months=[3, 4, 5]),
    }
    return dict(
        kind="leafroster.profiles",
        version=1,
        profiles=[dict(id=key, name="Indoor", rules=rules)],
        assignments=[dict(id=pid, profile_id=key)],
    )


@pytest.fixture
def sample(tmp_path):
    repo = Repository(tmp_path / "data.db")
    repo.open()
    pid = str(uuid4())
    data = transfer.export_data(repo)
    data["plants"] = [
        dict(
            id=pid,
            name="Lemon",
            area_id="living",
            overrides=dict(
                watering=dict(enabled=True, intervals=[9] * 12),
                fertilizing=dict(enabled=True, intervals=[20] * 12),
                repotting=dict(enabled=True, next_date="2027-05-10"),
            ),
            states=dict(
                fertilizing=dict(
                    last_completed_date="2026-12-12", snooze_until="2027-01-02"
                )
            ),
        )
    ]
    transfer.import_data(repo, data, {"living"}, {}, TODAY, True)
    yield repo, make_plan(pid)
    repo.close()


@pytest.mark.parametrize("keep", [True, False])
def test_migration(sample, keep):
    repo, plan = sample
    args = (repo, plan, {"living"}, TODAY, True, keep)
    before = transfer.export_data(repo)
    preview = transfer.profile_pack(*args)
    assert transfer.export_data(repo) == before
    assert preview["changes"][0]["retained"] == ["watering"]
    assert preview["changes"][0]["rows"][0]["next"] == (
        "2027-01-02" if keep else "2027-03-01"
    )
    assert preview["changes"][0]["rows"][1]["next"] == "2027-05-10"
    transfer.profile_pack(*args, preview["token"])
    assert transfer.profile_pack(*args)["updated"] == 0
    data = transfer.export_data(repo)
    p = data["plants"][0]
    assert p["area_id"] == "living" and set(p["overrides"]) == {"watering"}
    rule = data["profiles"][0]["rules"]["fertilizing"]
    state = p["states"]["fertilizing"]
    assert state["last_completed_date"] == "2026-12-12"
    if keep:
        assert scheduler.project(rule, state, TODAY, 2) == ["2027-01-02", "2027-03-01"]
        done = scheduler.advance(rule, state, date(2027, 1, 2), "complete")
        assert "preserved_date" not in done
        assert (
            scheduler.evaluate(rule, done, date(2027, 1, 3))["due_date"] == "2027-03-01"
        )
    assert transfer.import_data(repo, data, {"living"}, {}, TODAY)["skipped"] == 1


def test_plan_conflicts(sample):
    repo, plan = sample
    args = (repo, plan, {"living"}, TODAY, False, True)
    preview = transfer.profile_pack(*args)
    assert not preview["changes"][0]["rows"]
    with pytest.raises(ValueError, match="stale_preview"):
        transfer.profile_pack(
            repo, plan, {"living"}, TODAY, True, True, preview["token"]
        )
    assert not transfer.export_data(repo)["profiles"]
    transfer.profile_pack(*args, preview["token"])
    assert len(transfer.export_data(repo)["plants"][0]["overrides"]) == 3
    with pytest.raises(ValueError, match="stale_preview"):
        transfer.profile_pack(*args, preview["token"])
    plan["profiles"][0]["name"] = "Conflict"
    with pytest.raises(ValueError, match="profile_conflict"):
        transfer.profile_pack(*args)


def test_reject_unknown(sample):
    repo, plan = sample
    plan["assignments"].append(
        dict(id=str(uuid4()), profile_id=plan["profiles"][0]["id"])
    )
    with pytest.raises(ValueError, match="unknown_plant"):
        transfer.profile_pack(repo, plan, {}, TODAY, True, True)
    assert not transfer.export_data(repo)["profiles"]


async def test_profile_websocket(hass, hass_ws_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    try:
        plant = await hass.async_add_executor_job(
            entry.runtime_data.create_plant, "Ivy", None
        )
        client = await hass_ws_client(hass)
        params = dict(
            type="leafroster/profiles/import",
            data=make_plan(plant["id"]),
            replace=True,
            keep=True,
        )
        await client.send_json_auto_id(params.copy())
        res = await client.receive_json()
        token = res["result"]["token"]
        for n in range(2):
            await client.send_json_auto_id(dict(params, confirmation=token))
            res = await client.receive_json()
            if n == 0:
                assert res["result"]["updated"] == 1
            else:
                assert res["error"]["code"] == "stale_preview"
    finally:
        await hass.config_entries.async_unload(entry.entry_id)
