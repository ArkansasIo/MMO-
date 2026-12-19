# Lorencia: Solo Classic — Asset Redesign Plan (Blender)

Renamed by Stephen 2026-12-18: **Lorencia: Solo Classic** (was MU Online Solo Classic). Shell/menus/loading carry the new name; in-game bundle title unchanged this phase.

Stephen's direction (2026-12-18): redesign the game's assets/images in 3D with
Blender, for the phone version first (loading/title/icon layer), in-game models
after he judges the prototype. Style bar: his three cinematic dark-fantasy
reference images — hero class lineups under a colossal golden tree (images 1
and 3) and a monster/boss lineup in ruined cathedral (image 2): detailed
realistic armor/materials (fur, engraved plate, hooded mages with glowing
orbs/staves, gold knight, ranger with wolf, valkyrie, bard; necromancer with
green flame, blue mage with rune circle, dark knight with glowing runed
greatsword, antlered teal knight), glowing weapons/magic, fog, dramatic
golden light, wet reflective stone. MU classic identity (Dark Knight, wings,
Lorencia spirit) in that style. Original work only — the reference images are
a quality bar, never pasted into game assets.

**Status: prototype only.** Nothing redesigned is in the game yet. The in-game
3D models inside `web/shell_login.data` are NOT replaced. Stephen judges the
Dark Knight prototype first (his prototype-first rule); rollout follows his
approval.

## Asset inventory (verified in the clone, `src/client/Client/Data/`)

| Type | Count | Notes |
|---|---|---|
| `.bmd` models | 1,317 | Legacy MU model format (mesh + skeleton + animation) |
| `.OZJ` textures | 1,506 | JPEG-based with a small header |
| `.OZT` textures | 342 | TGA-based with a small header |
| `.wav` / `.mp3` | 278 / 18 | Sound/music |
| `.att`, `.map`, `.OZB`, `.bmp` | 24 / 12 / 8 / 14 | Terrain/height/light data |

By folder: Player 422 files (armor sets per class, e.g. `ArmorMale01..21`,
`ArmorElf*`, `ArmorClass*`, `Angel.bmd` wings), Monster 391
(`Monster01.bmd`…), NPC 138, Item 537 (weapons/armor/icons), Interface 96,
Skill 140, Effect 48, Object1 220 (Lorencia props; Object2–12 similar),
World1–12 (terrain), Logo 71. All of it is packed into the browser build's
`web/shell_login.data` (219,797,510 bytes, Git LFS).

## Deliverables in this folder

- `dark-knight-redesign-prototype.png` — 1920px cinematic render to judge.
- `dark-knight-redesign.glb` + `dark-knight-redesign.blend` +
  `make_dark_knight.py` — reproducible model (unrigged prototype; rig/clips
  are a later step, see below).
- `phone-assets/title_logo.png` — LORENCIA / SOLO CLASSIC 0.97K engraved-gold
  winged-emblem logo, transparent, 2400×920.
- `phone-assets/menu_panel.png` — dark stone + gold-trim panel, 1024×1024,
  9-slice friendly (uniform border, slice ≈96px).
- `phone-assets/loading_bar_frame.png` — ornate frame 1600×220, transparent
  fill window (x 104–1496, y 84–136) for animated gold fill underneath.
- `phone-assets/` — phone-version image layer with exact `web/` filenames:
  `preloader_screen_bg.jpg` (1920×1080), `preloader_panel_bg.jpg` (1024×1024),
  `favicon.png` (512×512), `icon-192.png` (192×192),
  `apple-touch-icon.png` (180×180), plus `phone_splash_portrait.jpg`
  (1170×2532). These swap into the phone Space directly; they do not change
  in-game models.
- This plan.

## Rollout (after prototype approval), mapped to Stephen's references

1. **Hero classes — like reference images 1 & 3.** One HQ Blender character
   per class at the Dark Knight prototype's bar, differentiated the way the
   references differentiate: Dark Knight (dragon plate, devil wings, glowing
   greatsword), Dark Wizard (hooded robe, glowing orb/staff, rune circle),
   Fairy Elf (ranger + wolf companion, bow), Magic Gladiator (gold/dark plate
   hybrid), Dark Lord (cape, command aura, raven/horse), Summoner (green
   flame, book), Rage Fighter (fur, bare arms, fist weapons). Armor sets
   (Dragon, Pad, Bone, Silk, etc.) as material/plate variants on shared
   class bodies, wings per class (Devil/Angel/Fairy), weapons with emissive
   rune/glow variants by excellent-option tier.
2. **Monsters & bosses — like reference image 2.** Lorencia/Noria/Dungeon
   roster first (Budge Dragon, Bull Fighter, Hound, Elite Bull, Giant,
   Skeleton, Larva, Hell Spider…), then bosses (Golden Dragon, Kundun,
   Phoenix, Hydra…) at the frost-giant/werewolf/golem/serpent/reaper
   presentation bar: fur/moss/rust materials, glowing eyes, foggy ruins.
