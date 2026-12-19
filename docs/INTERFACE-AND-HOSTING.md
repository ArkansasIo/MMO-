# Aether Online — Interface, Launcher, Patcher, Hosting (2026-12-18 update)

Text snapshot only. Binaries excluded from this GitHub route: the 210 MB
`shell_login.data` bundle, WASM, images, audio, GLBs, launcher installers
(Windows/Mac/Linux packages), and renders stay local / on the server.

## In-game interface (`game/`)
- FFXIV + World of Warcraft layout with God of War 4 carved-stone/rune HUD
  graphics; all WoW UI components being audited/added in original expression:
  player/target/focus/party/raid frames, buffs/debuffs, cast bars, action
  bars, bags, character, spellbook/talents, quest log/tracker, map/minimap,
  chat, guild/friends, LFG, PvP, professions, achievements, collections,
  calendar, mail, auction, bank, vendor, loot, nameplates, boss frames,
  encounter journal, options/keybinds/macros, edit-mode layout.
- Honest status: menu/hotbar/touch/PS5/Battle Power work in the shell;
  party frames are simulated, HP/MP need live engine packets, minimap and
  quest tracker use shell data. Device enter-world test is the verdict.
- Loading: Refresh button right of the loading bar, stall-abort with Range
  resume, MB/%/speed readout, watchdog auto-resume from cache, engine-start
  timeout and WebGL context-lost recovery. Interrupt auto-retry and
  server-preloaded assets are in the current build pass — not yet confirmed
  fixed on device. Assets cache on device; only changed patch files download.
- Title/homepage: golden-tree background full-bleed, straight to title/Play
  (homepage behind Back), animated heroes movable left/right, selection
  arrows/swipe, per-race/class voices, orchestral title theme.
- Realms: 9 realms, 50 worlds/realm, 100 players/world, 5,000/realm,
  20 character slots/account/realm. 9 races x 18 classes (plays-as the 4
  real bundle classes), 90 instances total (30/20/25/15).

## Launcher (`launcher/`)
Electron launcher for Windows, macOS (Intel + Apple Silicon), Linux:
splash -> loading/patch -> homepage/title, gold PLAY, patch manifest with
SHA-256 changed-only downloads, and Repair (diagnostics + safe auto-fix:
site, manifest, cache, storage, corrupt/partial cleanup; saves untouched).
Packages are unsigned and excluded here (binaries).

## Patcher (`patcher/`)
Node >= 18 zero-dependency CLI: generate/diff/validate manifests and patch
notes; diff = added + changed files only.

## Hosting (`hosting/`, `game/assets/HOSTING-linode.txt`)
Linode `aethervale-online` (Toronto, Ubuntu 24.04, nginx) serves the game at
http://aethervaleonline.duckdns.org/ with patch-manifest.json. The 210 MB
asset bundle is being preloaded on the server for same-origin Range
streaming. HTTPS and final redeploy verification are pending; the live site
may lag the newest Space build until redeploy is externally verified.

Rimhin Studios: Hyakume Shinpo. Players first, honestly: no pay-to-win.
Upstream MIT licence retained; original assets (c) Webzen.
