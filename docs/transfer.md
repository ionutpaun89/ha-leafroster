# Portable LeafRoster transfers

Open **LeafRoster → Settings** as an authenticated Home Assistant user. All users of the shared collection have the same access. Treat exports as private files. They include plant names, notes, room references, historical locations, sensors and optionally photographs.

## Export and restore

1. Save a JSON file for the collection only, or a ZIP for the collection and gallery. Keep the original file unchanged.
2. On the destination, create the corresponding Home Assistant Areas and sensors. LeafRoster uses stable Area IDs, not matching names.
3. Choose the file for import. Preview reports new and skipped plants, missing references and retained profiles. Cancel if the counts or warnings look wrong. Preview runs the same record validation as apply and rolls it back.
4. Confirm to insert the records in a single transaction. Photographs transfer separately afterward. Leave the page open until completion. If interrupted, retry the same file. Each file is verified against its manifest checksum on receipt.
5. Check the plant count, archived specimens, exact care dates, history and covers. Reassign unrecognized Areas and sensors through the plant and room editors.

Import adds missing UUIDs. It keeps existing plants, care data, profiles and room settings. Duplicate imports do not replay history. A ZIP can fill in missing photos after a JSON import, including photos previously deleted at the destination. Existing covers are retained for populated galleries. Repeated photo imports skip existing IDs. Missing Areas leave plants unassigned. Unrecognized or incompatible sensors are disconnected. No Home Assistant Area, sensor or automation is created or modified.

## Format and limits

- Version 1 JSON stores plants, profiles, room settings, reusable options, per-plant rules, schedule state and journal entries. HA actor IDs, request IDs and the retry ledger are excluded. Local revision counters restart on newly imported plants.
- The panel accepts JSON up to 2.5 MB. Optional ZIP archives use stored entries with a maximum size of 128 MiB. The root manifest is `leafroster.json`. JPEG files reside at `photos/<UUID>.jpg`. Only LeafRoster-generated archives are supported. The importer never extracts user-supplied paths to disk.
- Gallery bytes are checked and decoded when each photo is applied, not during the initial record preview. Failed photo transfers do not roll back collection records. The destination normalizes image data, removes EXIF and regenerates thumbnails. JPEG bytes may change. Keep originals separately.
- A portable transfer is additive. For complete recovery or downgrade, stop Home Assistant and restore a matched backup of the component and the entire `<config>/leafroster/` directory, including SQLite and the photos directory. Test recovery on an isolated installation first.

## Profile plans

In 1.3.0 or later, use **Settings → Import** to select a JSON plan. Review the plant names, previous and proposed profiles, activity rules and next dates. Expand each row to check differences. Counts include activities switching from individual rules to inheritance even when the interval is identical.

- **Replace individual rules** starts off. Enable it to inherit activities defined by the incoming profile. Other individual rules stay in place. Each plant can have one profile. A rule inherited from a previous profile disappears if the new profile omits it.
- **Keep the next date** starts on. A retained appointment can occur once during a pause. After completion or skip, the new recurrence applies. Postponement follows the new allowed months. Disabled rules cannot keep an active appointment. When recalculating without a prior completion or skip, the scheduler uses the first scheduled date as an anchor. Room misting restrictions still apply.
- Save a full backup before **Apply profiles**. This changes schedules in one transaction. Normal backup import skips existing IDs and cannot undo the operation. Photos, history, room assignments and sensors are untouched. For rollback restore a matching directory backup with HA stopped.
- Only use IDs from your own latest export. Keep the plan private. No plants are created. Missing or archived targets, conflicting existing profiles, and outdated previews stop the import. Reapplying an unchanged plan has no effect.

### File format

Use one to 250 profiles and one to 250 unique plant assignments. In the example, replace the assignment ID with the plant UUID from your export. Use a new UUID for each new profile. Intervals run from January through December, with zero pausing the month. Repotting profiles use calendar months and a list of allowed months. Fixed appointments belong to individual plants.

```json
{
  "kind": "leafroster.profiles",
  "version": 1,
  "profiles": [{
    "id": "fd080dfa-9999-4aea-bb32-16325dac568a",
    "name": "Example",
    "rules": {
      "watering": {"enabled": true, "intervals": [14,14,12,10,9,7,7,7,9,10,12,14]},
      "repotting": {"enabled": true, "interval_months": 24, "allowed_months": [3,4,5]}
    }
  }],
  "assignments": [{
    "id": "cd35a6c2-c0aa-4ac7-8fa9-99cbea88531c",
    "profile_id": "fd080dfa-9999-4aea-bb32-16325dac568a"
  }]
}
```

The panel sends `leafroster/profiles/import` with `data`, `replace` and `keep` to preview. To apply, send the same fields and the returned token as `confirmation`.
