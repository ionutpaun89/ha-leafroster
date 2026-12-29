"""Calendar-day recurrence. All dates are local to the HA installation."""

from calendar import monthrange
from datetime import date, timedelta

ACTIVITIES = ("watering", "fertilizing", "misting", "cleaning", "repotting")
DAY = timedelta(days=1)


def parse(value):
    day = date.fromisoformat(value)
    if day.isoformat() != value or not 1 < day.year < 9997:
        raise ValueError("Invalid calendar date")
    return day


def validate_rule(activity, rule):
    repot = activity == "repotting"
    if repot and isinstance(rule, dict) and "interval_months" in rule:
        n = rule["interval_months"]
        months = rule.get("allowed_months")
        if (
            set(rule) != {"enabled", "interval_months", "allowed_months"}
            or type(rule["enabled"]) is not bool
            or type(n) is not int
            or not 1 <= n <= 1200
            or not isinstance(months, list)
            or not 1 <= len(months) <= 12
            or any(type(m) is not int or not 1 <= m <= 12 for m in months)
            or len(set(months)) != len(months)
        ):
            raise ValueError("Invalid repotting period")
        return
    if (
        activity not in ACTIVITIES
        or not isinstance(rule, dict)
        or set(rule) != {"enabled", "next_date" if repot else "intervals"}
        or type(rule["enabled"]) is not bool
    ):
        raise ValueError("Invalid schedule")
    if repot:
        if rule["next_date"] is not None:
            parse(rule["next_date"])
    else:
        values = rule["intervals"]
        if (
            not isinstance(values, list)
            or len(values) != 12
            or any(type(v) is not int or not 0 <= v <= 730 for v in values)
        ):
            raise ValueError("Use 12 monthly intervals from 0 to 730")


def _months(rule):
    if "interval_months" in rule:
        return [i in rule["allowed_months"] for i in range(1, 13)]
    return rule.get("intervals")


def _add_months(day, months):
    year, idx = divmod(day.year * 12 + day.month - 1 + months, 12)
    return date(year, idx + 1, min(day.day, monthrange(year, idx + 1)[1]))


def eligible(start, intervals, anchor=None):
    """Jump between months until the current month's interval is satisfied."""
    for _ in range(40):
        days = intervals[start.month - 1]
        if days:
            candidate = max(start, anchor + DAY * days) if anchor else start
            if (candidate.year, candidate.month) == (start.year, start.month):
                return candidate
        start = date(start.year + int(start.month == 12), start.month % 12 + 1, 1)
    raise ValueError("No active month")


def evaluate(rule, state, today, *, suppressed=False):
    if suppressed:
        return {"status": "suppressed", "due_date": None}
    if not rule:
        return {"status": "unconfigured", "due_date": None}
    intervals = _months(rule)
    if not rule["enabled"] or (intervals is not None and not any(intervals)):
        return {"status": "disabled", "due_date": None}
    anchor = state.get("last_skip_effective_date") or state.get("last_completed_date")
    fixed = state.get("snooze_until") or state.get("next_date_override")
    if state.get("preserved_date") and not state.get("snooze_until"):
        # A single occurrence explicitly kept during profile migration can fall in a paused month.
        day = parse(state["preserved_date"])
    elif intervals is None:
        due = fixed or rule["next_date"]
        if not due:
            return {"status": "unconfigured", "due_date": None}
        day = parse(due)
    else:
        if fixed or (not anchor and state.get("first_due_date")):
            day = eligible(parse(fixed or state["first_due_date"]), intervals)
        elif anchor and "interval_months" in rule:
            day = eligible(
                _add_months(parse(anchor), rule["interval_months"]), intervals
            )
        elif anchor:
            day = eligible(parse(anchor) + DAY, intervals, parse(anchor))
        else:
            return {"status": "unconfigured", "due_date": None}
        if not all(intervals):
            # Discard backlog before the latest inactive month.
            start = today.replace(day=1)
            while intervals[(start - DAY).month - 1]:
                start = (start - DAY).replace(day=1)
            if day < start:
                day = eligible(start, intervals)
            if not intervals[today.month - 1]:
                return {
                    "status": "inactive_season",
                    "due_date": eligible(max(day, today), intervals).isoformat(),
                }
    return {
        "status": "overdue"
        if day < today
        else "due_today"
        if day == today
        else "upcoming",
        "due_date": day.isoformat(),
    }


def advance(rule, state, today, action, *, days=None, effective_date=None):
    task = evaluate(rule, state, today)
    if task["status"] not in ("due_today", "overdue", "upcoming") and not (
        action == "complete"
        and task["status"] == "unconfigured"
        and rule
        and _months(rule)
        and _months(rule)[today.month - 1]
    ):
        raise ValueError("Activity unavailable")
    if action == "postpone":
        if type(days) is not int or not 1 <= days <= 730:
            raise ValueError("Choose 1–730 days")
        day = parse(task["due_date"]) + days * DAY
        if _months(rule):
            day = eligible(day, _months(rule))
        if day < today:
            raise ValueError("Choose enough days to reach today or later")
        return {**state, "snooze_until": day.isoformat()}
    if action not in ("complete", "skip"):
        raise ValueError("Unknown action")
    day = parse(effective_date) if effective_date else today
    if day > today or any(
        state.get(k) and day < parse(state[k])
        for k in ("last_completed_date", "last_skip_effective_date")
    ):
        raise ValueError("Invalid care date")
    result = {"last_completed_date": state.get("last_completed_date")}
    result[
        "last_completed_date" if action == "complete" else "last_skip_effective_date"
    ] = day.isoformat()
    return result


def project(rule, state, today, count=3):
    dates = []
    for _ in range(count):
        due = evaluate(rule, state, today)["due_date"]
        if not due:
            break
        dates.append(due)
        if "next_date" in rule or int(due[:4]) >= 9994:
            break
        if (
            "interval_months" in rule
            and int(due[:4]) + (rule["interval_months"] + 11) // 12 >= 9995
        ):
            break
        state = {"last_completed_date": due}
        today = parse(due)
    return dates
