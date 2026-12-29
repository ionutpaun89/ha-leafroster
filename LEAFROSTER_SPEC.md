# LeafRoster — product and technical specification

**Status:** v0.1 draft for implementation and owner review  
**Repository:** [ionutpaun89/ha-leafroster](https://github.com/ionutpaun89/ha-leafroster)  
**Integration domain:** `leafroster`  
**Distribution:** Home Assistant custom integration through HACS  
**License:** MIT (owner-approved direction; include the license in the repository)  
**Tagline:** Open-source plant care for Home Assistant.

This specification consolidates the requirements agreed in the planning conversation. Requirements are normative unless specifically marked as a **proposed design decision** or **future scope**. This is a specification, not a claim that the integration has already been implemented.

## 1. Product vision

Build an original, local-first plant care manager for Home Assistant. Replace the owner's fragmented setup (manually generated dashboards, scripts and helpers) with one installable integration that owns the plant collection, care schedules, locations, activity history and photos.

LeafRoster must:
- Work entirely on the local Home Assistant instance; no account, cloud service, subscription or external runtime dependency is necessary.
- Be installed through HACS as a custom **integration**, not as a separate Supervisor app/add-on, standalone web server or separate VM.
- Provide a dedicated responsive frontend and full management from the UI; users must not have to edit YAML or install other custom integrations/cards.
- Integrate with native Home Assistant areas, sensors, entities, services and automations.
- Support independent care schedules for individual physical plants, reusable schedule profiles and bulk operations.
- Preserve the user's data and history across restarts, moves, schedule edits and integration upgrades.
- Provide original branding, UI, code and scheduling logic. Do not copy proprietary code, visual design, artwork, catalogs or schedules from existing plant products. Import only authorized user-owned data.
- Support English by default and Romanian translations. Keep user-entered names and text unchanged.

**Not in scope:** plant identification by photo, AI identification, external species catalog, automatically generated horticultural recommendations, weather-based/adaptive scheduling, hardware-controlled irrigation, cloud synchronization, subscription services. Environmental data is informative in the MVP; do not silently use it to change care intervals.

The initial development target is a real installation on the owner's existing Home Assistant OS VM, followed by a public-release-quality integration.

## 2. Functional requirements

### 2.1 Rooms and sites

LeafRoster uses Home Assistant Areas exclusively. Each room represents one existing HA Area and stores additional care settings.
- Stable internal ID and current display name from HA.
- Required unique HA Area ID. Never match by display name alone.
- Type: `indoor` / `outdoor`.
- Default light exposure: `sunny`, `partly_sunny`, `partly_shaded`, `shaded` (UI: Sunny, Partly sunny, Partly shaded, Shaded; Romanian equivalents).
- Temperature sensor entity (optional).
- Relative humidity sensor entity (optional).
- Misting enabled toggle (room-level gate).
- Optional description.

Show current environmental readings with units and availability. Unknown or unavailable entities are shown as such, never treated as zero. Sensors can be selected manually even if not assigned to the room's HA area. Select appropriate entity types/device classes and handle units.

Create, rename and delete Areas in HA. LeafRoster edits only care settings. Renames preserve associations. Flag deleted Areas as missing, preserve plants, photos and history, and allow reassignment to an existing Area.

No standalone rooms. Unassigned plants remain visible for reassignment.

### 2.2 Individual plants

The physical plant is the primary entity. Multiple specimens of the same species can have different schedules, pots, photos and locations. A plant has:
- Stable ID (UUID), not derived from its name, species, position or HA entity ID.
- User-chosen display name/label (e.g. "27"). Names may be duplicated.
- Common name, scientific name and optional cultivar/variety (manual free text). No species lookup is required.
- Current room/site, with inherited environmental settings.
- Light exposure override (optional); if unset, inherit the current room's default.
- Plant size (e.g. small/medium/large; optional measured height in cm may be added).
- Planting date (date actually planted, not the purchase date; optional if unknown).
- Optional pot diameter in cm, drainage (yes/no/unknown), pot material and substrate. Both material and substrate selectors offer predefined lists and allow adding reusable custom values. Preserve custom labels across locale changes and export/import. Use cm for all length measurements.
- Optional soil moisture sensor (HA entity).
- Cover photo and multiple dated photos for growth tracking.
- Notes, activity history and optional reusable care profile.
- Individual care schedule overrides.
- Archived state; archive rather than delete by default, with restoration possible.

Suggested display label: `27 · Dwarf Pineapple`, with scientific name below. Name changes, room moves and cultivar edits must not change the stored ID, photo associations, care history or automation identity.

A plant may have its own manual schedule without a profile. Moving a plant does not reset care dates. It immediately uses the target room's inherited light, temperature, humidity, indoor/outdoor classification and misting gate. A plant-specific light override remains in effect after a move.

### 2.3 Care schedule

Required activity types:

| Key | English label | Romanian label | Scheduling |
|---|---|---|---|
| watering | Watering | Udare | Recurring days + active months |
| fertilizing | Fertilizing | Fertilizare | Recurring days + active months |
| misting | Misting | Pulverizare | Recurring days + active months + room gate |
| cleaning | Leaf cleaning | Curățare frunze | Recurring days; same seasonal model may be used |
| repotting | Repotting | Schimbare ghiveci | Calendar months or years + allowed months, fixed date or disabled |

Each individual plant has an independent schedule and independently recorded completion dates. Watering, fertilizing and misting can have different intervals in different months of the year. For example (illustrative, not plant advice): watering 14 days in March–September and 30 days October–February; fertilizing 30 days March–September and disabled otherwise.

The model must support ranges crossing the year boundary (October–February), inactive months, different intervals per activity, and all-year intervals. Users can change schedules when seasons change or define the seasonal rules in advance.

Repotting is independent of planting date. Allow recurring intervals in months or years with one or more permitted months, an explicit one-off date, or no schedule. Profiles may share recurring rules only.

### 2.4 Reusable Care Profiles

A Care Profile is a named, user-created schedule template (e.g. Yucca — Indoor), independent of species identity. Several plants can use one profile.

- Profiles contain default activity schedules, including seasonal periods.
- A plant may inherit a profile or create its own schedules.
- A plant may override any individual activity while inheriting other activities.
- Updating a profile affects only inherited settings, not plant overrides or recorded care events.
- Provide an explicit "reset to profile" operation per activity.
- Applying a profile in bulk is supported. Preserve overrides by default; clearing them requires an explicit option and preview.
- Changes must not silently reset history, last-completed dates or plant identities.
- Before deleting a profile used by plants, require reassignment or conversion of the current effective schedules to independent plant overrides.

Profiles are optional and user-defined. Do not ship unvalidated species-specific care advice as factual defaults.

### 2.5 Room-level misting gate

**Important user requirement:** misting is only scheduled as an actionable task if the plant's current room has misting enabled.

Effective misting eligibility = plant's effective misting rule is active AND room-level misting is ON AND plant is not archived.

Example:
- Bedroom: misting ON -> display applicable misting tasks.
- Terrace: misting OFF -> do not count, notify or offer scheduled misting for plants there.
- Move several plants from Bedroom to Terrace -> misting becomes suppressed, history remains.
- Move back -> re-evaluate the schedule from actual history.

A room toggle is an administrative gate, not a completed care event and not an overwrite of the plant's own misting interval. A room with misting OFF must not generate today's tasks, overdue count or notifications for that activity. No automatic physical misting hardware control is requested.

Misting defaults to **OFF** for every newly discovered Area. A plant with no room or a missing Area also has automatic misting suppressed. Turning the gate back ON can surface one overdue task if its due date has passed; never generate a backlog of one task per missed interval. An explicit unscheduled/manual care log, if implemented, is separate from completing a scheduled task and does not misrepresent the room gate.

### 2.6 Tasks and history

Users can:
- See all tasks due today, overdue and upcoming, with filters by room, plant, activity and status.
- Mark an activity performed now or at an earlier actual date.
- Postpone by a positive whole number of days and preview the shifted schedule for that plant and activity.
- Skip the current occurrence and advance the schedule as for Done, recording a skip separately from actual care.
- View the next date and last actual completion of each activity on the plant's details.
- Review a plant journal, and a collection-wide history by date, plant, room and activity.
- Attach dated photos and observations to a plant's timeline.

No recurring activity may accumulate multiple outstanding occurrences. A task left due will remain overdue until completed, postponed, skipped, disabled/suppressed or rescheduled by a deliberate schedule change.

Show a distinction between "no tasks due" and "cannot determine schedule" (missing anchor, unavailable data, etc.). Do not silently interpret unknown dates as completed or healthy.

### 2.7 Bulk operations

Multiple select from the filtered collection or task list. Support select-all scoped to the current filtered results, with an explicit count and clear selection state.

Required actions:
- Mark selected plants/tasks watered, fertilized, misted, cleaned or repotted.
- Postpone selected tasks.
- Move selected plants to another room/site (**mandatory**).
- Assign a care profile.
- Change care intervals or active months.
- Archive selected plants.

Show a summary or confirmation for multi-plant changes, especially room moves and schedule/profile replacements. A bulk move must be equivalent to individual moves, retaining all activity and photo history. A bulk completion acts once per distinct plant/activity; no duplicate care events. Invalid selections must be reported rather than silently ignored.

**Proposed design:** configuration-changing bulk operations are all-or-nothing after validation; care task operations are also atomic in the MVP for predictable results. A mixed eligible/suppressed selection should be previewed, then let the user explicitly remove ineligible tasks before applying. An API request with invalid items changes nothing and identifies the failing items. Implement idempotency for retries.

### 2.8 User interface

Provide a dedicated Home Assistant sidebar panel branded LeafRoster, rather than a dashboard users must hand-configure. Responsive desktop and phone layouts; HA light/dark theme variables; keyboard navigation and readable contrast. Do not reproduce an existing commercial UI.

**Selected visual direction from 0.2.0 — Fresh & Playful.** Use rounded cards, expressive line icons, botanical illustrations and full-color photography. Start with a mobile-first searchable Plants grid and Area filters. Use daily progress and room-grouped actions on Today when scheduling is available.

[Romanian mobile concept — Today and Plants](docs/design/fresh-playful.png). [Dark mode](docs/design/fresh-playful-dark.png) · [Logo and mascot](docs/design/identity.svg). Use the two-leaf check symbol alone at 24 px and the LeafRoster wordmark at larger sizes. Use the SVGs in frontend/src/assets. All imagery and data here are illustrative.

Light palette: warm background `#FAFBF8`, leaf green `#4CAF73`, mint `#DDF5E5` for selections and progress, sky `#DCEEFF` for watering, peach `#FFE1CF` for fertilizing, lavender `#E8E2FA` for misting. Pair color with icons and labels. Adapt to HA themes with accessible foreground contrast.

Dark palette: pine `#101915`, surface `#1B2923`, text `#FFFAEF`, mint actions `#9DF7AB`, coral overdue `#FF8178`. Retain full-color plant photos.

Leafy, the terracotta mascot, reflects today's progress. Show concerned for actionable overdue tasks first, then celebrate for a completed nonempty day, happy for partial progress, sleepy before starting. Omit the mascot on empty or unknown days. Keep status text accessible independently.

Primary sections:
1. **Today:** due/overdue summary by type, actionable list grouped by room, photographs or thumbnails, quick complete and postpone actions, bulk selection, explicit empty and error states.
2. **Plants:** searchable/filterable collection with name, species, room, cover image, next activity and quick actions; plant detail/edit page, schedules, potting details, dated history and gallery.
3. **Rooms:** site list, environmental readings, default light, room misting toggle, plant count, room details and multi-plant moves.
4. **Calendar:** future scheduled dates and current overdue occurrences, navigation by date, room/activity filters. Clearly distinguish projections from guaranteed future tasks. Show seasonal boundaries, interval changes and inactive periods in both the schedule editor and calendar.
5. **Care Profiles:** create/edit/assign templates, seasonal intervals, overrides and preview affected plants.
6. **History:** collection-wide searchable care log and observations.
7. **Settings:** integration settings, migration, import/export, diagnostic information and version details.

UI should clearly indicate inherited/overridden values, disabled/suppressed actions, validation errors and conflicts from concurrent edits. No hardcoded plant count, plant collection, personal room names, local entity IDs or user credentials.

### 2.9 Home Assistant integration and automations

Expose useful native HA entities and actions without requiring manually defined helpers:
- Global counts for due today, overdue, total actionable tasks and activity-specific counts.
- Per-plant sensors with next care date and optional last activity date, and binary sensors indicating actionable due state.
- Per-plant native buttons for completing applicable activities, plus actions/services usable from automations (e.g. bulk move, mark care, snooze).
- Room misting switch (optional native exposure; room setting must always be editable in the LeafRoster panel).
- Optional aggregate task list entity to be evaluated; do not require a separate UI or duplicate system of record.
- Expose due/overdue changes and completion events in a documented way so HA can send notifications (including mobile app push) without vendor dependencies.
- 1.2.0 · Settings → Notifications offers shared HA targets, weekdays, activity filters and a test action. Default OFF. Summarize due and overdue work at 09:00 local by default. Optionally recheck outstanding work in the evening and announce repotting 7/14/30 days ahead in the daily summary. Skip empty summaries.
- Example automation for daily reminder at a user-selected time (existing owner workflow: 08:00 local), only if at least one actionable task is due. No hardcoded notification recipient or service; user selects theirs.
- Notifications must include actionable due tasks only, never suppressed misting, archived plants or disabled activities.

Stable suggested unique ID for an individual entity: `<plant UUID>:<activity>:<role>`. Generate readable suggested entity IDs such as `sensor.leafroster_27_watering_next`; collisions are resolved by HA, and actual entity IDs are discovered rather than guessed. Changing label or room must not recreate entities or break automations. Use the HA entity registry and stable device identifiers. A plant can be represented as a virtual device; evaluate growth in entity count and enable diagnostic/optional entities selectively.

## 3. Data model

Implementation should start with typed Python models and JSON-serializable persistence. The following is the logical model, not an already implemented schema. Use dates as ISO 8601 `YYYY-MM-DD`, timestamps in UTC, immutable UUID strings for internal identity, and an integer revision for optimistic concurrency.

| Model | Fields / notes |
|---|---|
| Room | id, revision, name (from HA), unique ha_area_id, type, default_light, temperature_entity_id, humidity_entity_id, misting_enabled, notes |
| Plant | id, revision, name, common_name, scientific_name, cultivar, room_id, light_override (nullable), plant_size, height_cm (optional), planting_date (nullable), pot, optional soil_moisture_entity_id, care_profile_id, activity_overrides map, cover_photo_id, notes, archived_at, created_at, updated_at |
| Pot | type/material (enum or custom label), diameter_cm (nullable positive number), has_drainage (true/false/null), soil_type (enum or custom label) |
| CareProfile | id, revision, name, description, rules map keyed by recurring activity, created_at, updated_at |
| RecurringRule | enabled, seasons: list of disjoint SeasonalRule records |
| SeasonalRule | active months 1–12 (no overlaps), interval_days positive integer; UI accepts month ranges including wrap-around and normalizes to disjoint month sets |
| RepotRule | enabled with either next_date (nullable) or interval_months (1–1200) and allowed_months (distinct months 1–12). First due date belongs to individual care state |
| CareState | plant_id, activity, last_completed_at (nullable), first_due_date (nullable), next_date_override (nullable), snooze_until (nullable), last_skip_effective_date (nullable), revision |
| CareEvent | id, plant_id, activity (if applicable), event_kind, effective_at, recorded_at, optional actor HA user ID, source, room_id/name snapshot, notes, occurrence ID, request ID |
| Photo | id, plant_id, original display name (sanitized), stored key (generated), MIME type, size_bytes, checksum, created_at, captured_at or date, optional caption |
| Settings | schema_version, display/notification preferences, scheduling timezone policy and migration metadata |

No separate verified plant-species taxonomy is required. Species text is stored on the individual plant. A future catalog can use a separate reference entity if needed.

A profile contains schedule rules only, never per-plant dates or journal entries. A plant override replaces the entire activity rule (including seasons) rather than merging intervals month-by-month. An explicitly disabled override differs from absent override (inherit). Repotting date is per plant; profiles may not set a shared repotting appointment.

Core relationships:
- Room 1:N Plant; unassigned plants allowed.
- Profile 1:N Plant; optional association.
- Plant 1:N CareState (one record per activity), CareEvent and Photo.
- CareEvent room snapshot preserves location at event time after moves.
- Derived Tasks/TaskOccurrence are views, not a second persisted schedule system. Persist only necessary cycle/snooze/skip state and event history.

Recommended default validation (owner review): nonblank names, bounded strings, interval_days 1–730, valid calendar dates, distinct/valid months, no overlapping seasonal rules for an activity, positive physical measurements. Define error messages and test boundary conditions. Date and sensor validation must work on the server irrespective of UI input.

## 4. Scheduling semantics

Use actual care dates, seasonal rules and individual plant state. The examples below define expected behavior for seasonal transitions, Skip and Postpone.

### 4.1 Time model and normal calculation

- Use HA's configured time zone for local "today", due dates and calendar-day arithmetic. Convert completion UTC timestamps to local dates. Do not assume 24 hours per day across DST.
- Derive the effective rule from an explicit plant override, otherwise the profile, otherwise unconfigured.
- For a recurring rule, each calendar month has one positive interval or is inactive. When a rule has no active months, treat it as disabled.
- Use the local effective date of the latest Done or Skip as the cycle anchor. Keep the last actual completion separately.
- Choose the earliest eligible date on or after anchor + 1 day for which the candidate month's positive interval has elapsed since the anchor. Scan at most one year plus the max valid interval (or use an equivalent optimized algorithm). Candidate days in inactive months are ineligible.
- If there is no anchor, use an explicitly configured first due date, roll forward to the next active date, or state unconfigured when missing. Do not infer completion from purchase/planting date.
- A migrated exact next date can be an override for the current actionable occurrence. Respect active months, room eligibility and snoozes. Clear that override on completion/skip or an explicit reschedule, not on unrelated plant edits.
- Past dates may be due/overdue. The task only becomes actionable when the activity is eligible today; an inactive season suppresses outstanding tasks until a new active season. A previously overdue date in an inactive period must be normalized to the first eligible day of the current season (not count a skipped winter backlog).
- A rule edit recalculates the date using the recorded anchor, clears a conflicting manual next date only if the user confirms the new schedule, and previews changes. Shorter intervals can immediately make an activity overdue. History is untouched.
- Room misting gate affects visibility/actionability, not the recurrence anchor. On re-enable expose at most one task, overdue if the relevant eligible due date is already past.

### 4.2 Task statuses

Use independent schedule/eligibility and timing states, or an equivalent composite representation:
- unconfigured: no valid effective rule/date/anchor.
- disabled: explicitly disabled.
- inactive_season: configured but not active today.
- suppressed: room gate off, no misting room, or archived plant (reason provided).
- upcoming: eligible and actionable date > today.
- due_today: eligible and actionable date == today.
- overdue: eligible and actionable date < today.

No disabled, inactive, suppressed or unconfigured tasks enter due/overdue notification counts. Calendar can show the next eligible projected date after a seasonal pause. A future date is not a reason to warn about unavailable temperature/humidity sensors; these sensors are informational only.

### 4.3 Complete, postpone, skip and repot

- Complete: append exactly one event with effective and record timestamps; update last-completed anchor, clear occurrence override/snooze/skip state and calculate from the actual completion date. Do not assume its previous planned date was the real date. Early completion is allowed; confirmation may be appropriate.
- Backdated completion: validate against future effective dates and existing history. For a first version, reject backdated completion before the latest live completion unless importing/migrating data; editing historical events requires explicit correction semantics. Preserve the authoritative most recent real completion.
- Postpone: add the requested positive integer number of calendar days to the current effective due date, rolling forward to the next active day if necessary. Persist the shifted date in snooze_until and record the change. Recompute all subsequent projections from that date using seasonal rules. Preserve the last actual completion, configured intervals and other activities. A later Done or Skip anchors the next cycle to its effective date.
- Skip: close the occurrence and advance the cycle exactly as Done on the same effective date would. Record one skip event, clear the current override and postponement, and preserve the last real completion. Skipping a one-off repot clears its next date.
- Repot: clear a fixed date after completion or skip. For recurrence, add calendar months from the actual completion or skip date, clamping to month end. Roll forward to the first day of the next allowed month when outside the window. Apply the same window to the first or postponed date. Hide inactive occurrences until the next permitted month.
- Archive: suppress all tasks; retain data. Restore recalculates from actual history and current configuration.

Any undo/correction feature must update the derived anchor consistently using audit history. If full undo is deferred, expose explicit confirmation and report the limitation; do not silently delete events.

### 4.4 Example regression cases

All dates are invented test fixtures, not care advice.

| Scenario | Expected result |
|---|---|
| Last watered Dec 14; 32-day all-year interval | Jan 15 due |
| Actual watering on Jan 17 instead of due Jan 15, 32-day interval | Feb 18 next |
| A 3-day misting rule due Dec 30; room misting OFF | No actionable task/count/notification |
| Same plant moved into mist-enabled room Dec 31 | One overdue task, original care history intact |
| Fertilization inactive Oct–Feb; last activity in September | No winter tasks; first qualifying active spring date |
| A rule with March–September and October–February periods | 12 distinct months after normalization |
| Watered Sep 28, 7 days Mar–Sep and 14 days Oct–Feb | Oct 12 due, interval change visible in calendar |
| Weekly watering due Jun 1, Skip on Jun 1 | Jun 8 and Jun 15 projected, last real watering unchanged |
| Weekly watering due Jun 1, postpone by 2 days | Jun 3 due, Jun 10 and Jun 17 projected, other activities and last completion unchanged |
| Inherited rules edited; one plant overrides watering | Only inherited watering changes |
| Fixed repot completed | History updated, fixed date cleared |
| Repot every 24 months, March–May only, last done Sep 10, 2024 | Mar 1, 2027 due |
| Unknown first date and last completion | Unconfigured, not due today |
| Duplicate request ID or concurrent identical task action | Exactly one accepted mutation/event |
| Restart during midnight/DST change | Same correct schedule for given local date |

Calendar future projection can simulate completions at their planned dates for eligible recurring activities, label as projection and recompute after real completions. Never persist simulated events. Bound calendar query range and number of projections.

## 5. Architecture

Use a modular monolith in HA. Python backend and TypeScript/Lit frontend, with one backend source of truth.

```text
Home Assistant frontend / Companion App
  LeafRoster custom sidebar panel (Lit + TypeScript)
            | authenticated HA WebSocket commands/subscriptions
            v
  API validation + authorization
            |
  LeafRoster application services / coordinator
            |-------------------|
  Domain models + scheduler     HA adapters (areas, states, entities, actions)
            |
  Versioned persistent storage + authenticated local photo storage
            |
  Backups / authorized migration / import-export
```

- Backend is authoritative; frontend does not recalculate business scheduling rules. Keep scheduling pure and testable without HA.
- First select and document a tested minimum Home Assistant version and Python/Node versions from the actual target installation/current official docs; do not invent compatibility.
- One instance/config entry by default, created through a config flow. Store settings and collection in a dedicated versioned SQLite database. Use stable IDs and migration steps. Avoid coupling to private internal HA storage formats.
- Evaluate the native HA panel registration mechanism against the supported HA version. Register the sidebar panel once per setup; clean up on unload. Use HA's authenticated frontend context (`hass`), no separate credentials.
- Static frontend bundle is released inside the custom component, independently of Node tooling at runtime; do not load remote JS/CSS/CDNs.
- Persist through a serialized async write path (lock, revision validation, persist, publish update); do not expose mutable store internals. Handle failed saves honestly and preserve previous valid data. After restart recompute derived tasks; do not depend on a timer that was running before shutdown.
- Reevaluate on startup, local date boundaries, config/calendar changes, bulk move, profile update, and care actions. Recalculate affected entities/tasks, notify subscriptions only after committed state changes. Environmental sensor updates do not alter intervals.
- Do not block the HA event loop with filesystem I/O, image manipulation or expensive import processing. Bound work; use HA-supported executor helpers where needed.
- Use Python sqlite3 in executor jobs with serialized access, transactions and explicit schema migrations. Keep the database separate from HA Recorder. Store photos as private files with metadata in SQLite. Use a consistent snapshot for backup and test restoration.
- No mandatory external runtime packages beyond HA runtime and explicitly justified build/runtime dependencies; review licenses and pin versions as appropriate.

### Suggested repository layout

```text
ha-leafroster/
  README.md
  LICENSE
  AGENTS.md
  docs/
    LEAFROSTER_SPEC.md
    # later: architecture, ADRs, installation, migration, API
  hacs.json
  custom_components/
    leafroster/
      __init__.py
      manifest.json
      config_flow.py
      const.py
      models.py
      scheduler.py
      repository.py
      coordinator.py
      websocket.py
      services.yaml
      sensor.py
      binary_sensor.py
      button.py
      switch.py
      panel.py
      media.py
      translations/
        en.json
        ro.json
      frontend/           # built release assets
  frontend/
    package.json
    src/
      components/
      views/
      api/
      i18n/
    tests/
  tests/
    unit/
    integration/
  .github/workflows/
    # CI, validation, releases
```

Structure is a proposal, not a requirement to create empty modules immediately. Expand in working vertical slices. Keep `hacs.json` and manifest metadata valid for HACS; use package version from release tags and verify installed files include the frontend bundle.

## 6. API contract (proposed)

Use HA WebSocket API command namespace `leafroster/...`. Schema definitions and authorization are server-side. Do not require long-lived user tokens in a custom frontend. API version 1 for LeafRoster-specific payloads. Validate IDs, field names, enum values, date bounds, references, request size, concurrency revisions and pagination.

| Command | Purpose |
|---|---|
| leafroster/get_state | Obtain settings, collection summary and revisions; support bounded payload |
| leafroster/rooms/list, update | List HA Areas and update LeafRoster care settings only |
| leafroster/plants/list, get, create, update, archive, restore | CRUD, filtering, pagination |
| leafroster/plants/move | Move one or many plants to target room |
| leafroster/profiles/list, create, update, delete | Profile CRUD and references |
| leafroster/tasks/list | Filter actionable, upcoming, suppressed or unconfigured tasks |
| leafroster/tasks/complete, postpone, skip | Apply to explicit task selection/occurrences. Postpone requires positive integer days |
| leafroster/bulk/preview, apply | Validate and preview bulk profile, room, schedule, archive and care actions |
| leafroster/calendar/list | Projected occurrences for bounded date range |
| leafroster/history/list | Paginated care events and notes |
| leafroster/photos/list, get, upload, set_cover, delete | Metadata operations; authenticated media transport |
| leafroster/import/preview, apply | Preview and import a local LeafRoster file |
| leafroster/export | Create portable export with version; authenticate download |
| leafroster/subscribe | Send change notifications/revisions after committed mutations |

Operation names and request/response shapes must be finalized from code and documented. Example mutation payload (in addition to HA message ID):
```json
{
  "type": "leafroster/plants/move",
  "plant_ids": ["id-a", "id-b"],
  "room_id": "id-bedroom",
  "expected_revisions": {"id-a": 4, "id-b": 8},
  "request_id": "client-generated-uuid"
}
```
Real IDs must be UUIDs. Response uses HA success/error envelopes, with committed revisions, changed IDs and actionable validation errors. Reject stale revisions with a conflict; client refreshes/asks user instead of silently overwriting. Deduplicate request_id per operation/principal, validate repeated request payloads and store an appropriate bounded idempotency record so retransmission does not duplicate care events. Duplicate occurrences must also be rejected transactionally even when request IDs differ.

V1 uses one shared collection. All authenticated HA users see the same data and have the same LeafRoster functionality, including configuration, photos, bulk actions and import/export. No LeafRoster roles or room restrictions. Enforce HA authentication on the server and respect native HA permissions. Test automation contexts separately.

Use native HA actions/services for automation: `leafroster.mark_care_done`, `leafroster.postpone_care`, `leafroster.move_plants` and other justified actions. Their implementation delegates to the same validated application services as WebSocket commands/buttons. Integration state updates are consistent across all interfaces. Event and service names are draft, not current available HA services.

## 7. Data safety and migration

### 7.1 Storage and photos
- Store logical data persistently using schema versioning and migration tests. Never store private user data in the public Git repository or bundle it into release assets.
- Save images locally outside the public HA `www` path. All photo reads/writes require authorization, including thumbnail access. Use an authenticated HTTP/media mechanism compatible with the HA frontend and Companion App; frontend may use authenticated fetch/blob URLs rather than placing raw access tokens in image URLs.
- Limit dimensions, file bytes and upload counts; validate actual decoded image format (JPEG/PNG/WebP), avoid SVG/active files, prevent path traversal and decompression bombs, use generated storage keys, safe atomic files, safe metadata handling and cleanup. Strip sensitive EXIF as appropriate and document policy. Never expose absolute filesystem paths or bearer tokens in links, logs or diagnostic exports.
- Preserve original color photographs; do not apply grayscale filters based on task state.
- Ensure backups include integration data and user photos; verify restore on the supported HA environment. Export must be portable and independent of HA entity registry IDs wherever feasible, or provide a relink step.
- Archive by default. Permanent deletion, if added, requires explicit confirmation. No destructive changes to existing HA configuration during import.

### 7.2 Portable LeafRoster files

Support only explicit import of versioned LeafRoster files selected by the user. No external plant account discovery, API access or automatic ingestion from other integrations. Preview counts, duplicates, unknown Areas, validation warnings and missing information before applying. Preserve known dates, identity, profiles, photos and history. Re-importing the same file must not create duplicates. Preserve existing HA configuration and avoid private data in tests, documentation and logs.

Exports: versioned JSON plus optional photo archive; validate zip paths, sizes, duplicate IDs and reference integrity. Import is explicit, previewable, idempotent and safe by default; LeafRoster requires no direct third-party API access.

## 8. Testing and quality

Start with tests around models, date arithmetic and state transitions; use pytest and suitable HA integration test utilities, and TypeScript/Vitest for frontend logic. Add browser/E2E smoke tests when panel is functional. CI should run type checks, linting, tests, frontend build and HACS/HA validation compatible with chosen versions.

Required cases: seasonal wrap-around, disabled months, mixed intervals, leap year and DST, today vs overdue, unknown completion, individual override, profile propagation, move with inherited light and misting toggles, Area rename/deletion, new Area misting OFF, custom material/substrate roundtrip, cm measurements, equal access for authenticated users, missing fields and duplicate imports, unavailable sensor, archive/restore, skip/snooze, backdated completion, one-off repotting, duplicate mutations, concurrent edits, persistence/reload, storage migrations, malformed payloads, authorization and photo access, path/size validation, dry-run/import/export roundtrip, UI mobile/dark/light/locale. Ensure daily summary and per-plant entities agree with backend task state. Home Assistant manual smoke test must be done before claiming ready for owner installation.

Release policy: semantic versions, changelog, tagged releases, install/update instructions, explicit rollback/backup instructions for schema changes. HACS custom repository installation first; HACS default catalog submission only after readiness and requirements review. Do not claim compatibility with HA versions not actually tested.

## 9. Milestones

| Version target | Scope / exit condition |
|---|---|
| 0.1.0 | Repo scaffold, MIT license, CI, valid HA integration manifest/config flow, versioned storage, typed models, basic API; installs and unloads on tested HA |
| 0.2.0 | Rooms, plant CRUD, potting/notes/light inheritance, photo storage and usable original panel |
| 0.3.0 | Scheduler, all 5 care types, seasonal rules, care profiles/overrides, room misting gate, history persistence |
| 0.4.0 | Today, Plants, Rooms, Profiles, Calendar, History, bulk actions including room move; responsive English/Romanian UI |
| 0.5.0 | Native entities/actions, notification integration and examples, reliable restart/date-boundary behavior |
| 0.6.0 | Versioned local file transfer, dry-run and roundtrip verification, backup/restore checks |
| 1.0.0 | Security and compatibility review, test coverage, installation/migration docs and stable release |

Milestones are implementation targets, not a promise of shipped functionality. Prefer small reviewable pull requests, each with tests and a clear acceptance condition. Keep a working build at every merge, avoid giant scaffolds without features, and prioritize a complete end-to-end slice above cosmetic polish.

## 10. Open decisions and verification

- Minimum supported HA version and test environment (TBD). Verify the target installation and panel registration approach.


- Brand clearance remains preliminary: LeafRoster had no exact matches in the web searches and direct WIPO searches conducted during planning, but EUIPO TMview could not be completed. Do not assert trademark clearance; complete any needed checks before public launch.

## 11. Guidance for the next Codex session

Open the local repository, read this file completely, inspect existing files and Git status, verify current HA/HACS development guidance, and propose the first vertical slice (0.1.0) with a short implementation plan. Preserve existing repository changes. Develop locally using the configured Git/SSH environment, run tests and report observed results. Do not publish, push changes or modify the user's live HA instance without explicit approval for that action. Do not access or commit credentials, personal configuration files or existing plant photos.

Start with the product spec committed as documentation, then develop incrementally. Record decisions requiring owner input as architectural decision records (ADRs). Do not implement plant identification or unrequested AI.

Official reference pages (check current content and actual supported HA versions during implementation):
- [Home Assistant integration manifest](https://developers.home-assistant.io/docs/creating_integration_manifest/)
- [Home Assistant config flow](https://developers.home-assistant.io/docs/config_entries_config_flow_handler/)
- [Home Assistant custom panels](https://developers.home-assistant.io/docs/frontend/custom-ui/creating-custom-panels/)
- [Home Assistant WebSocket API](https://developers.home-assistant.io/docs/api/websocket/)
- [HACS integration publishing requirements](https://www.hacs.xyz/docs/publish/integration/)
