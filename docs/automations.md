# Home Assistant automations

LeafRoster updates counts after committed changes, on load, at local midnight and when Areas or the HA time zone change. Counts refer to activities, so two tasks on one plant count twice. Suppressed misting, archived plants, disabled rules and inactive seasons never count.

## Built-in reminders

Open **LeafRoster → Settings → Notifications**. All users share these settings. Delivery starts disabled, with no recipients, all activities and all weekdays selected. Select one or more installed HA notify entities, named notify services (including configured mobile phones, Telegram or email) or the persistent HA inbox. Send test notification uses the current selections immediately without saving or enabling the schedule.

The daily summary (09:00 by default) groups due and overdue care by activity. A separate optional evening check (19:00 by default) only includes outstanding care. Empty summaries are skipped. Repotting can trigger one early notice in the daily summary exactly 7, 14 or 30 calendar days ahead, even when the allowed season has yet to start. Only selected weekdays apply. A missed slot while HA is offline is skipped. Each slot is attempted once per local date. Failed destinations are logged independently.

Messages use the HA installation language (Romanian or English) and time zone. Companion App push and HA inbox links open Care. Other providers receive the Care address in the message using the configured external or internal HA URL when available. Link handling depends on the client. Settings stay in the HA config entry and are excluded from plant exports.

## Optional automation

Avoid enabling both this automation and built-in reminders for the same recipient unless you want two summaries.

Replace the example notification action with your own and choose a local time. Verify entity IDs under Developer Tools → States, because Home Assistant may rename them.

```yaml
alias: LeafRoster daily care
triggers:
  - trigger: time
    at: "08:00:00"
conditions:
  - condition: numeric_state
    entity_id: sensor.leafroster_actionable
    above: 0
actions:
  - action: notify.mobile_app_your_phone
    data:
      title: LeafRoster
      message: >-
        Due today {{ states('sensor.leafroster_due_today') }},
        overdue {{ states('sensor.leafroster_overdue') }}.
```

## Actions and events

Find the specimen UUID in the `plant_id` attribute of a scheduled plant's next-date sensor. The sensor also exposes its last completion and current status. Each configured activity has a due binary sensor and a completion button available when actionable. IDs survive renames and moves. Activity counts use names like `sensor.leafroster_watering_due`.

- `leafroster.mark_care_done` takes `plant_ids` (list of UUIDs) and `activity` (watering, fertilizing, misting, cleaning or repotting). Only due or overdue occurrences qualify.
- `leafroster.postpone_care` takes the same fields plus `days` from 1 to 730. Choose enough days to reach today or later.
- `leafroster.move_plants` takes `plant_ids` and an existing HA `area_id`.

Use 1 to 250 distinct plants. An invalid selection cancels the entire operation.

Listen for `leafroster_due_changed` to receive `due_today`, `overdue` and `actionable` counts when the set of due tasks or their timing status changes. `leafroster_care_completed` carries the journal event `id`, `plant_id`, `activity`, `effective_date` and `area_id`. Startup and historical imports do not replay completions.
