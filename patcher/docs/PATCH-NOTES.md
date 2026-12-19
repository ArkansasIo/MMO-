# Patch notes format

One Markdown file per version, served from the Linode at
`patch-notes/<version>.md` and linked from the manifest's `notes`
field, the homepage News, and (later) the launcher's "What's new".

Generate the skeleton from the actual diff so the download size is
always truthful:

```bash
node bin/aether-patch.cjs notes old.json new.json --out patch-notes/1.0.1.md
```

## Format

```markdown
# Aether Online 1.0.1 — "Golden Tree"

Build 2026.12.19 · 2026-12-19 · ID AO-LOR-001

## Highlights
- One or two player-facing wins, plain language.

## Changes
- What changed in gameplay/menus/world.

## Fixes
- Bug fixes, named by what players saw ("loading error on Play").

## Download
Patch download: **12.4 MB** (1 new, 2 changed, 0 removed, 41 unchanged —
unchanged files are not re-downloaded).
- `assets/app.js` (812 KB)

© 2026 ArkansasIo / Rimhin Studios. Players first, honestly:
no pay-to-win, power is earned in the world.
```

## Rules

- **Version + build name + date + ID** in the header, matching the
  manifest and the in-game footer exactly.
- **Download section is generated, not hand-typed** — size, counts and
  file list come from `aether-patch notes`. If nothing changed, it
  says so; players should never wonder why a patch is big.
- Player language first: name the screen/system players know
  (title, realms, HUD, loading), not internal file/module names —
  those belong only in the Download list.
- No pay-to-win, ever: if a patch touches the store, say plainly what
  is cosmetic/convenience and that power is earned in the world.
- Keep every version's notes published; the homepage News and realm
  status link the latest, older notes stay for returning players.
