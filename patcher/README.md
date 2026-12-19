# Aether Online — Patch & Update System

Rimhin Studios: Hyakume Shinpo · Aether Online: Lorencia — Solo Classic
v1.0.0 · Build 2026.12.18 · "Golden Tree" · ID AO-LOR-001

**The rule Stephen set:** the game file download must not re-download
again unless there is an update/patch — and then only the changed
files. The web version streams, with no upfront download gate.

This folder is the tooling that makes that true everywhere (web game,
launcher, Linode host):

| Piece | What it does |
|---|---|
| `bin/aether-patch.cjs generate` | Hash a directory of game files → `patch-manifest.json` (version/build/name + per-file `path`, `size`, `sha256`, `url`) |
| `bin/aether-patch.cjs diff` | Compare two manifests → exactly what players download (added + changed only), what gets pruned, what is untouched |
| `bin/aether-patch.cjs validate` | Shape/hash/URL checks before a manifest goes live |
| `bin/aether-patch.cjs notes` | Patch-notes skeleton (Markdown) from a diff, with download size |
| `lib/manifest.cjs` | Same logic as a library (no dependencies, Node ≥ 18) |
| `docs/INTEGRATION.md` | Linode hosting, launcher + web-game integration, release checklist |
| `docs/PATCH-NOTES.md` | Patch-notes format players see |
| `templates/` + `examples/` | Copy-paste starting points |

## Quick start

```bash
cd ~/workspace/aether-online-patcher

# 1. Generate the manifest for the files the Linode will serve
node bin/aether-patch.cjs generate \
  --dir /path/to/game-files \
  --version 1.0.1 --build 2026.12.19 --name "Golden Tree" \
  --base-url https://aethervaleonline.duckdns.org/ \
  --notes patch-notes/1.0.1.md \
  --out patch-manifest.json

# 2. Before publishing, see what players will actually download
node bin/aether-patch.cjs diff old-patch-manifest.json patch-manifest.json
#    exit 0 = no changes (download nothing) · exit 2 = patch needed · exit 1 = error

# 3. Validate, then write the notes
node bin/aether-patch.cjs validate patch-manifest.json
node bin/aether-patch.cjs notes old-patch-manifest.json patch-manifest.json \
  --out patch-notes/1.0.1.md

npm test   # manifest/diff/CLI tests
```

Useful `generate` options: `--file shell_login.data` (repeatable, patch
only named files), `--include "**/*.data"`, `--exclude "screenshots/**"`,
`--channel live|test|ptr`. Dotfiles, symlinks and `*.part` partial
downloads are always skipped.

## Manifest format

```json
{
  "game": "Aether Online: Lorencia — Solo Classic",
  "id": "AO-LOR-001",
  "version": "1.0.1",
  "build": "2026.12.19",
  "name": "Golden Tree",
  "channel": "live",
  "released": "2026-12-19T00:00:00.000Z",
  "notes": "patch-notes/1.0.1.md",
  "totalSize": 219797510,
  "files": [
    { "path": "shell_login.data",
      "url": "https://aethervaleonline.duckdns.org/shell_login.data",
      "sha256": "e478d52ade05ae9656b63c3c94739efb722b4197ff1dcef8ba71f3294016407a",
      "size": 219797510 }
  ]
}
```

Backward-compatible with the launcher (`aether-online-launcher/lib/patch.cjs`
reads `version`/`build`/`name`/`files` and ignores the rest) and with the
web game's on-device cache (Cache Storage / IndexedDB, keyed by file
version+hash). A JSON Schema lives at `templates/manifest.schema.json`.

## How a patch reaches players

1. Build the new game files; keep the previous `patch-manifest.json`.
2. `generate` the new manifest, `diff` it — confirm the download list is
   only what you meant to change, `validate` it, write `notes`.
3. Upload changed files + `patch-manifest.json` + notes to the Linode
   (`/var/www/aether-online/`, see `docs/INTEGRATION.md`). Upload files
   **before** the manifest, so no player ever sees a manifest pointing
   at a missing file.
4. Players: launcher/game fetches the small manifest, compares hashes
   against its cache, downloads only added/changed files with progress,
   verifies SHA-256, prunes removed files, records the new version.
   No change → no download. Web: homepage/title/creation instant,
   streaming starts on Play.

© 2026 ArkansasIo / Rimhin Studios. Players first, honestly:
no pay-to-win, power is earned in the world.
