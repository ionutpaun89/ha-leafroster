"""Calendar-month recurrence and interoperability with one-off rules."""

from datetime import date
from uuid import uuid4

import pytest

from custom_components.leafroster import care, transfer
from custom_components.leafroster.repository import Repository
from custom_components.leafroster.scheduler import (
    evaluate,
    advance,
    project,
    validate_rule,
)


def rule(n=24, months=None):
    return {
        "enabled": True,
        "interval_months": n,
        "allowed_months": list(range(1, 13)) if months is None else months,
    }


@pytest.mark.parametrize(
    "n,anchor,expected",
    [
        (1, "2024-01-31", "2024-02-29"),
        (12, "2024-02-29", "2025-02-28"),
        (6, "2026-08-31", "2027-02-28"),
        (24, "2025-03-15", "2027-03-15"),
    ],
)
def test_month_math(n, anchor, expected):
    assert (
        evaluate(rule(n), {"last_completed_date": anchor}, date.fromisoformat(anchor))[
            "due_date"
        ]
        == expected
    )


@pytest.mark.parametrize(
    "invalid",
    [
        rule(0),
        rule(True),
        rule(1201),
        rule(2, []),
        rule(1, [2, 2]),
        rule(3, [0]),
        rule(2, [13]),
        rule(1, [True]),
    ],
)
def test_invalid(invalid):
    with pytest.raises(ValueError):
        validate_rule("repotting", invalid)


def test_season():
    spring = rule(24, [3, 4, 5])
    state = {"last_completed_date": "2024-09-10"}
    assert evaluate(spring, state, date(2026, 12, 2)) == {
        "status": "inactive_season",
        "due_date": "2027-03-01",
    }
    assert project(spring, state, date(2026, 12, 2)) == [
        "2027-03-01",
        "2029-03-01",
        "2031-03-01",
    ]
    assert (
        evaluate(
            rule(6, [11, 12, 1, 2]), {"first_due_date": "2026-07-14"}, date(2026, 1, 1)
        )["due_date"]
        == "2026-11-01"
    )
    today = date(2026, 5, 31)
    state = {"last_completed_date": "2024-05-31"}
    moved = advance(spring, state, today, "postpone", days=1)
    assert project(spring, moved, today)[:2] == ["2027-03-01", "2029-03-01"]
    skipped = advance(spring, state, today, "skip")
    assert skipped["last_completed_date"] == "2024-05-31"
    assert evaluate(spring, skipped, today)["due_date"] == "2028-05-31"


def test_repot_profile_and_transfer(tmp_path):
    today = date(2026, 3, 14)
    repo = Repository(tmp_path / "demo.db")
    repo.open()
    pid = repo.create_plant("Fern", None)["id"]

    def change(action, **fields):
        revision = care.execute(repo, {}, today, "test")["revision"]
        return care.execute(
            repo,
            {},
            today,
            "test",
            dict(
                action=action,
                request_id=str(uuid4()),
                expected_revision=revision,
                **fields,
            ),
        )

    fixed = {"enabled": True, "next_date": "2026-03-14"}
    with pytest.raises(ValueError):
        change("profile_save", name="A", rules={"repotting": fixed})
    profile = change(
        "profile_save", name="A", rules={"repotting": rule(24, [3, 4, 5])}
    )["profiles"][0]
    keys = {"plant_id": pid, "activity": "repotting"}
    change("configure", **keys, profile_id=profile["id"], first_due_date="2026-03-14")
    assert (
        care.calendar(repo, {}, today, "2028-03")["occurrences"][0]["date"]
        == "2028-03-14"
    )
    assert change("complete", **keys)["tasks"][-1]["due_date"] == "2028-03-14"
    snapshot = transfer.export_data(repo)
    restored = Repository(tmp_path / "restore.db")
    restored.open()
    transfer.import_data(restored, snapshot, set(), {}, today, True)
    assert (
        care.execute(restored, {}, today, "test")["tasks"][-1]["due_date"]
        == "2028-03-14"
    )
    restored.close()
    assert (
        change("configure", **keys, rule=fixed)["tasks"][-1]["due_date"] == "2026-03-14"
    )
    assert change("complete", **keys)["tasks"][-1]["due_date"] is None
    assert (
        change("configure", **keys, rule=None)["tasks"][-1]["due_date"] == "2028-03-14"
    )
    repo.close()
