"""Transactional care rules, per-specimen state and journal."""

import json
from datetime import datetime, UTC
from uuid import uuid4, UUID

from .models import validate_text
from .scheduler import ACTIVITIES, advance, evaluate, parse, project, validate_rule


def migrate(db):
    for statement in (
        "CREATE TABLE profiles(id TEXT PRIMARY KEY,name TEXT NOT NULL,rules TEXT NOT NULL)",
        "CREATE TABLE care(plant_id TEXT PRIMARY KEY,profile_id TEXT,overrides TEXT,states TEXT)",
        "CREATE TABLE journal(seq INTEGER PRIMARY KEY, plant_id TEXT, event TEXT)",
        "CREATE TABLE requests(actor TEXT,request_id TEXT,payload TEXT,PRIMARY KEY(actor,request_id))",
        "CREATE TABLE care_revision(value INTEGER)",
        "INSERT INTO care_revision VALUES(0)",
    ):
        db.execute(statement)
    for table in ("plants", "rooms"):
        for verb in ("INSERT", "UPDATE"):
            db.execute(
                f"CREATE TRIGGER revision_{table}_{verb} AFTER {verb} ON {table} BEGIN UPDATE care_revision SET value=value+1; END"
            )


def _read(db):
    profiles = {
        i: {"id": i, "name": n, "rules": json.loads(r)}
        for i, n, r in db.execute("SELECT id,name,rules FROM profiles ORDER BY name")
    }
    rooms = {
        i: json.loads(s) for i, s in db.execute("SELECT area_id,settings FROM rooms")
    }
    plants = {}
    for i, name, area, archived, profile, overrides, states, common in db.execute(
        "SELECT id,name,area_id,archived_at,profile_id,overrides,states,json_extract(details,'$.common_name') FROM plants LEFT JOIN care ON plant_id=id"
    ):
        plants[i] = dict(
            id=i,
            name=name,
            common_name=common,
            area_id=area,
            archived_at=archived,
            profile_id=profile,
            overrides=json.loads(overrides or "{}"),
            states=json.loads(states or "{}"),
        )
    return profiles, rooms, plants


def _task(p, a, profiles, rooms, areas, today):
    rule = p["overrides"].get(
        a, profiles.get(p["profile_id"], {}).get("rules", {}).get(a)
    )
    state = p["states"].get(a, {})
    area = p["area_id"]
    hidden = bool(p["archived_at"]) or (
        a == "misting"
        and (area not in areas or not rooms.get(area, {}).get("misting_enabled"))
    )
    result = evaluate(rule, state, today, suppressed=hidden)
    return dict(
        **result,
        activity=a,
        plant_id=p["id"],
        rule=rule,
        last_completed_date=state.get("last_completed_date"),
        first_due_date=state.get("first_due_date"),
        projections=[] if hidden else project(rule, state, today),
    )


