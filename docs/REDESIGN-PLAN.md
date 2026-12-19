# MU Online Solo Classic — Asset Redesign Plan (Blender)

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
