# Master Conversation Library

- `master-catalog.md` — human-readable source (extracted from the master catalogue document).
- `catalog.json` — machine-readable catalog; regenerate with `npm run ingest:catalog`.

The runtime preset is assembled in `src/persistence/masterLibrary/` from `catalog.json`.

Sections not modelled in the engine yet (body language, world time/location conditions, relationship-type enums) are stored as flags or documentation only.