def _change(db, cmd, actor, areas, today, profiles, rooms, plants):
    action = cmd["action"]
    profile = cmd.get("profile_id")
    if profile is not None and profile not in profiles:
        raise ValueError("Unknown profile")
    if action == "profile_save":
        rules = cmd["rules"]
        if (
            not isinstance(rules, dict)
            or ("repotting" in rules and not isinstance(rules["repotting"], dict))
            or "next_date" in rules.get("repotting", {})
        ):
            raise ValueError("Profiles support recurring care only")
        for a, r in rules.items():
            validate_rule(a, r)
        db.execute(
            "INSERT OR REPLACE INTO profiles VALUES(?,?,?)",
            (
                profile or str(uuid4()),
                validate_text(cmd["name"], "name"),
                json.dumps(rules),
            ),
        )
        return
    if action == "profile_delete":
        if not profile or any(p["profile_id"] == profile for p in plants.values()):
            raise ValueError("Reassign plants before deleting this profile")
        db.execute("DELETE FROM profiles WHERE id=?", (profile,))
        return
    p = plants[cmd["plant_id"]]
    if p["archived_at"]:
        raise ValueError("Restore the plant first")
    a = cmd.get("activity")
    if a not in ACTIVITIES and not (
        action == "configure" and a is None and "profile_id" in cmd
    ):
        raise ValueError("Invalid activity")
    states = p["states"]
    overrides = p["overrides"]
    if action == "configure":
        if "profile_id" in cmd:
            p["profile_id"] = profile
        if a:
            old_rule = overrides.get(a)
            if "rule" in cmd:
                states.get(a,{}).pop("preserved_date",None)
                if cmd["rule"] is None:
                    overrides.pop(a, None)
                else:
                    validate_rule(a, cmd["rule"])
                    overrides[a] = cmd["rule"]
            if "first_due_date" in cmd:
                first = cmd["first_due_date"]
                if first is not None:
                    parse(first)
                states.setdefault(a, {})["first_due_date"] = first
            if a == "repotting" and "rule" in cmd and old_rule != cmd["rule"]:
                states.setdefault(a, {}).pop("snooze_until", None)
    else:
        task = _task(p, a, profiles, rooms, areas, today)
        if task["status"] == "suppressed":
            raise ValueError("Care suppressed")
        effective = cmd.get("effective_date") if action == "complete" else None
        states[a] = advance(
            task["rule"],
            states.get(a, {}),
            today,
            action,
            days=cmd.get("days"),
            effective_date=effective,
        )
        if a == "repotting" and "next_date" in task["rule"] and action != "postpone":
            overrides[a]["next_date"] = None
        event = dict(
            id=str(uuid4()),
            plant_id=p["id"],
            name=p["name"],
            area_id=p["area_id"],
            room=areas.get(p["area_id"]),
            activity=a,
            action=action,
            actor=actor,
            effective_date=effective or today.isoformat(),
            recorded_at=datetime.now(UTC).isoformat(),
            due_date=task["due_date"],
            postponed_to=states[a].get("snooze_until"),
            request_id=cmd["request_id"],
        )
        db.execute(
            "INSERT INTO journal(plant_id,event) VALUES(?,?)",
            (p["id"], json.dumps(event)),
        )
    db.execute(
        "INSERT OR REPLACE INTO care VALUES(?,?,?,?)",
        (p["id"], p["profile_id"], json.dumps(overrides), json.dumps(states)),
    )


def _apply(db, cmd, actor, areas, today):
    """Apply one validated selection in the caller's transaction."""
    profiles, rooms, plants = _read(db)
    action = cmd["action"]
    if sum(key in cmd for key in ("plant_id", "plant_ids", "items")) > 1:
        raise ValueError("Ambiguous selection")
    if "items" in cmd:
        if action not in ("complete", "postpone", "skip"):
            raise ValueError("Expected task action")
        entries = [(item["plant_id"], item["activity"]) for item in cmd["items"]]
    elif "plant_ids" in cmd:
        entries = [(pid, cmd.get("activity")) for pid in cmd["plant_ids"]]
    else:
        entries = [(cmd.get("plant_id"), cmd.get("activity"))]
    if not 1 <= len(entries) <= 250 or len(entries) != len(set(entries)):
        raise ValueError("Empty, duplicate or oversized selection")
    if action.startswith("profile_") and (
        len(entries) != 1 or entries[0][0] is not None
    ):
        raise ValueError("Expected one profile")
    if action == "move" and cmd.get("area_id") not in areas:
        raise ValueError("Unknown Area")
    now = datetime.now(UTC).isoformat()
    for pid, a in entries:
        if action in ("archive", "move"):
            if plants[pid]["archived_at"]:
                raise ValueError("Already archived")
            if action == "archive":
                db.execute(
                    "UPDATE plants SET archived_at=?,updated_at=?,revision=revision+1 WHERE id=?",
                    (now, now, pid),
                )
            else:
                db.execute(
                    "UPDATE plants SET area_id=?,updated_at=?,revision=revision+1 WHERE id=?",
                    (cmd["area_id"], now, pid),
                )
        else:
            _change(
                db,
                {**cmd, "plant_id": pid, "activity": a},
                actor,
                areas,
                today,
                profiles,
                rooms,
                plants,
            )