3. **World & tiles.** Lorencia first: gate, church, fountain, bridges,
   houses, trees, terrain tiles with wet-stone/grass PBR-style materials,
   golden-tree landmark dressing, torch/brazier props; then Noria, Devias
   (snow), Dungeon, Atlans, Lost Tower, Tarkan, Icarus.
4. **Interface images.** Login/loading backgrounds (phone layer already
   started), class-select portraits from the HQ renders, item icons
   re-rendered from the new weapon/armor models, skill icons with glow
   variants, cursor/logo refresh.
5. **Effects.** Skill glows (Twisting Slash, Evil Spirit, Ice Storm…) as
   emissive geometry/particles matching the reference magic language.

Each stage: prototype → Stephen judges → batch. No stage rolls out on an
unapproved prototype.

## Honest integration path back into this game

Two different things must not be confused:

**A. Phone image layer (done in this prototype round, easy).** The Space
serves the game's `web/` files; swapping `preloader_*`, icons and splash
images is a file replacement. No engine change. Saves stay in browser
storage on that origin.

**B. In-game 3D models (NOT done, not yet proven).** The browser client is
the original C++ client compiled with Emscripten; its assets are preloaded
from `web/shell_login.data`, a virtual filesystem containing the legacy
`Data/` tree. Replacing in-game models means, per asset:

1. Author in Blender → export mesh/skeleton/animation.
2. Convert to **`.bmd`** (MU's binary model format: vertices, normals, UVs,
   bone assignments, animation frames) with textures as **`.OZJ`**
   (JPEG + header) / **`.OZT`** (TGA + header) at the exact paths/names the
   client expects (e.g. `Player/ArmorMaleXX.bmd` + its texture). Bone names,
   frame counts and action ranges must match what the client code drives,
   or animations break.
3. Rebuild the client preload package (`shell_login.data`) via the repo's
   Emscripten client build and re-verify in the browser (login → character
   select → Lorencia), watching file-size growth: HQ textures/models will
   inflate the 210 MB bundle, which matters on phone loading; a texture
   budget (e.g. 512–1024px per armor set) and model budget (phone-safe tri
   counts, decimated from the HQ sculpt) are required.
4. Server side (`muserver.wasm`) needs no art changes.

**Not yet proven:** no `.bmd` writer/converter has been built or tested in
this workspace yet; whether the repo's client build reproduces cleanly with
the available Emscripten toolchain is unverified; exact bone/action
compatibility for player armor is unverified; phone performance with HQ
assets is unverified. First integration proof should be ONE armor set
(Dark Knight Dragon set) end-to-end before any batch conversion.

**Alternative if `.bmd` conversion proves impractical:** keep the original
client for gameplay and use the redesigned Blender assets in the phone
version's presentation layer (loading, title, character-select portraits,
icons) plus a separate HQ viewer/lineup scene — but that is a fallback, not
the goal, and Stephen decides after seeing the prototype and the first
integration proof.

## Quality honesty

The references are painted/AI-cinematic images; real-time Blender output
from procedural modeling will not match their per-pixel detail (fur strands,
engraved filigree, cloth weave). The prototype aims at the same
presentation — silhouette, layered detailed armor, glowing weapon, fog,
golden light, wet stone — at a stylized-HQ level Stephen can judge. Closing
more of the gap needs sculpted detail (Blender sculpt + normal-map baking),
painted PBR textures, and rigging/animation work per character, which is
the rollout work above, not a one-render claim.

## World asset redesign (added 2026-12-18, Stephen: in-game world assets + 3D graphics)

Prototype-first, same rule: key-art prototypes Stephen judges before rollout.
**Shell/key-art now; in-bundle world replacement is the client-rebuild phase**
(see integration path B above — nothing here is inside `shell_login.data` yet).

### World key-art prototypes (`world/`, Blender, 1920×1080)

- `world/lorencia-golden-tree.png` — Lorencia town: colossal golden tree,
  gate arch, fountain plaza, church spire, wet stone, fog.
- `world/noria-forest.png` — Noria: mother tree, elf stilt houses, arched
  bridge over pond, standing stones, glowing mushrooms/fireflies.
- `world/devias-snow.png` — Devias: snow castle, frozen lake, pine forest,
  ice spires, aurora, braziers.
- Script: `world/make_world.py` (parametric scenes, reproducible).
- Still to prototype after Stephen judges these: Dungeon / Lost Tower
  (ruined cathedral, reference image 2), Atlans (underwater ruins), Tarkan,
  Icarus (sky islands/wings), Stadium, Blood Castle / Devil Square arenas.

### Per-map asset counts in the clone (verified inventory)

World props live in `Object1..12` (.bmd models + .OZJ/.OZT textures) and
terrain in `World1..12` (height/light/tile textures, no .bmd):

