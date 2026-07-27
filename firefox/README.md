# FireTimer for Firefox

Firefox build location:

`C:\Users\docto\Documents\GitHub\FireTimer\firefox`

## Load the extension temporarily

1. Open **Firefox**.
2. Go to `about:debugging`.
3. Click **This Firefox** in the left sidebar.
4. Click **Load Temporary Add-on…**
5. Select:

   `C:\Users\docto\Documents\GitHub\FireTimer\firefox\manifest.json`

6. Pin FireTimer from the toolbar menu if needed.

Temporary add-ons are removed when Firefox closes. Reload after each Firefox restart during development.

## Test the timer

1. Click the FireTimer toolbar icon.
2. Choose a category and enter a description.
3. Click **Start timer**.
4. Confirm elapsed time, active indicator, badge, and today total update.
5. Close and reopen the popup — the timer should still be running.
6. Click **Stop timer** — entry saves and badge clears.
7. Open **history & reports** to review the entry.

## Restart test

1. Start a timer.
2. Close and reopen Firefox.
3. Reload the temporary add-on via `about:debugging`.
4. Open the popup — elapsed time should match the saved `startedAt` timestamp.

## Reload after code changes

1. Go to `about:debugging` → **This Firefox**
2. Click **Reload** on the FireTimer entry, or remove and load `manifest.json` again

## Package as a ZIP

From the repository root:

```powershell
Compress-Archive `
  -Path firefox\manifest.json, firefox\background, firefox\popup, firefox\history, firefox\shared, firefox\icons `
  -DestinationPath FireTimer-Firefox.zip `
  -Force
```

Extract the ZIP so `manifest.json` is at the top level, then load it through `about:debugging` or submit to [Mozilla Add-ons (AMO)](https://addons.mozilla.org/) for signed distribution.

## Manifest V3 notes

- Uses Firefox event-page background scripts:

  ```json
  "background": {
    "scripts": ["background/background.js"]
  }
  ```

- Shared modules are loaded via `importScripts()` inside the background script.
- Does **not** use `"background.service_worker"` because Firefox stable relies on event pages.
- Uses the unified `"action"` key and the promise-based `browser.*` API.

## Data storage

Data is stored in `browser.storage.local` under the key `fireTimerData`. Nothing is sent to a remote server.

## Export and import

- **Export CSV** / **Export JSON** from the history page
- **Import JSON** validates structure and skips duplicates by ID or matching start/end/category/description signature

## Limitations

- Temporary add-ons must be reloaded after Firefox closes.
- Badge text is compact (`ON`, `12m`, `1h05`) due to toolbar space limits.
- Badge refresh alarm runs about every 5 seconds while a timer is active.
- Firefox and Chrome data are stored separately and do not sync.