def calendar(repo, areas, today, month):
    """Project one month from the real occurrence without writing synthetic events."""
    from datetime import date

    start = parse(month + "-01")
    end = date(start.year + int(start.month == 12), start.month % 12 + 1, 1)
    if abs((start - today).days) > 1096:
        raise ValueError("Month outside the three-year window")
    with repo.transaction() as db:
        profiles, rooms, plants = _read(db)
    out = []
    for p in plants.values():
        for a in ACTIVITIES:
            task = _task(p, a, profiles, rooms, areas, today)
            due = task["due_date"]
            if not due:
                continue
            current = parse(due)

            def append_occurrence(day, status):
                if start <= day < end:
                    out.append(
                        dict(
                            plant_id=p["id"],
                            activity=a,
                            date=day.isoformat(),
                            status=status,
                        )
                    )
                    if len(out) > 20000:
                        raise ValueError("Calendar too large")

            append_occurrence(
                current,
                "projected" if task["status"] == "inactive_season" else task["status"],
            )
            if "next_date" in task["rule"] or current >= end:
                continue
            # A missed task stays outstanding. Assume completion today at the earliest.
            current = max(current, today)
            while current < end:
                next_day = evaluate(
                    task["rule"], {"last_completed_date": current.isoformat()}, current
                )["due_date"]
                if not next_day:
                    break
                current = parse(next_day)
                append_occurrence(current, "projected")
    return {"version": 1, "occurrences": sorted(out, key=lambda item: item["date"])}


def _history(db, offset, filters):
    clauses = []
    params = []
    for key, column in (
        ("history_date", "effective_date"),
        ("history_area_id", "area_id"),
        ("history_activity", "activity"),
        ("history_plant_id", "plant_id"),
    ):
        if filters.get(key):
            clauses.append(f"json_extract(event,'$.{column}')=?")
            params.append(filters[key])
    sql = "SELECT event FROM journal"
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    return [
        json.loads(row[0])
        for row in db.execute(
            sql + " ORDER BY seq DESC LIMIT 101 OFFSET ?", (*params, offset)
        )
    ]


def execute(repo, areas, today, actor, cmd=None, offset=0, filters=None):
    from .repository import ConflictError

    preview = bool(cmd and cmd.get("preview"))
    with repo.transaction() as db:
        if preview:
            db.execute("SAVEPOINT preview")
        revision = db.execute("SELECT value FROM care_revision").fetchone()[0]
        if cmd is not None:
            payload = json.dumps(cmd, sort_keys=True)
            if (
                len(payload) > 65536
                or str(UUID(cmd["request_id"])) != cmd["request_id"]
            ):
                raise ValueError("Invalid request")
            key = (actor, cmd["request_id"])
            prior = db.execute(
                "SELECT payload FROM requests WHERE actor=? AND request_id=?", key
            ).fetchone()
            if prior:
                if prior[0] != payload:
                    raise ConflictError
            else:
                if cmd["expected_revision"] != revision:
                    raise ConflictError
                _apply(db, cmd, actor, areas, today)
                db.execute("INSERT INTO requests VALUES(?,?,?)", (*key, payload))
                db.execute(
                    "DELETE FROM requests WHERE rowid <= (SELECT max(rowid)-2000 FROM requests)"
                )
                revision += 1
                db.execute("UPDATE care_revision SET value=?", (revision,))
        profiles, rooms, plants = _read(db)
        for plant in plants.values():
            plant["room"] = areas.get(plant["area_id"])
        events = _history(db, offset, filters or {})
        done = db.execute(
            "SELECT count(*) FROM journal JOIN plants ON journal.plant_id=plants.id WHERE archived_at IS NULL AND json_extract(event,'$.action')='complete' AND json_extract(event,'$.effective_date')=?",
            (today.isoformat(),),
        ).fetchone()[0]
        tasks = [
            _task(p, a, profiles, rooms, areas, today)
            for p in plants.values()
            for a in ACTIVITIES
        ]
        if preview:
            db.execute("ROLLBACK TO preview")
            db.execute("RELEASE preview")
            revision -= 1
    return dict(
        version=1,
        revision=revision,
        today=today.isoformat(),
        done=done,
        profiles=list(profiles.values()),
        plants=list(plants.values()),
        tasks=tasks,
        history=events[:100],
        more=len(events) > 100,
    )
