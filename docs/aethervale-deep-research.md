# Aethervale Online 1.5 — Deep Research (reference only, no clone)

Date: 2026-12-18 evening America/Toronto. Repo: `ArkansasIo/Aethrvaleonline-1.5`
(ref seen in API URLs: `ffbb916dc75cbfc884b8d9aa24a8d42ae2258610`).
Method: sequential low-concurrency GitHub connector reads only — root, `README.md`,
`docs/`, `homepage/`, `docs/GDD.md`, `docs/WEB_HOME_DESIGN.md`, `homepage/README.md`,
`homepage/styles/`, `homepage/styles/shell.website.css`, `index.html`, one `search_code`
for `--website-gold:`, `DESIGN.md`. No clone, no asset downloads. No 429 this run —
the rate limit that blocked the 19:56/19:58 EST attempts had cleared.

Provenance flag (unchanged): `DESIGN.md` is titled "World of ClaudeCraft Design
Language" and root carries `woc_logo_square.webp` — confirm woc provenance before
reusing that design language verbatim. Solana/wallet: README/GDD now say no crypto,
no wallet, store sealed (see Monetisation).

## What the game is (README.md, docs/GDD.md)

- Norse World-Tree browser MMO by ArkansasIo; Great Aethertree / Aetherheart;
  players are Rootbound/Saplings climbing nine Roots, levels 1–720 (9×80,
  Rootmark at 80/160/…/720, World Level 1–9). Tone: Elden Ring-like dark/painterly,
  tarnished gold; UI FFXIV-like navy-ink/gilt/teal, Cinzel headings.
- 18 classes × 3 subclasses = 54, 12 spell schools; 9 races (Aethborn, Dvergr,
  Alfar, Jotunborn, Svartalfar, Huldrefolk, Draugr-touched, Vættir-kin, Skogfolk),
  any race any class.
- 90 instances: 36 dungeons / 18 raids / 18 trials / 18 towers (10 per Root,
  capstone dungeon per Root vs Fallen Warden). Note: differs from Lorencia spec
  30/20/25/15 — Stephen's numbers win for Lorencia.
- Campaign "The Rootbound Path" 9 chapters ~90 main quests; Vale Tales ~140 side;
  Branch Trials 54 class quests; race quests 18.
- Gear: 8 rarities Withered→Artefact, 12 slots + Relic/Artefact sockets, item
  level (ceiling 736), Destiny-style Combat Power, D4-style Root-tempering,
  12-rank Rootmastery, Rootcharm pouch 4→22 cells, 36 uniques.
- Professions: README says 17, GDD says 18 (Rootreaping added 2026-12-15);
  2 primary + all secondaries, skill 1–720, specialisation at Root IV.
- MMO: Fellowships (parties), Groves (guilds+banks), dungeon finder role queues,
  world bosses, PvP arenas/battlegrounds, Book of Deeds/titles/Renown, Reliquary,
  Ravenpost mail, Vale Market, mounts, pets, housing design, leaderboards.
- Realms: 5 logical realms, 3 data centres (NA Aethervale/Heartwood/Thornring,
  EU Frostveil, OCE Gullhaven), Home World, World Visit, realm select with
  population/queue/congestion/latency/characters. Slots 5 free (+5 referral, cap 10).
- Season Rootseason Saga free earned-only; Rootmarket store sealed
  (`STORE_ENABLED=false`), no crypto/wallet/real-money. WEB_HOME_DESIGN records a
  later Plus model ($9 CAD/mo etc.) — Stephen decision 2026-12-15, not live per doc.
- Controls: keyboard/mouse, touch 44px/iPad, Xbox+PS5 remapping; PWA + Electron
  launcher; loading staged panel with queue/reconnect/lore tips.
- Tech: TypeScript+Three.js/Vite client, authoritative Node WebSocket server,
  PostgreSQL 16. Version conflict: README/GDD 0.45.8–0.47.0, homepage footer
  "1.5.0 pre-alpha · Build 2026.12.17-web1 (#150001)".

## Homepage — layout, header/menu/footer, sections

Sources: `docs/WEB_HOME_DESIGN.md`, `homepage/README.md`, `index.html`,
`homepage/styles/shell.website.css`, GDD §7.

- Three deployable parts: homepage (`homepage/` + root `index.html`), backend
  (`server/`), frontend client (`src/`). Header shows three build IDs, one per
  part (`#site-build-ids`, `homepage/build_ids.ts`): homepage stamped
  `1.5.0 pre-alpha · 2026.12.17-web1 (#150001)`, backend live `/api/status`,
  frontend Vite version+SHA. This is the model for Lorencia version/build/name/ID.
- Layout: full-bleed shrine/Aethertree background (navy/gilt/teal), game title
  top-middle legible at phone size, gallery control swaps background, Account
  top-right, left-side rail of tabs (each panel has close button), Play CTA,
  statistics row (Online · Characters Created · Online Free · Online Membership,
  `-` until backend split — never invent), realm-status dropdown bottom-right
  (online/busy/maintenance/offline/unknown), news/patch/events/Discord,
  bottom footer. Hero in `index.html`: "A Norse World-Tree browser MMO /
  Beneath the Great Aethertree", Download/Install CTAs, Choose your world
  Online/Offline selector, Enter the World / Play.
