"""Transactional selection and calendar regression cases."""

from datetime import date
from uuid import uuid4

import pytest

from custom_components.leafroster.care import execute, calendar
from custom_components.leafroster.repository import Repository, ConflictError


def test_atomic_bulk_and_calendar(tmp_path):
    repo = Repository(tmp_path / "data.db")
    repo.open()
    areas = {"deck": "Deck", "room": "Room"}
    today = date(2026, 6, 1)
    ids = [repo.create_plant("Fern", "room")["id"] for _ in range(2)]
    repo.update_room("room", 0, {"misting_enabled": True})

    def read(filters=None):
        return execute(repo, areas, today, "demo", filters=filters)

    def change(action, **fields):
        cmd = dict(
            action=action,
            request_id=str(uuid4()),
            expected_revision=read()["revision"],
            **fields,
        )
        return execute(repo, areas, today, "demo", cmd)

    for activity in ("watering", "misting"):
        change(
            "configure",
            plant_ids=ids,
            activity=activity,
            rule={"enabled": True, "intervals": [7] * 12},
            first_due_date="2026-06-01",
        )
    tasks = calendar(repo, areas, today, "2026-06")["occurrences"]
    assert len(tasks) == 20
    assert len([x for x in tasks if x["status"] == "due_today"]) == 4
    first = read()
    assert (
        change("move", plant_ids=ids, area_id="deck", preview=True)["tasks"][2][
            "status"
        ]
        == "suppressed"
    )
    assert read() == first
    with pytest.raises(KeyError):
        change("move", plant_ids=[ids[0], "missing"], area_id="deck")
    assert read() == first
    change("move", plant_ids=ids, area_id="deck")
    selection = [dict(plant_id=pid, activity="watering") for pid in ids]
    with pytest.raises(ValueError):
        change(
            "complete", items=selection + [dict(plant_id=ids[1], activity="misting")]
        )
    assert not read()["history"]
    with pytest.raises(ValueError):
        change("complete", items=selection + selection)
    data = change("complete", items=selection)
    assert data["done"] == 2
    assert (
        len(
            read(
                {
                    "history_plant_id": ids[1],
                    "history_area_id": "deck",
                    "history_activity": "watering",
                    "history_date": "2026-06-01",
                }
            )["history"]
        )
        == 1
    )
    assert not read({"history_area_id": "room"})["history"]
    assert all(
        x["date"] > "2026-06-01"
        for x in calendar(repo, areas, today, "2026-06")["occurrences"]
    )
    change("archive", plant_ids=ids)
    assert not calendar(repo, areas, today, "2026-06")["occurrences"]
    with pytest.raises(ConflictError):
        execute(
            repo,
            areas,
            today,
            "demo",
            dict(
                action="archive",
                request_id=str(uuid4()),
                expected_revision=data["revision"],
                plant_ids=ids,
            ),
        )
    repo.close()
