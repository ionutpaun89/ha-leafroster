# LeafRoster

> [!WARNING]
> **Work in progress — use at your own risk.**
> LeafRoster is in beta. Bugs and breaking changes may affect your plant data or reminders.
> Back up Home Assistant before installing or updating.

Local plant care for Home Assistant · [Product specification](LEAFROSTER_SPEC.md) · [MIT](LICENSE)

## 1.3.3 · Beta

Tested on Home Assistant Core 2026.10.4 with Python 3.14.2. Other HA versions and HA OS have not been verified. The minimum compatible Core version is still under evaluation.

[Today](docs/screenshots/today-ro.png) · [Calendar](docs/screenshots/calendar-ro.png) · [Mobile](docs/screenshots/phone-ro.png) · [Release notes](CHANGELOG.md)

## Collection and care

Open **LeafRoster** in the sidebar. The English/Romanian panel follows the Home Assistant theme. Search the grid or list by plant name, species or cultivar and filter by Area. Select a plant to edit it, move it between Areas, archive it or restore it. Use refresh to pick up changes from another device.

**Rooms** uses existing HA Areas. Configure indoor/outdoor, default light, temperature and humidity sensors, notes and misting (off initially). A plant inherits light unless you override it. Misting is suppressed when the current Area is missing or has misting off. Transfers use local LeafRoster files only.

**Care → Today** shows outstanding tasks, progress and Leafy. Group by room or activity. Tap a colored count to filter the list, then tap it again or choose All to clear the activity filter. The browser remembers the grouping. Choose a plant, select Schedule, enable the activity and set days between occurrences for each month. Zero pauses a month. Use Copy January to fill the year. Set the first due date if no previous care is known. For **Repot → Schedule**, choose Disabled, Fixed date or Recurring. Set a whole number of months or years and select the permitted months. Quick choices cover 6, 12, 24 and 36 months. Use a first due date when no repotting is recorded. Profiles can share intervals and allowed months. Dates and history belong to each plant. A fixed date remains a one-off appointment.

Repotting uses calendar months. A missing day becomes the last day of the destination month. A date outside the window moves forward to the first day of the next permitted month. A 24-month schedule with a September 2026 first date and March–May enabled shows March 1, 2027, then March 1, 2029 if completed on time. The next two recurring dates are projections assuming timely completion.

**Seasonal plan import** is available in **Settings → Import**. Select a [profile plan](docs/transfer.md#profile-plans), compare dates and rules, then apply to existing plants. Matching individual rules stay in force unless you explicitly replace them.

**Care → Profiles** lets you reuse recurring rules. Select a profile in the plant’s care view. Individual activity settings take priority until you select Use profile rule. Detach all plants before deleting a profile. Archived plants must be restored before editing.

**Log care** records Done on the chosen actual day. Skip advances from today without changing the last actual completion. Postpone adds 1–730 calendar days to the existing due date and projects future dates from the shifted date. The shifted date must reach today or later. An inactive month rolls forward to the next active day. History records actions with the Area at the time. There is no undo in this preview.

The authenticated WebSocket commands are `leafroster/care/list` (optional history offset, 100 entries per page) and `leafroster/care/apply`. Writes require the current collection revision as `expected_revision` and a unique UUID `request_id`. Actions are `move`, `archive`, `configure`, `profile_save`, `profile_delete`, `complete`, `skip` and `postpone`. Use `preview: true` to simulate changes in a rolled-back transaction. The care view refreshes each minute outside active edits.

**Care → Calendar** shows a month grid and agenda. Use the arrows within three years of today, select a date and filter by room, plant or activity. The first due date is the current occurrence. Later dates are estimates, recomputed after actual care. Missed activities never accumulate repeated overdue items. History filters include date, plant, room and activity.

**Bulk changes** start with Select under Plants. Filter first, then select individual plants or all matching plants. Preview a move, profile assignment, schedule replacement or archive before applying. In Today, select eligible tasks to complete, postpone or skip. Up to 250 distinct selections are applied in one transaction. If a plant changed concurrently, refresh and check the new preview.

**Settings → Notifications** lets you select HA destinations, weekdays, activities, a daily summary time, an optional evening reminder and a repotting notice 7, 14 or 30 days ahead. Notifications start off. Use Send test notification to check selected destinations before enabling them.

**Home Assistant** exposes global counts, per-activity dates, due indicators, buttons and actions. [Configure optional reminders and automations](docs/automations.md). No notification recipient is selected automatically.

**Settings** exports local JSON or ZIP with photos and previews incoming LeafRoster files. [Read the transfer guide](docs/transfer.md) before importing. Import is additive and photos transfer separately.

**Photos** become available after saving a plant. Choose a JPEG, PNG or WebP up to 25 MB. The panel resizes it to at most 2400 pixels on the long side. The server accepts up to 2.5 MiB of compressed image data and 16 MP, then stores a color JPEG and a thumbnail without EXIF. Keep original files separately. The limit is 100 photos per plant. Gallery changes apply immediately. Deletion is permanent.

## Install with HACS

[![Open LeafRoster in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ionutpaun89&repository=ha-leafroster&category=integration)

1. Back up Home Assistant before installation or upgrade.
2. Open the link above or use **HACS → ⋮ → Custom repositories**. Enter `https://github.com/ionutpaun89/ha-leafroster`, select **Integration** and choose **Add**.
3. Open **LeafRoster** in HACS, download it and restart Home Assistant.
4. Go to **Settings → Devices & services → Add integration → LeafRoster**. The panel appears in the sidebar. Notifications are off by default.

This is a custom repository. Choose the latest published release in HACS to follow versioned updates. If you previously installed from the main branch, switch to a numbered release in HACS. Check the [release notes](CHANGELOG.md) before updating.

## Manual installation and upgrade

1. Stop the test instance and back up the entire `<config>/leafroster/` directory and existing component together. The first launch upgrades SQLite schemas v1 and v2 to v3. Roll back by restoring both snapshots with HA stopped.
2. Extract the manual ZIP into the configuration directory or copy `custom_components/leafroster` there under `custom_components`. Start Home Assistant.
3. For a new installation open **Settings → Devices & services → Add integration → LeafRoster**. Open the sidebar panel, add a plant, attach a cover photo and reload. Check the plant, settings and photo persist.
4. All authenticated users share the collection. Private photos and SQLite data live outside the public web directory. The compiled UI is included. No Node installation is needed on HA.

## GitHub releases

After validation, push a version tag such as `v1.3.2` matching both the integration manifest and the frontend package version. GitHub Actions publishes the tagged source for HACS and attaches a separate manual ZIP with release notes from CHANGELOG.md. A suffix such as `-beta.1` marks a pre-release. To retry an existing tag, run **Actions → Publish LeafRoster → Run workflow** on main and enter the tag. Existing releases are left unchanged.

## Building a manual install ZIP

Run the Python and frontend checks, then run `python scripts/package_release.py` from the repository root. The script packages the component, compiled panel, translations, services, MIT license and third-party notices under `custom_components/leafroster`. No local collection, account or photo files belong in the repository.

## Frontend development

Using Node 24 and Chrome, run `cd frontend`, `npm ci`, `npm run build` and `PYTHON="$PWD/../.venv/bin/python" node smoke.mjs` after installing the Python dependencies. The browser test uses a simulated HA connection and runs the Python scheduler against temporary SQLite storage. Commit the generated panel bundle alongside its TypeScript source.

## Local checks

Use Python 3.14 and the pinned test dependencies. The minimum supported HA release is still under evaluation.

```sh
python3.14 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest -q
.venv/bin/ruff check custom_components tests
```
