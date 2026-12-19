# Lorencia: Solo Classic

**Rimhin Studios: Hyakume Shinpo** (百目進歩 — Hundred-Eyes Progress)
Canadian independent studio, Oakville, Ontario.
*Players first, honestly: no pay-to-win, power is earned in the world.*
© 2026 ArkansasIo / Rimhin Studios

Lorencia: Solo Classic is a solo browser MMORPG: a 0.97k-style client plus
a WebAssembly GameServer running entirely in the browser — zero-latency
solo play, no external server required, encrypted local saves. Phone-first
with touch controls and PS5 DualSense controller support.

## The redesign

Cinematic dark fantasy, judged against Stephen's reference images: hero
class lineups under a colossal golden tree, monster/boss lineup in
cathedral ruins — detailed realistic armor and materials, glowing weapons
and magic, fog, dramatic golden light, wet reflective stone. Original
work in that style, built with Blender.

Scope (see `docs/LORENCIA-DESIGN.md`, the full systems spec):

- Redesigned title screen, title menu, menus, loading bar, options/settings
- Character creation: 9 races × 18 classes
- Renamed weapons, armors, NPCs, monsters, maps, skills, realms/worlds
- Fairy tiers 1–9, rarity tiers 1–9
- 90 instances: 30 dungeons, 20 raids, 25 trials, 15 towers
- Story campaign: 12 acts, 50 chapters; main + side quests redesigned
- Titles, 12 ranks, level system 1–720
- WoW-style crafting: 18 professions including gathering
- Diablo IV-style character UI

Each spec section is labeled shell-now / data-rebuild / engine-later /
design-only, with an honest integration path. Nothing in-game is claimed
built until verified.

## What's in this snapshot

- `phone/` — the phone/browser version's text files: game page, styles,
  client app, preloader, GameServer worker, service worker, PWA manifest,
  local server (`serve.cjs`) and the asset fetch script
  (`fetch-assets.cjs`).
- `server/streaming-server.mjs` — streaming static server used locally on
  port 8088 with the same cross-origin isolation headers as `serve.cjs`,
  without its startup gzip pre-compression of the 210 MB asset bundle
  (which blocks the server on small machines).
- `redesign/` — Blender build scripts for the asset redesign
  (`make_dark_knight.py`, `make_phone_assets.py`, `make_ui_assets.py`).
  Prototype-first: one HQ Dark Knight for approval before rolling out
  across classes, monsters and world.
- `docs/LORENCIA-DESIGN.md` — full systems spec (13 sections).
- `docs/REDESIGN-PLAN.md` — asset inventory and rollout/integration plan.
- `docs/COMMANDS.md` — in-game and GM commands.

## What is NOT in this snapshot (binary files)

This push route carries UTF-8 text files only. These stay local:

- `shell_login.data` (219,797,510 bytes, the 210 MB asset bundle)
- `shell_login.wasm`, `muserver.wasm`, `muserver.data`
- Preloader/icon images and the redesigned phone asset images
  (loading background, panel, icons, portrait splash, title logo)
- Blender renders, GLB models and .blend files

## Status (2026-12-18)

- Playable phone version built (private Space): 6.5 MB client + WASM
  GameServer packaged, 210 MB asset loaded cross-origin at runtime
  (first load ~210 MB, Wi-Fi recommended). Saves in browser
  localStorage; use the in-game Export for a backup file.
- Title/menus/creation/realms/instances/campaign/quests/professions/
  D4 character UI redesign in progress in the Space.
- Blender Dark Knight prototype + phone asset images in progress.
- A follow-up push will land after the redesign is finished and judged.

## Licence

Engine/source code is MIT licensed — see `LICENSE.md` (notice retained
as the licence requires). Original game assets, lore and audio remain
the intellectual property of their respective owners; this is a
non-commercial preservation / redesign project.
