from datetime import date
from uuid import uuid4

import pytest
from homeassistant.helpers import area_registry as ar
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.leafroster.scheduler import evaluate, advance, project
from custom_components.leafroster.care import execute
from custom_components.leafroster.repository import Repository, ConflictError

weekly = {"enabled": True, "intervals": [7] * 12}
today = date(2026, 6, 1)


def test_seasons():
    rule = {"enabled": True, "intervals": [14] * 2 + [7] * 7 + [14] * 3}
    assert (
        project(rule, {"last_completed_date": "2026-09-28"}, today)[0] == "2026-10-12"
    )
    rule["intervals"] = [0] * 2 + [7] * 7 + [0] * 3
    state = {"last_completed_date": "2025-09-01"}
    assert evaluate(rule, state, date(2025, 12, 10)) == {
        "status": "inactive_season",
        "due_date": "2026-03-01",
    }
    assert evaluate(rule, state, date(2026, 3, 2)) == {
        "status": "overdue",
        "due_date": "2026-03-01",
    }
    assert evaluate(weekly, {}, today)["status"] == "unconfigured"
    assert (
        evaluate(weekly, {"last_completed_date": "2024-02-22"}, today)["due_date"]
        == "2024-02-29"
    )


def test_skip_delay():
    state = {"last_completed_date": "2026-05-25"}
    assert (
        project(weekly, advance(weekly, state, today, "skip"), today)[0] == "2026-06-08"
    )
    moved = advance(weekly, state, today, "postpone", days=2)
    assert project(weekly, moved, today) == ["2026-06-03", "2026-06-10", "2026-06-17"]
    assert moved["last_completed_date"] == state["last_completed_date"]
    with pytest.raises(ValueError):
        advance(weekly, state, today, "complete", effective_date="2026-06-02")


def test_profiles_and_history(tmp_path):
    repo = Repository(tmp_path / "demo.db")
    repo.open()
    p = repo.create_plant("Fern", "office")

    def call(cmd=None):
        return execute(repo, {"office": "Office"}, today, "actor", cmd)

    def write(action, **kwargs):
        return call(
            dict(
                action=action,
                request_id=str(uuid4()),
                expected_revision=call()["revision"],
                **kwargs,
            )
        )

    profile = write(
        "profile_save", name="A", rules={"watering": weekly, "misting": weekly}
    )["profiles"][0]["id"]
    fields = {"plant_id": p["id"], "activity": "watering"}
    data = write("configure", **fields, profile_id=profile, first_due_date="2026-06-01")
    assert data["tasks"][0]["status"] == "due_today"
    assert data["tasks"][2]["status"] == "suppressed"
    with pytest.raises(ValueError):
        write("complete", plant_id=p["id"], activity="misting")
    cmd = dict(
        action="complete",
        request_id=str(uuid4()),
        expected_revision=data["revision"],
        **fields,
    )
    call(cmd)
    assert len(call(cmd)["history"]) == 1
    with pytest.raises(ConflictError):
        call({**cmd, "request_id": str(uuid4())})
    write("configure", **fields, rule={"enabled": False, "intervals": [2] * 12})
    write(
        "profile_save",
        profile_id=profile,
        name="B",
        rules={"watering": {**weekly, "intervals": [3] * 12}},
    )
    assert call()["tasks"][0]["status"] == "disabled"
    assert (
        write("configure", **fields, rule=None)["tasks"][0]["due_date"] == "2026-06-04"
    )
    with pytest.raises(ValueError):
        write("profile_delete", profile_id=profile)
    fields["activity"] = "repotting"
    write("configure", **fields, rule={"enabled": True, "next_date": "2026-06-01"})
    write("complete", **fields)
    repo.close()
    repo.open()
    result = call()
    assert result["tasks"][-1]["due_date"] is None
    assert result["history"][0]["room"] == "Office"
    repo.close()


async def test_care_websocket(hass, hass_ws_client):
    entry = MockConfigEntry(domain="leafroster", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    client = await hass_ws_client(hass)
    area = ar.async_get(hass).async_create("Garden")

    async def ws(path, **kwargs):
        await client.send_json_auto_id({"type": "leafroster/" + path, **kwargs})
        res = await client.receive_json()
        assert res["success"], res
        return res["result"]

    p = (await ws("plants/create", name="Fern", area_id=area.id))["plant"]
    data = await ws("care/list")

    async def change(action, **kw):
        return await ws(
            "care/apply",
            action=action,
            request_id=str(uuid4()),
            expected_revision=data["revision"],
            plant_id=p["id"],
            activity="misting",
            **kw,
        )

    data = await change("configure", rule=weekly, first_due_date=data["today"])
    assert data["tasks"][2]["status"] == "suppressed"
    await ws("rooms/update", area_id=area.id, expected_revision=0, misting_enabled=True)
    data = await ws("care/list")
    assert data["tasks"][2]["status"] == "due_today"
    data = await change("postpone", days=2)
    assert data["tasks"][2]["status"] == "upcoming"
    data = await change("skip")
    assert data["tasks"][2]["last_completed_date"] is None
    assert len(data["history"]) == 2
    assert await hass.config_entries.async_unload(entry.entry_id)


def test_v2_upgrade_and_preview(tmp_path):
    import sqlite3
    from contextlib import closing

    path = tmp_path / "v2.db"
    with closing(sqlite3.connect(path)) as db, db:
        db.executescript("""
        PRAGMA user_version=2;
        CREATE TABLE plants(id TEXT PRIMARY KEY,name TEXT,area_id TEXT,revision INTEGER,
        details TEXT, archived_at TEXT, created_at TEXT, updated_at TEXT);
        CREATE TABLE rooms(area_id TEXT PRIMARY KEY,revision INTEGER,settings TEXT);
        CREATE TABLE options(field TEXT,value TEXT,PRIMARY KEY(field,value));
        INSERT INTO plants VALUES('p','Fern','deck',4,'{"common_name":"Fern"}',NULL,NULL,NULL);
        INSERT INTO rooms VALUES('deck',2,'{"misting_enabled":true}');
        """)
    repo = Repository(path)
    repo.open()
    assert repo.get_plant("p")["revision"] == 4

    def call(cmd=None):
        return execute(repo, {"deck": "Deck"}, today, "test", cmd)

    original = call()
    assert original["tasks"][2]["status"] == "unconfigured"
    cmd = dict(
        action="configure",
        plant_id="p",
        activity="misting",
        rule=weekly,
        first_due_date="2026-06-01",
        expected_revision=0,
        request_id=str(uuid4()),
    )
    assert call({**cmd, "preview": True})["tasks"][2]["status"] == "due_today"
    assert call() == original
    assert call(cmd)["revision"] == 1
    repo.update_plant("p", 4, {"area_id": None})
    assert call()["tasks"][2]["status"] == "suppressed"
    assert call()["revision"] == 2
    repo.close()
