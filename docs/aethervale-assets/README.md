# Aethervale asset pack for Lorencia: Solo Classic

Source: Stephen's repo `ArkansasIo/Aethrvaleonline-1.5`, `public/ui/3d/` (main),
fetched 2026-12-18 via the GitHub connector (repo is not anonymously cloneable;
connector access worked, no credentials needed from Stephen).
Originals: 401 WebP renders, 1408×1760 or 1152×2048, 252 MB total.
These are cinematic statue-style character renders on dark backgrounds —
portrait art, not rigged 3D models.

## Phone-ready pack (this folder)

| Folder | Count | Optimization | Size |
|--------|-------|--------------|------|
| `classes/` | 18 | max dim 1024px, WebP q80 | 1.40 MB |
| `races/` | 9 | max dim 1024px, WebP q80 | 0.64 MB |
| `bosses/` | 36 | max dim 1024px, WebP q80 | 3.09 MB |
| `monsters/` | 338 | max dim 512px, WebP q75 | 6.36 MB |
| **Total** | **401** | | **11.49 MB** |

`manifest.json` lists every file with dimensions, bytes, Aethervale name,
Lorencia mapping (classes/races), and suggested in-game uses.

Builder note: 11.5 MB is fine to lazy-load by screen (creation/selection load
classes+races ≈ 2 MB; bestiary/instances load monsters/bosses on demand).
Do not preload all 401 on the title screen.

## Where each category goes in Lorencia

- **classes/** — title-screen hero stage (rotate/selected class), character
  creation class portraits, character selection cards, D4 character sheet portrait.
- **races/** — character creation race portraits, selection cards, sheet portrait.
- **bosses/** — Instances screen boss art (90 instances: 30 dungeons / 20 raids /
  25 trials / 15 towers — 36 bosses cover raid/trial headline bosses first,
  reuse with different framing for the rest), Campaign chapter boss art, bestiary.
- **monsters/** — guide bestiary (338 entries), Campaign chapter art,
  Instances elite/trash art.

## Class mapping (Aethervale → Lorencia, archetype match)

einherjar→Dark Knight, valkyrie→Blade Master, skald→Dragon Knight,
galdr-mage→Dark Wizard, stormcaller→Soul Master, chronomancer→Grand Master,
wildhunter→Fairy Elf, beastmaster→Muse Elf, grovekeeper→High Elf,
spellblade→Magic Gladiator, shadowblade→Duel Master, dawnwarden→Dark Lord,
runepriest→Lord Emperor, necromancer→Summoner, voidbinder→Bloody Summoner,
berserker→Rage Fighter, artificer→Fist Master, warden→Grow Lancer.

Honest mismatches: skald (bard) as Dragon Knight, artificer as Fist Master,
and runepriest as Lord Emperor are archetype approximations — Stephen can
reassign; filenames keep the original Aethervale names either way.

## Race mapping (Aethervale → Lorencia)

aethborn→Lorencian, alfar→Noria Elf, jotunborn→Devias Frostborn,
vaettir-kin→Atlans Tideborn, draugr-touched→Tarkan Ashborn,
svartalfar→Icarus Skyborn, huldrefolk→Losttower Wraithborn,
skogfolk→Aida Verdant, dvergr→Kanturu Gearborn.

Honest mismatches: draugr-touched (undead) as Tarkan Ashborn (ember) and
svartalfar (dark elf) as Icarus Skyborn (sky) are weak fits; the Aethervale
set is Norse-flavoured while Lorencia races are map-flavoured. Stephen may
prefer renaming Lorencia races toward these looks, or reassigning.

## Spot-check (visual, 2026-12-18)

einherjar (winged-helm knight, sword+shield), alfar (elf archer),
boss-frost-queen (ice queen with staff), abyssal-maw (tentacled maw monster)
all render cleanly at pack resolution, consistent dark statue style that
matches Stephen's reference images.