- Header menu (actual `index.html` grouped nav, left rail): Play (Play, Download);
  Game (Expansions, Roadmap, Rules); News (News, Patch Notes); Community
  (Leaderboard, Live Stats, Discord); Realms (Realm Status, Maintenance);
  Store (Store, Aethervale Plus); Help (Support, About the Studio, Credits).
  Plus realm pill, View background, Join Discord, build-IDs strip, account corner
  Login/Register/Account/Logout. WEB_HOME_DESIGN rail order: Play, Expansions,
  Store, Plus (beside Store, never on homepage hero/nav), Downloads, Gallery,
  Library/lore, News, Community, Credits.
- Footer (`index.html` ~L2449): emblem + "Aethervale Online", version/build line,
  © 2026 ArkansasIo Studio · Developed by ArkansasIo · Built with Aethervale
  Engine, Rimhin Studios: Hyakume Shinpo link, About the Studio block (Oakville,
  motto "Players first, honestly: no pay-to-win…"), realm-status pill, links
  Terms/Privacy/Rules/About/Credits/Licences/Discord/GitHub, MIT-style licence.
- Sections/views: Play/world select, Expansions I–IX cards, sealed Store tabs
  (Featured/Mounts/Pets/Appearances/Services), Plus tab, Downloads (mobile off,
  desktop launcher disabled until verified release), Gallery, Library/lore,
  News/patch log (`homepage/ui/patch_log_view.ts`), Realm list/maintenance
  (`realm_list_page.ts`), title rail/gallery (`title_rail.ts`), Credits/Studio.
- Fonts: Cinzel (headings) + Alegreya Sans (preloaded in `index.html`).

## Gold palette — exact hex (verified)

- Website tokens (`src/styles/tokens.css`, via search_code):
  `--website-gold: #c8af7a` (antique/tarnished gold), `--website-gold-bright: #efd594`,
  `--website-ink-deep: #0a120f`, `--website-ivory: #f1eee4`,
  `--website-muted: #b6c0b7`, `--website-line: #39483d`, `--website-online: #83d6a3`.
- Homepage CSS (`shell.website.css`) uses those vars throughout; literal golds:
  `#e8c476` (36×, CTA/download gold), `#c9a24e`, `#ffd54f`.
- `index.html` boot/title: gold border `#8a6d35`, credit/play border `#c9a227`,
  play text `#f5e7c1`, navy `#0b1226`/`#0a1626`, teal `#2dd4bf`, ivory `#f2ecdc`,
  loading fill gradient `#2dd4bf → #efd594`.
- DESIGN.md shipped accent `#ffd100`, bronze border `#6f5a2a`, static gold ramp
  `#4a2f10 #6b4517 #926321 #bc8732 #d8a645 #f0c86d #ffe5a3`; "gold is structural,
  never fills large surfaces".
- Recommendation for Lorencia: primary gold `#c8af7a`, bright/hover/loading
  `#efd594`, CTA fill `#e8c476` with ink text `#0a1626`, border bronze `#8a6d35`,
  on navy `#0b1226` + teal accent `#2dd4bf`. That is the exact homepage gold Stephen asked for.

## Mapping to Aether Online: Lorencia Solo Classic

Shell-now (Space, no engine change):
- Homepage before title with grouped left menu above (adapt: Play/Game/News/
  Community/Realms/Help; Store/Plus only if Stephen wants — sealed), header
  build-IDs strip, footer exactly as above with Lorencia lockup, stats row with
  honest `-`/solo values, realm pill, gallery background swap, Cinzel + gold tokens.
- Title left menu before Continue = same grouped menu; Options/Guide/Credits in
  navy/gilt/teal; loading bar `#2dd4bf→#efd594` in `#8a6d35` frame.
- Realm page 12 (2×6) + world page 100 + lobby per world with population/queue/
  congestion styling from realm select; 100 slots/realm (Stephen override vs 5).
- Journals: Book of Deeds/titles, Reliquary, campaign chapters, instance roster
  with capstone/warden art, professions 18 with 2-primary rule display,
  Combat Power + rarity colours on D4 sheet, Rootmark/World Level 1–9 display,
  lore tips on loading, patch notes/news view, credits/studio page.
- Skip-beginning-zone option in D4 creation; race grid 3-column phone, grouped
  Peoples of Boughs/Deep Roots naming pattern.

Engine-later (server/client rebuild):
- Real 12 realms × 100 worlds × 50 players, accounts, World Visit/Home World,
  queue/latency, dungeon finder, guilds/parties/mail/market/PvP/leaderboards,
  54 subclasses/12 schools distinct kits, tempering/masterworking/charms,
  professions crafting economy, seasons, housing, mounts/pets in-world,
  levels 1–720 in engine, store/Plus payments (legal first, Stephen decision).
