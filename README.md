# FireTimer

FireTimer tracks work-related time locally in your browser. This repository contains two self-contained extension builds:

- **Firefox** — event-page background scripts with the `browser.*` API
- **Chrome** — Manifest V3 service worker with the `chrome.*` API

Each folder is a complete extension package. Neither build depends on files outside its own folder.

## Project structure

```text
FireTimer/
├── README.md
├── firefox/
│   ├── manifest.json
│   ├── README.md
│   ├── background/
│   ├── popup/
│   ├── history/
│   ├── shared/
│   └── icons/
└── chrome/
    ├── manifest.json
    ├── README.md
    ├── background/
    ├── popup/
    ├── history/
    ├── shared/
    └── icons/
```

## Quick start

### Firefox

1. Open Firefox → `about:debugging` → **This Firefox**
2. **Load Temporary Add-on…** → select `firefox/manifest.json`

See [firefox/README.md](firefox/README.md) for details.

### Chrome

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select the `chrome` folder:

   `C:\Users\docto\Documents\GitHub\FireTimer\chrome`

See [chrome/README.md](chrome/README.md) for details.

## How the implementations differ

| Area | Firefox | Chrome |
|------|---------|--------|
| Background | Event page via `"background.scripts"` | Service worker via `"background.service_worker"` |
| API namespace | `browser.*` (promise-based) | `chrome.*` (promise-based in MV3) |
| Badge refresh alarm | ~5 seconds | 1 minute (Chrome minimum) |
| Install persistence | Temporary add-on removed on Firefox exit | Unpacked extension persists across restarts |
| Gecko ID | `firetimer@local` in manifest | Not required |

Both versions share the same UI, categories, storage schema, and feature set. Timer accuracy is always based on stored timestamps, not in-memory counters.

## Data storage

Each browser stores data separately in its own profile using `storage.local` under the key `fireTimerData`. Firefox and Chrome do not share data with each other.

## Packaging

Run these commands from the repository root (`FireTimer/`):

**Chrome:**

```powershell
Compress-Archive `
  -Path chrome\manifest.json, chrome\background, chrome\popup, chrome\history, chrome\shared, chrome\icons `
  -DestinationPath FireTimer-Chrome.zip `
  -Force
```

**Firefox:**

```powershell
Compress-Archive `
  -Path firefox\manifest.json, firefox\background, firefox\popup, firefox\history, firefox\shared, firefox\icons `
  -DestinationPath FireTimer-Firefox.zip `
  -Force
```

These commands place `manifest.json` at the archive root (not inside an extra parent folder). Extract before loading, or submit to the respective extension store.

## Features (both browsers)

- Start/stop timer with required category and description
- One active timer at a time
- Active timer survives popup closure and browser restart
- History page with filters, search, edit, delete, manual add
- Summary totals (today, week, filtered, by category, overall)
- CSV and JSON export
- Validated JSON import with duplicate skipping
- Toolbar badge while timer is active
- Fully offline — no external dependencies or network access

## Permissions

Both builds request only:

- `storage` — local timer and entry data
- `alarms` — periodic badge refresh while a timer is running

No host permissions or internet access are required.
