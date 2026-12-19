# Aether Online Launcher — Windows / macOS / Linux

Rimhin Studios: Hyakume Shinpo · Aether Online: Lorencia — Solo Classic
v1.0.0 · Build 2026.12.18 · "Golden Tree" · ID AO-LOR-001

Electron launcher: splash → loading (patch check) → homepage/title with
left rail (Play / News / Realms / Check Patch / Repair / Settings), gold PLAY button
with a ⚒ REPAIR button under it.

## Play
PLAY launches the web game at the configured Game URL, inside the launcher
window (or the system browser if set in Settings). The web version streams —
no upfront download gate in the launcher.

**Default Game URL is a placeholder:** `https://aethervaleonline.duckdns.org/`
(Stephen's Linode domain; game deploy there is pending root login). Point it
at the live Space/Linode URL in **Settings** — no rebuild needed. Settings
persist per-computer (`config.json` in the app's user-data folder).

## Patch / cache (patch-only downloads)
On start the launcher fetches the Patch Manifest URL
(default `https://aethervaleonline.duckdns.org/patch-manifest.json`).
Manifest format — see `patch-manifest.example.json`:

```json
{ "version": "1.0.1", "build": "2026.12.19", "name": "Patch name",
  "files": [ { "path": "shell_login.data", "url": "https://…/shell_login.data",
               "sha256": "<hex>", "size": 219797510 } ] }
```

Files are cached in the app user-data `cache/` folder and verified by
SHA-256. A cached file whose hash still matches is **never re-downloaded** —
only files changed by an update/patch download, with a progress bar.
Settings → Clear Cache forces a fresh download. If no manifest server is
reachable, the launcher says so and PLAY still works (web version).

## Repair (auto-fix debug)
The ⚒ REPAIR button under PLAY (also in the left rail) runs diagnostics on
all PC platforms (Windows / macOS / Linux): game-site reachability, patch
manifest, cache-folder writability, free storage, installed-manifest
integrity, cached-file SHA-256 hashes and stale partial downloads. Safe
problems auto-fix: invalid URLs reset to defaults, https→http fallback when
the live site has no HTTPS yet (reported in the panel; switch back in
Settings once HTTPS is live), manifest URL re-derived from the game origin,
corrupt installed-manifest quarantined, corrupt/partial cached files deleted
and only missing/changed files re-downloaded. Saves are never touched.
Results show as a ✓ / ⚒ fixed / ! / ✗ checklist panel.

## Builds (dist/)
- Linux: `AetherOnline-1.0.0-linux-x86_64.AppImage`, `…-linux-amd64.deb`
- Windows: `AetherOnline-1.0.0-win-x64-portable.zip` (portable: unzip, run
  `Aether Online.exe`) — **unsigned**, SmartScreen will warn
  (More info → Run anyway). A signed NSIS installer needs a Windows
  code-signing certificate.
- macOS: `AetherOnline-1.0.0-mac-x64.zip`, `…-mac-arm64.zip` —
  **unsigned / not notarized**, Gatekeeper will block first launch
  (right-click → Open). Signing + notarization need an Apple Developer ID.

## Develop
`npm start` (Electron), `npm test` (patch-cache + repair tests, 5),
`npm run dist:linux|dist:win|dist:mac`.
On this VM `node_modules` is symlinked from aegis-of-olympus-clients
(electron 35 / electron-builder 25) to avoid a duplicate install;
a fresh clone should `npm install`.

© 2026 ArkansasIo / Rimhin Studios. Players first, honestly:
no pay-to-win, power is earned in the world.
