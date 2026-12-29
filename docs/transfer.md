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