| Folder | Files | .bmd | .OZJ | .OZT | | Folder | Files | .bmd | .OZJ | .OZT |
|---|---|---|---|---|---|---|---|---|---|---|
| Object1 | 220 | 115 | 73 | 32 | | World1 | 19 | 0 | 10 | 4 |
| Object2 | 92 | 63 | 24 | 5 | | World2 | 15 | 0 | 10 | 0 |
| Object3 | 214 | 112 | 82 | 20 | | World3 | 24 | 0 | 17 | 2 |
| Object4 | 78 | 43 | 26 | 9 | | World4 | 18 | 0 | 10 | 3 |
| Object5 | 62 | 41 | 16 | 5 | | World5 | 18 | 0 | 13 | 0 |
| Object6 | 49 | 19 | 27 | 3 | | World6 | 31 | 0 | 23 | 2 |
| Object7 | 68 | 42 | 16 | 10 | | World7 | 19 | 0 | 12 | 2 |
| Object8 | 113 | 49 | 59 | 5 | | World8 | 17 | 0 | 12 | 0 |
| Object9 | 132 | 78 | 40 | 14 | | World9 | 19 | 0 | 12 | 2 |
| Object10 | 20 | 7 | 12 | 1 | | World10 | 16 | 0 | 11 | 1 |
| Object11 | 22 | 16 | 6 | 0 | | World11 | 9 | 0 | 3 | 2 |
| Object12 | 67 | 43 | 21 | 3 | | World12 | 20 | 0 | 12 | 4 |

(Object1/World1 ≈ Lorencia set in classic MU layout; exact folder↔map
mapping to confirm against client source during integration proof.)
Totals: 628 world-prop .bmd models + 402 prop textures; 145 terrain textures.

### World-asset pipeline (integration, not yet proven)

1. Author per-map kits in Blender (buildings, props, trees, terrain tiles)
   at the key-art bar; export GLB for review/phone viewer first.
2. Convert each prop to `.bmd` at its original path/name with `.OZJ`
   (JPEG+header) or `.OZT` (TGA+header) textures. Texture budget: terrain
   tiles 512×512, building/prop atlases 1024×1024 shared per map, hero
   landmarks 1024–2048; keep total bundle growth measured per map —
   phone loading already pulls a 210 MB bundle, so every map's redesign
   must report its size delta before it ships.
3. Terrain: repaint World tile/light textures at higher resolution in the
   same layout (`.att`/height data unchanged unless gameplay changes are
   approved — collision/height edits are a design decision, not art).
4. Repack `web/shell_login.data` via the Emscripten client build; verify
   login → character select → each redesigned map in browser; measure
   load time + FPS on phone.
5. First proof: ONE map (Lorencia) prop set end-to-end. Unproven until
   then: .bmd writer, client rebuild reproducibility, bundle size, phone
   performance (same caveats as character integration).

### Aethervale reference assets (Stephen's own studio art)

Pack at `aethervale-assets/` (prepared by another team; no manifest file
present yet at time of writing): 18 class images, 9 race images, 36 boss
images, 242 monster images (.webp). Use as reference/source art for the
class/race/boss/monster redesigns — silhouette, armor language, palette —
mapped onto Lorencia's 18 classes / 9 races and MU monster roster, in the
cinematic presentation of Stephen's three reference images. Original
Blender models authored from these references; the .webp images themselves
are not shipped as game textures without a deliberate decision.

### CGI texture set (`world/textures/`, tileable 1024×1024)

Direction (Stephen): new CGI graphics/textures based on his reference
graphics — Elden Ring + World of Warcraft + Dark Souls presentation
(gothic ruins, golden tree, saturated zones, dark mood) plus Norse mythology
(runes, Yggdrasil/golden tree, Asgard/Valhalla motifs, fjords/snow), all in
original expression. No ship, no MU branding in title/phone assets
(ship deliverable cancelled by Stephen 2026-12-18).

Generated by `world/make_textures.py` (periodic noise + wrap drawing,
seamless tiling verified on a 2×2 sheet):

| Texture | Maps / use |
|---|---|
| `lorencia_stone.jpg` | Lorencia plaza/walls, Dungeon, Lost Tower gothic stone |
| `marble_gold.jpg` | Lorencia church, Asgard/Valhalla halls, Atlantis/Atlans ruins |
| `dark_wood.jpg` | Noria houses/bridges, doors, ships' wood (world props only) |
| `wet_ground.jpg` | Lorencia fields, Dungeon floors, Tarkan paths |
| `devias_snow.jpg` | Devias snow/ice, fjord shores |
| `noria_forest_floor.jpg` | Noria moss/leaf floor, fairy glow flecks |
| `rune_stone.jpg` + `rune_stone_height.png` | Norse rune slabs, dungeon doors, Valhalla/Asgard props (height for normal/bump) |
| `golden_canopy.jpg` | Yggdrasil/golden-tree crowns, roofs, banners |

Integration: these are diffuse textures for the Blender kits first; in-bundle
use converts to `.OZJ`/`.OZT` at original paths (512 terrain / 1024 atlas
budget above). Shell/key-art now — not yet inside `shell_login.data`.
