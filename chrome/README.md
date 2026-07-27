# FireTimer for Chrome

Chrome build location:

`C:\Users\docto\Documents\GitHub\FireTimer\chrome`

## Load the extension

1. Open **Chrome**.
2. Visit `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked**.
5. Select this folder:

   `C:\Users\docto\Documents\GitHub\FireTimer\chrome`

6. Pin FireTimer to the toolbar from the extensions menu.

A locally loaded unpacked extension remains available across browser restarts as long as:

- the `chrome` folder stays in place, and
- **Developer mode** remains enabled on `chrome://extensions`

Your timer data and active timer persist in Chrome's local extension storage independently of the service worker lifecycle.

## Test a full timer cycle

1. Click the FireTimer toolbar icon.
2. Select a category and enter a description.
3. Click **Start timer**.
4. Confirm:
   - Elapsed time updates in `HH:MM:SS`
   - Status card shows active state
   - Toolbar badge shows `ON` or compact elapsed time
   - **Today** total increases
5. Close the popup and reopen it — timer still running.
6. Click **Stop timer** — entry saved, badge cleared.
7. Click **Open history & reports**.
8. Verify the entry, totals, edit, delete, export, and import.

## Restart test

1. Start a timer.
2. Fully quit and reopen Chrome.
3. Open the popup — timer should restore with correct elapsed time.
4. Check the toolbar badge — it should show active state again after the service worker wakes.

## Reload after code changes

1. Go to `chrome://extensions`
2. Click the **Reload** icon on the FireTimer card

Or toggle the extension off and on. Reload after changing background, manifest, or shared scripts.

## Service worker notes

Chrome uses a Manifest V3 service worker:

```json
"background": {
  "service_worker": "background/background.js"
}
```

The service worker may stop when idle. FireTimer does not rely on in-memory state:

- elapsed time is always calculated from the stored `startedAt` timestamp
- `chrome.storage.onChanged`, `chrome.runtime.onMessage`, `chrome.runtime.onStartup`, and `chrome.alarms` wake the worker to refresh the badge
- badge alarm period is 1 minute (Chrome minimum)

Shared modules are loaded with `importScripts()` at the top of the service worker.

## Package as a ZIP

From the repository root:

```powershell
Compress-Archive `
  -Path chrome\manifest.json, chrome\background, chrome\popup, chrome\history, chrome\shared, chrome\icons `
  -DestinationPath FireTimer-Chrome.zip `
  -Force
```

Extract so `manifest.json` is at the archive root. For distribution outside the Chrome Web Store, users can load the extracted folder via **Load unpacked**. For public distribution, submit to the [Chrome Web Store](https://chrome.google.com/webstore/devconsole).

## Data storage

Data is stored in `chrome.storage.local` under the key `fireTimerData`. Fully offline — no network access.

## Export and import

Same as Firefox: CSV/JSON export from history, validated JSON import with duplicate skipping.

## Limitations

- Badge refresh while idle is limited to 1-minute alarms plus storage/message/startup events (popup UI still updates every second while open).
- Unpacked extensions require Developer mode and show a "Disable developer mode extensions" warning banner.
- Chrome and Firefox data are stored separately and do not sync.
- Import duplicate detection is practical but not exact for manually duplicated entries with different IDs.
