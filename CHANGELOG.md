# LeafRoster release notes

## 1.3.3 · iPhone navigation

The bottom navigation now fits the visible Home Assistant panel and respects the bottom safe area. Icons and labels stay together when the available height changes.

## 1.3.2 · Versioned updates for HACS

LeafRoster now publishes GitHub Releases for version tags. Choose a numbered release in HACS to follow updates. Settings reads the frontend version from the package at build time. Existing schedules, photos and notification preferences are unchanged.

## 1.3.1 · Mobile navigation and care filters

The bottom menu now reserves space above the screen edge and stays clear of editor actions. In Care → Today, group tasks by room or activity and tap an activity count to filter the list.

## 1.3.0 · Seasonal profile plans

Preview and apply recurring care profiles to existing plants in Settings → Import. Compare dates and rules, opt into replacing individual rules, and optionally keep each next occurrence through a seasonal pause. Profiles now list their plants. Regular backup import stays additive. Back up before applying a plan. Older versions do not understand preserved dates.

## 1.2.2 · Room filters

Show occupied rooms with plant counts in Plants and Archive. Filters wrap on desktop and scroll horizontally on small screens. All Home Assistant Areas remain available in Rooms and the plant editor.

## 1.2.1 · HACS installation

Include light and dark brand icons, declare config-entry-only setup and use the Pillow version provided by Home Assistant.

## 1.2.0 · Leafy Reminders

Configure shared, opt-in reminders in Settings. Choose HA destinations, days, activities and local delivery times. The evening summary checks remaining tasks again. Optional repotting alerts use the next scheduled date. The new settings live in the HA config entry and leave the plant database unchanged.

## 1.1.0 · Recurring repotting

Choose calendar months or years and a set of permitted months on each plant or its profile. Existing one-off dates remain unchanged. The SQLite schema is unchanged, but earlier versions cannot interpret recurring repotting rules. Restore the matching pre-upgrade data backup if downgrading.

## 1.0.0 · Local validation

This is the first integrated build covering the milestones below. The intermediate targets were developed together. They have no separate release archives.

- **0.4** adds the calendar, activity and history filters, room grouping, multi-plant edits and bulk care. Schedules use the local Home Assistant calendar. Previewing a change leaves the database unchanged.
- **0.5** exposes counts, date sensors, due indicators, completion buttons, actions and events. Midnight, Area and time zone changes trigger recalculation. Reminders use a Home Assistant automation.
- **0.6** adds versioned local JSON and ZIP transfer, duplicate checks and photo recovery. Only LeafRoster files are supported.
- **1.0** bundles the panel and backend, English and Romanian translations, local upgrade and recovery guidance, automated tests and reproducible packaging.

The SQLite core schema remains at v3. Transfer creates a tracking table for pending photos as needed. Back up the entire component and data directory before upgrading. Restore both together with Home Assistant stopped to roll back.

Local verification covered Home Assistant Core 2026.10.4 on macOS, Python 3.14.2, Chrome desktop and mobile layouts, SQLite recovery and re-import of synthetic photos. The temporary server reported missing FFmpeg, TurboJPEG and Google Translate TTS dependencies unrelated to plant care. Home Assistant OS, physical phones, real push delivery, HACS and hassfest have not been independently verified. Public release and tagging are pending.

## 0.3.0

Seasonal scheduling, per-plant exceptions, reusable profiles, room-level misting, one-off repotting, daily progress and journal.

## 0.2.0

Shared plant collection, Area settings, pot details, Leafy, light and dark themes, photo gallery and archive.

## 0.1.0

Home Assistant configuration flow, SQLite repository and authenticated WebSocket commands.
