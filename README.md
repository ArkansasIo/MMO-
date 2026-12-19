# Aether Online
## Lorencia
### Solo Classic

**Rimhin Studios: Hyakume Shinpo** (百目進歩 — Hundred-Eyes Progress)
Canadian independent studio, Oakville, Ontario.
*Players first, honestly: no pay-to-win, power is earned in the world.*
© 2026 ArkansasIo / Rimhin Studios

**v1.0.0 · Build 2026.12.18 · “Golden Tree” · ID AO-LOR-001**

Aether Online: Lorencia Solo Classic is a solo browser MMORPG: a
0.97k-style client plus a WebAssembly GameServer running entirely in
the browser — zero-latency solo play, no external server required,
encrypted local saves. Phone-first with touch controls and PS5
DualSense controller support.

## Completed redesign (2026-12-18)

The phone Space build (`mu-online-solo-classic`) landed with:

- **Homepage first** — Aethervale-style layout: left-hand sidebar with
  dropdown menus (Play / Game / News / Community / Realms / Store /
  Help, including Updates/Patch Notes, News, Store, Help), middle
  login panel, bottom header/footer, Account in the right corner with
  a single combined Options/Settings entry under it, live-site
  sections (realm status, patch notes, start-your-journey, peoples/
  classes), exact Aether gold palette (`#c8af7a` / `#efd594` /
  `#e8c476`, bronze `#8a6d35`), Cinzel + Alegreya Sans, version/build
  footer.
- **Clean second title screen** — Diablo Immortal-style: hero center
  stage with fixed character image, AETHER ONLINE / LORENCIA / SOLO
  CLASSIC lockup, Continue/Enter World, Realm select, Character
  select/New Character, Back only. Ship art and old MU branding
  removed from player-facing screens.
- **Realm page** — 9 realms, worlds under each realm, 50 worlds
  per realm, 100 players per world, 5,000 players per realm
  (50 × 100), 20 character slots per account per realm.
- **World page** — World 1–50 after realm selection.
- **Lobby per world** — realm/world header, player list, chat shell,
  character select/create entry, Enter World.
- **Character selection + Diablo IV-style new-character system** —
  9 races × 18 classes, hero preview, class/role/difficulty, race/
  racial traits, name validation, confirm summary; Create Character
  clipping fixed for hero name/class/role/difficulty/race/traits.
- **In-game menus** — Diablo IV / WoW / FFXIV-inspired HUD drawer:
  character sheet, campaign/quests, 90-instance roster (30 dungeons,
  20 raids, 25 trials, 15 towers), 18 professions, guide/bestiary,
  Options, Credits.
- Renamed weapons/armors/NPCs/monsters/maps/skills in spec, fairy
  tiers 1–9, rarity tiers 1–9, titles, 12 ranks, levels 1–720,
  campaign 12 acts / 50 chapters. See `docs/LORENCIA-DESIGN.md`.
- Aethervale art pack wired in (18 classes, 9 races, 36 bosses,
  338 monsters; lazy-loaded by screen) — see
  `docs/aethervale-assets/`.
- Blender redesign: Dark Knight prototype, phone assets, world
  key-art and CGI/Norse texture scripts in `redesign/`.

## Honest limits: shell vs engine

Shell/homepage/title/realm/world/lobby/creation/journal screens are
built and screenshot-verified in the Space. Inside the unchanged
210 MB game bundle, only 4 classes are truly playable today (others
map “plays as” one of those), and distinct 18 classes, playable
90 instances/quests/professions, levels 1–720 in-engine, real
9×50 realm/world capacity and in-bundle model/world replacement
remain later server/client phases. Each spec section is labeled
shell-now / data-rebuild / engine-later / design-only. Real
DualSense-on-iPhone pairing and reaching in-game login on Stephen's
phone remain his on-device verdict.

## What's in this snapshot

- `phone/` — phone/browser version text files: game page, styles,
  client app, preloader, GameServer worker, service worker, PWA
  manifest, local server (`serve.cjs`), asset fetch script.
- `server/streaming-server.mjs` — streaming static server (port 8088,
  cross-origin isolation headers, no startup gzip pre-compression).
- `redesign/` — Blender scripts: `make_dark_knight.py`,
  `make_phone_assets.py`, `make_ui_assets.py`, `make_world.py`,
  `make_textures.py`.
- `docs/LORENCIA-DESIGN.md` — full systems spec (13 sections).
- `docs/REDESIGN-PLAN.md` — asset inventory and rollout plan.
- `docs/aethervale-deep-research.md` — verified homepage/gold/fonts/
  features research from ArkansasIo/Aethrvaleonline-1.5 (reference).
- `docs/aethervale-assets/` — asset pack README + manifest.
- `docs/BUILD-2026-12-18.md` — this build's notes.
- `docs/COMMANDS.md` — in-game and GM commands.

Note: the Space redesign source itself lives in the hosted Space;
this snapshot carries the phone web text files, design docs and
Blender scripts, not a Space source export.

## What is NOT in this snapshot (binary files)

This push route carries UTF-8 text files only (≤2,000 files,
≤16 MiB). These stay local:

- `shell_login.data` (219,797,510 bytes, the 210 MB asset bundle)
- `shell_login.wasm`, `muserver.wasm`, `muserver.data`
- Phone/title/world images, Aethervale WebP art pack (401 files)
- Blender renders, GLB models and .blend files

## Licence

Engine/source code is MIT licensed — see `LICENSE.md` (notice retained
as the licence requires). Original game assets, lore and audio remain
the intellectual property of their respective owners; this is a
non-commercial preservation / redesign project.


## Update — bundle bypass, HUD, Linode (2026-12-18 evening)

- Bundle bypass with **no Reveal step**: ships / old MU branding
  never player-visible. The 210 MB bundle was **not repacked**
  (no Emscripten rebuild; still cross-origin) — bypassed, not
  deleted from inside the bundle.
- New in-game HUD: FFXIV + WoW layout, God of War 4 UI graphics.
- Same assets as templates, hi-res DPR grade, clear textures,
  Elden Ring + God of War 4 look.
- Linode aethervale-online rebuilt: Ubuntu 24.04, RUNNING,
  192.53.120.179, backups cancelled. Deploy pending root LISH login.
