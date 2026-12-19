# Lorencia: Solo Classic — Systems Design Spec

Stephen's direction (2026-12-18): redesigned title screen UI, character creation with
**9 races × 18 classes**, renamed weapons/armors, **fairies 1–9**, **rarity 1–9**,
**90 instances total** (30 dungeons / 20 raids / 25 trials / 15 towers — total, not per type).

Status labels used throughout: **[SHELL]** = implementable in the phone Space shell now,
**[DATA]** = server/client data-file change + rebuild, **[ENGINE]** = new server/client code,
**[DESIGN]** = spec only, not yet buildable without the phase noted.

## Verified ground truth in this clone (checked 2026-12-18, not assumed)

- **Playable classes: exactly 4.** `src/server/Data/Character/DefaultClassInfo.txt` defines
  class 0 Dark Wizard, 1 Dark Knight, 2 Fairy Elf, 3 Magic Gladiator. There is **no**
  Dark Lord, Summoner, Rage Fighter, or Grow Lancer in server data (client code only has
  legacy DarkLord animation/sound references). Every other class below is a shell identity
  mapped onto one of these four until an [ENGINE] phase adds real classes.
- **Maps: 17** (`src/server/Data/MapManager.txt`): Lorencia, Dungeon, Devias, Noria,
  Lost Tower, Exile, Arena, Atlans, Tarkan, Devil Square 1, Icarus, Blood Castle 1–6.
  **No Aida, no Kanturu, no Chaos Castle** in this build — those anchors are [DESIGN]/[ENGINE].
- **Events present:** Blood Castle (`Data/Event/BloodCastle.dat`), Devil Square
  (`DevilSquare.dat`), invasions (`InvasionManager.dat`), Golden Archer bingo.
- **Item names live in two places:** server `src/server/Data/Item/Item.txt` (~286 named
  entries: swords, axes, maces, spears, bows, crossbows, staves, shields, 5 armor slots ×
  ~20 sets, 7 wings, orbs, pets, jewels, scrolls) and client `Client/Data/Local/Item.bmd`
  (binary table loaded at startup by `Item_LoadBMD`, see `src/client/src/Item/Item_Inventory.cpp`
  and `Scene_AssetLoad.cpp`). Renaming must change **both**, then rebuild server WASM +
  client WASM and repack `shell_login.data`. There is no ancient-item system in the data files.
- **Pets/helpers present:** Guardian Angel, Imp, Horn of Uniria, Horn of Dinorant, Pet Rudolph
  (Item.txt group 8). Fairy tiers map onto these first.

---

## 1. Nine races [SHELL presentation; passives are DESIGN/ENGINE]

Creation screen shows race + look + lean; the chosen race is saved in the shell and shown
on the title/character card. Stat leans/passives do **not** affect gameplay until server
support exists — the screen must say so in small print ("race identity; bonuses arrive in
a later phase") rather than implying live stats.

| # | Race | Look (Blender/portrait direction) | Stat lean | Racial passive (design) |
|---|------|-----------------------------------|-----------|--------------------------|
| 1 | Lorencian | Human knight-stock, engraved gold plate, fur cloak | Balanced STR/VIT | **Banner of Lorencia:** +5% HP, +5% zen found |
| 2 | Noria Elf | Tall, silver-green, leaf-etched leathers, long ears | AGI | **Forest Step:** +8% attack speed with bows, +5% move speed in Noria |
| 3 | Devias Frostborn | Pale blue skin, frost-rimed fur and iron | VIT/ENE | **Winter Blood:** +15% ice resist, cold slows on you halved |
| 4 | Atlans Tideborn | Teal scales at brow/arms, pearl and coral trim | ENE | **Deep Current:** +10% mana regen, +10% lightning resist |
| 5 | Tarkan Ashborn | Bronze-red skin, cracked ember tattoos | STR | **Ember Heart:** +10% fire damage, +15% fire resist |
| 6 | Icarus Skyborn | Feathered mantle, light bones, sky-silver armor | AGI/ENE | **High Wind:** +8% move speed, fall/knockback immunity |
| 7 | Losttower Wraithborn | Grey-violet, hooded, faint spectral glow | ENE | **Grave Whisper:** +10% curse/dark damage, +10% poison resist |
| 8 | Aida Verdant | Bark-and-moss armor, antler circlet, green glow | VIT/AGI | **Old Growth:** +1% HP regen/s out of combat, +10% poison resist |
| 9 | Kanturu Gearborn | Brass-and-iron grafted limbs, rune-etched plating | STR/VIT | **Ironbound:** +8% defense, durability loss halved |

Integration: [SHELL] cards/portraits/selection/save now. [ENGINE] server character record
gains a race field + passive hooks in stat calculation; client creation scene
(`src/client/src/Scene/Scene_CharSelect.cpp`) gains race models. Effort: shell days;
engine phase is the big one (protocol + save format + models).

## 2. Eighteen classes — role, weapon, honest mapping

The creation screen lists all 18 with role/weapon and a visible **"plays as"** line naming
the real 0.97k class underneath. Advancement names (Blade Master etc.) are presented as
the hero's path/title; distinct skills/stats per class are [ENGINE].

| # | Class | Role | Weapon | Plays as (real class) |
|---|-------|------|--------|------------------------|
| 1 | Dark Knight | Melee tank/DPS | Sword + shield | **Dark Knight** (real) |
| 2 | Blade Master | Dual-blade DPS | Two swords | Dark Knight |
| 3 | Dragon Knight | Heavy bruiser | Greatsword/axe | Dark Knight |
| 4 | Dark Wizard | AoE caster | Staff | **Dark Wizard** (real) |
| 5 | Soul Master | Burst caster | Staff + orb | Dark Wizard |
| 6 | Grand Master | Archmage, party buffs | Grand staff | Dark Wizard |
| 7 | Fairy Elf | Ranged + support | Bow | **Fairy Elf** (real) |
| 8 | Muse Elf | Buffer/healer archer | Bow + orb | Fairy Elf |
| 9 | High Elf | Elite sniper | Great bow | Fairy Elf |
| 10 | Magic Gladiator | Spellblade hybrid | Sword + staff | **Magic Gladiator** (real) |
| 11 | Duel Master | Arena duelist | Rune blade | Magic Gladiator |
| 12 | Dark Lord | Commander, pet + buffs | Scepter | Magic Gladiator (closest hybrid; no DL in build) |
| 13 | Lord Emperor | Sovereign commander | Imperial scepter | Magic Gladiator |
| 14 | Summoner | Pet caster, curses | Book/staff | Dark Wizard |
| 15 | Bloody Summoner | Blood-magic summoner | Blood staff | Dark Wizard |
| 16 | Rage Fighter | Fist fighter | Claws/gloves | Dark Knight |
| 17 | Fist Master | Combo striker | War fists | Dark Knight |
| 18 | Grow Lancer | Spear lancer | Lance | Dark Knight (spears exist in Item.txt) |

Integration: [SHELL] creation grid, portraits, "plays as" labels, saved identity now.
[DATA] class title strings. [ENGINE] real new classes = DefaultClassInfo rows + skill
tables (`Data/Skill/Skill.txt`) + client models/animations per class — the largest phase
in this doc; do Dark Lord first (legacy client references exist), Summoner second.

## 3. Renamed weapons & armors

**Where names live (exact):** server `src/server/Data/Item/Item.txt` (quoted Name column)
and client `src/client/Client/Data/Local/Item.bmd` (binary; regenerated via the client's
`Item_SaveBMD` path in `Scene_AssetLoad.cpp`). A rename ships only when both change and
both WASMs rebuild + `shell_login.data` repacks. Shell-only renaming would desync tooltips.

**Naming rules for the full pass:** keep the tier ladder readable (a player must still see
which set is stronger); Lorencia-flavored prefixes from place/material/myth (Lorencia,
Noria, Devias, Atlans, Tarkan, Icarus, Aida, Kanturu, golden tree, ember, frost, tide,
ash, sky, grave, verdant, gear); weapons get a deed-name at top tiers; armor sets rename
as a family (Helm/Armor/Pants/Gloves/Boots share the family name); never rename jewels/
potions/scrolls in phase 1 (players search by those names); keep old name in the guide
("formerly Black Dragon") for one release.

### Rename table — main lines (old → new)

Weapons:
| Old | New |
|---|---|
| Kris | Lorencian Kris |
| Short Sword | Squire's Short Sword |
| Rapier | Noria Rapier |
| Katana | Ashborn Katana |
| Sword of Assassin | Wraithborn Assassin Sword |
| Blade | Lorencia Blade |
| Gladius | Arena Gladius |
| Falchion | Tarkan Falchion |
| Serpent Sword | Atlans Serpent Sword |
| Sword of Salamander | Ember Salamander Sword |
| Light Saber | Skyborn Lightblade |
| Legendary Sword | Sword of the Golden Tree |
| Heliacal Sword | Dawnstar Sword |
| Double Blade | Twin Lorencia Blades |
| Lightning Sword | Stormcaller Sword |
| Giant Sword | Gearborn Giant Sword |
| Sword of Destruction | Ruinblade of Tarkan |
| Dark Breaker | Gravebreaker |
| Thunder Blade | Thunder of Icarus |
| Divine Sword of Archangel | Archangel's Lorencia Blade |
| Knight Blade | Knight-Captain's Blade |
| Rune Blade | Kanturu Rune Blade |
| Crimson Knight Blade | Crimson Knight-Captain's Blade |
| Crescent Axe | Crescent Moon Axe of Noria |
| Chaos Dragon Axe | Chaos Dragon Axe of the Deep |
| Mace of the King | Mace of the Lorencian King |
| Dragon Spear / Dragon Lance | Dragon Spear of Tarkan / Dragon Lance of Icarus |
| Bill of Balrog | Bill of the Ashen Balrog |
| Celestial Bow | Celestial Bow of the Golden Tree |
| Saint Crossbow | Saint's Crossbow of Lorencia |
| Divine Crossbow of Archangel | Archangel's Lorencia Crossbow |
| Gorgon Staff | Gorgon Staff of Lost Tower |
| Staff of Resurrection | Staff of the Verdant Return |
| Chaos Lightning Staff | Chaos Storm Staff |
| Staff of Destruction | Staff of Ruin |
| Dragon Soul Staff | Dragon Soul Staff of Atlans |
| Divine Staff of Archangel | Archangel's Lorencia Staff |

Armor families (apply to all five pieces):
| Old family | New family |
|---|---|
| Bronze | Lorencian Bronze |
| Dragon (low) | Young Dragon |
| Pad | Acolyte's Pad |
| Legendary | Golden Tree |
| Bone | Graveborn Bone |
| Leather | Noria Leather |
| Scale | Tideborn Scale |
| Sphinx | Losttower Sphinx |
| Brass | Kanturu Brass |
| Plate | Lorencian Plate |
| Vine | Verdant Vine |
| Silk | Noria Silk |
| Wind | Skyborn Wind |
| Spirit | Wraithborn Spirit |
| Guardian | Guardian of Lorencia |
| Storm Crow | Storm Crow of Icarus |
| Black Dragon | Black Dragon of Tarkan |
| Dark Phoenix | Dark Phoenix of the Ashes |
| Grand Soul | Grand Soul of Lost Tower |
| Divine | Divine of the Golden Tree |
| Thunder Hawk | Thunder Hawk of Devias |
| Great Dragon | Great Dragon of the Deep |

Wings: Wings of Elf→Wings of Noria; Heaven→Wings of the Golden Tree; Satan→Wings of the
Ashen Deep; Spirits→Wings of the Wraithborn; Soul→Wings of the Grand Soul; Dragon→Wings
of the Great Dragon; Darkness→Wings of the Lost Tower.

Integration/effort: [DATA] rename pass in Item.txt + Item.bmd regeneration + dual WASM
rebuild + asset repack. Blockers: Item.bmd tooling must be verified (is there an editor/
converter in repo, or only the client's save path?); name length limits in the binary
table unknown until tested; save compatibility is fine (items keyed by index, not name —
verify in server save code before shipping).

## 4. Fairies 1–9

Nine companion tiers, shown in shell collection screen [SHELL]; in-game they ride the
existing pet slot. Tiers 1–2 map to real items today; 3–9 are [DATA]/[ENGINE] (new pet
items using the Custom item mechanism already in Item.txt, e.g. Pet Rudolph's custom
model folder pattern).

| Tier | Fairy | Look | Buff (design, scales) | Maps to |
|---|---|---|---|---|
| 1 | Pebble Sprite | Grey-green moth wings | +3% defense | Guardian Angel (real item) |
| 2 | Ember Imp | Red imp, coal glow | +5% damage | Imp (real item) |
| 3 | Noria Leaf Fairy | Leaf wings, green light | +5% HP, +3% move speed | New pet item [DATA] |
| 4 | Devias Frost Fairy | Ice-crystal wings | +8% ice resist, slows attackers | New pet item |
| 5 | Atlans Tide Fairy | Pearl/teal, bubble trail | +8% mana regen, +5% lightning resist | New pet item |
| 6 | Tarkan Ash Fairy | Ember wings, ash trail | +8% fire damage | New pet item |
| 7 | Icarus Sky Fairy | White-gold feather wings | +8% move/attack speed | New pet item |
| 8 | Losttower Grave Fairy | Violet spectral wings | +10% dark damage, lifesteal 2% | New pet item |
| 9 | Golden Tree Fairy | Radiant gold, branch crown | +12% all stats, +10% EXP/zen | New pet item, raid drop |

Mounts stay separate: Horn of Uniria / Horn of Dinorant already exist.
Integration: buffs need server pet-effect hooks [ENGINE] unless existing Angel/Imp
effects are data-driven (verify in GameServer pet code); models via Blender → custom
item folders [DATA]; drop sources in §6.

## 5. Rarity 1–9

Layers **on top of** existing systems, does not replace them: +0..+11 enhancement and
excellent options stay; rarity is a separate roll shown as name color + tier gem.
No ancient system exists in this build, so rarity fills that slot.

| Tier | Name | Color | Stat multiplier (design) | Typical source |
|---|---|---|---|---|
| 1 | Common | Grey | ×1.00 | Any drop |
| 2 | Fine | White | ×1.05 | Field elites |
| 3 | Rare | Blue | ×1.12 | Dungeons |
| 4 | Heroic | Purple | ×1.20 | Trials, Blood Castle |
| 5 | Epic | Magenta | ×1.30 | Devil Square, raids |
| 6 | Legendary | Orange | ×1.45 | Raids, invasions |
| 7 | Mythic | Red | ×1.65 | High raids/towers |
| 8 | Celestial | Cyan-gold | ×1.90 | Top towers, world bosses |
| 9 | Lorencian | Radiant gold | ×2.20 | Final raids, Golden Tree events |

Integration: [SHELL] rarity colors/legend in guide + creation/loot presentation now.
[ENGINE] real rarity = item instance field in server + drop-rate tables
(`Data/Item/ItemDrop.txt`, `ItemOptionRate.txt` are the natural homes) + client tooltip
color. Save-format change; phase after renames. Drop chances design: T3 8%, T4 3%,
T5 1%, T6 0.3%, T7 0.08%, T8 0.02%, T9 0.005% of eligible drops, pity counter per
instance type (design only).


## 6. Ninety instances — TOTAL (30 dungeons / 20 raids / 25 trials / 15 towers)

90 total, **not** 90 per type (Stephen's standing split). Party column is solo-first:
every instance is tuned for 1 player + up to 3 NPC companions (healer/tank/DPS heroes
from the shell roster); listed size is the design cap if real co-op ever lands.
Anchors marked * (Aida, Kanturu, Chaos Castle) do not exist in this build's 17 maps —
those instances are [DESIGN] until maps are added. Rarity = highest tier that can drop;
Fairy = fairy tier that can drop there (see §4–5).

### Dungeons (30)

| # | Instance | Anchor | Level | Party | Boss | Rarity ≤ | Fairy |
|---|----------|--------|-------|-------|------|----------|-------|
| 1 | Cellars of Lorencia | Lorencia | 10–25 | 1 (+NPCs) | Warlord of Lorencia | T3 | T1 |
| 2 | Rat King's Warren | Noria | 22–37 | 1 (+NPCs) | Matriarch of Noria | T3 | — |
| 3 | Noria Spider Hollow | Devias | 34–49 | 1 (+NPCs) | Giant of Devias | T3 | — |
| 4 | Frostbite Mines | Dungeon | 46–61 | 1 (+NPCs) | Archlich of Dungeon | T3 | T2 |
| 5 | Devias Ice Caves | Atlans | 58–73 | 1 (+NPCs) | Balrog of Atlans | T3 | — |
| 6 | Sunken Stair of Atlans | Lost Tower | 70–85 | 1 (+NPCs) | Roc of Lost Tower | T3 | — |
| 7 | Coral Crypts | Tarkan | 82–97 | 1 (+NPCs) | Treant of Tarkan | T3 | T3 |
| 8 | Lost Tower Vaults | Icarus | 94–109 | 1 (+NPCs) | Titan of Icarus | T4 | — |
| 9 | Wraith Library | Aida* | 106–121 | 1 (+NPCs) | Champion of Aida | T4 | — |
| 10 | Tarkan Ash Pits | Kanturu* | 118–133 | 1 (+NPCs) | Wraith King of Kanturu | T4 | T4 |
| 11 | Ember Forge Depths | Blood Castle | 130–145 | 1 (+NPCs) | Dragon of Blood Castle | T4 | — |
| 12 | Icarus Cloud Docks | Devil Square | 142–157 | 1 (+NPCs) | Phoenix of Devil Square | T4 | — |
| 13 | Sky Pirate Roost | Chaos Castle* | 154–169 | 1 (+NPCs) | Golem of Chaos Castle | T4 | T5 |
| 14 | Aida Root Maze* | Arena | 166–181 | 1 (+NPCs) | Hydra of Arena | T4 | — |
| 15 | Verdant Hollow* | Exile | 178–193 | 1 (+NPCs) | Reaper of Exile | T5 | — |
| 16 | Kanturu Gearworks* | Lorencia | 190–205 | 1 (+NPCs) | Warlord of Lorencia | T5 | T6 |
| 17 | Clockwork Sewers* | Noria | 202–217 | 1 (+NPCs) | Matriarch of Noria | T5 | — |
| 18 | Blood Castle Gatehouse | Devias | 214–229 | 1 (+NPCs) | Giant of Devias | T5 | — |
| 19 | Crimson Chapel | Dungeon | 226–241 | 1 (+NPCs) | Archlich of Dungeon | T5 | T7 |
| 20 | Devil Square Undercroft | Atlans | 238–253 | 1 (+NPCs) | Balrog of Atlans | T5 | — |
| 21 | Chaos Castle Cells* | Lost Tower | 250–265 | 1 (+NPCs) | Roc of Lost Tower | T5 | — |
| 22 | Arena Beast Pens | Tarkan | 262–277 | 1 (+NPCs) | Treant of Tarkan | T6 | T8 |
| 23 | Exile's Prison | Icarus | 274–289 | 1 (+NPCs) | Titan of Icarus | T6 | — |
| 24 | Golden Tree Roots | Aida* | 286–301 | 1 (+NPCs) | Champion of Aida | T6 | — |
| 25 | Goblin Toll Road | Kanturu* | 298–313 | 1 (+NPCs) | Wraith King of Kanturu | T6 | T9 |
| 26 | Bandit Stockade | Blood Castle | 310–325 | 1 (+NPCs) | Dragon of Blood Castle | T6 | — |
| 27 | Drowned Bell Tower | Devil Square | 322–337 | 1 (+NPCs) | Phoenix of Devil Square | T6 | — |
| 28 | Mirror Halls of Devias | Chaos Castle* | 334–349 | 1 (+NPCs) | Golem of Chaos Castle | T6 | T9 |
| 29 | Dragon's Hoard Approach | Arena | 346–361 | 1 (+NPCs) | Hydra of Arena | T7 | — |
| 30 | Throne of the Ashen King | Exile | 358–373 | 1 (+NPCs) | Reaper of Exile | T7 | — |

### Raids (20)

| # | Instance | Anchor | Level | Party | Boss | Rarity ≤ | Fairy |
|---|----------|--------|-------|-------|------|----------|-------|
| 1 | Siege of Lorencia Gate | Lorencia | 80–95 | 1 (+NPCs, cap 12) | Warlord of Lorencia | T5 | T1 |
| 2 | The Golden Tree Burns | Noria | 98–113 | 1 (+NPCs, cap 12) | Matriarch of Noria | T5 | — |
| 3 | Frost Giant of Devias | Devias | 116–131 | 1 (+NPCs, cap 12) | Giant of Devias | T5 | — |
| 4 | Leviathan of Atlans | Dungeon | 134–149 | 1 (+NPCs, cap 12) | Archlich of Dungeon | T5 | T2 |
| 5 | Archlich of Lost Tower | Atlans | 152–167 | 1 (+NPCs, cap 12) | Balrog of Atlans | T5 | — |
| 6 | Ashen Balrog of Tarkan | Lost Tower | 170–185 | 1 (+NPCs, cap 12) | Roc of Lost Tower | T6 | — |
| 7 | Storm Roc of Icarus | Tarkan | 188–203 | 1 (+NPCs, cap 12) | Treant of Tarkan | T6 | T3 |
| 8 | Elder Treant of Aida* | Icarus | 206–221 | 1 (+NPCs, cap 12) | Titan of Icarus | T6 | — |
| 9 | Gear Titan of Kanturu* | Aida* | 224–239 | 1 (+NPCs, cap 12) | Champion of Aida | T6 | — |
| 10 | Blood Castle Throne | Kanturu* | 242–257 | 1 (+NPCs, cap 12) | Wraith King of Kanturu | T6 | T4 |
| 11 | Devil Square Incursion | Blood Castle | 260–275 | 1 (+NPCs, cap 12) | Dragon of Blood Castle | T7 | — |
| 12 | Chaos Castle Crown War* | Devil Square | 278–293 | 1 (+NPCs, cap 12) | Phoenix of Devil Square | T7 | — |
| 13 | Arena Champion's Fall | Chaos Castle* | 296–311 | 1 (+NPCs, cap 12) | Golem of Chaos Castle | T7 | T5 |
| 14 | Exile Warlord | Arena | 314–329 | 1 (+NPCs, cap 12) | Hydra of Arena | T7 | — |
| 15 | Nine Fairies' Trial | Exile | 332–347 | 1 (+NPCs, cap 12) | Reaper of Exile | T7 | — |
| 16 | Dragon of the Deep | Lorencia | 350–365 | 1 (+NPCs, cap 12) | Warlord of Lorencia | T8 | T6 |
| 17 | Phoenix Reborn | Noria | 368–383 | 1 (+NPCs, cap 12) | Matriarch of Noria | T8 | — |
| 18 | Wraith King's Court | Devias | 386–401 | 1 (+NPCs, cap 12) | Giant of Devias | T8 | — |
| 19 | The Gearborn Rebellion* | Dungeon | 404–419 | 1 (+NPCs, cap 12) | Archlich of Dungeon | T8 | T7 |
| 20 | Final Dawn over Lorencia | Atlans | 422–437 | 1 (+NPCs, cap 12) | Balrog of Atlans | T8 | — |

### Trials (25)

| # | Instance | Anchor | Level | Party | Boss | Rarity ≤ | Fairy |
|---|----------|--------|-------|-------|------|----------|-------|
| 1 | Trial of the Squire | Lorencia | 30–45 | 1 (+NPCs, cap 6) | Warlord of Lorencia | T4 | T1 |
| 2 | Trial of Leaves | Noria | 44–59 | 1 (+NPCs, cap 6) | Matriarch of Noria | T4 | — |
| 3 | Trial of Frost | Devias | 58–73 | 1 (+NPCs, cap 6) | Giant of Devias | T4 | — |
| 4 | Trial of Tides | Dungeon | 72–87 | 1 (+NPCs, cap 6) | Archlich of Dungeon | T4 | T2 |
| 5 | Trial of Ash | Atlans | 86–101 | 1 (+NPCs, cap 6) | Balrog of Atlans | T4 | — |
| 6 | Trial of Winds | Lost Tower | 100–115 | 1 (+NPCs, cap 6) | Roc of Lost Tower | T4 | — |
| 7 | Trial of Graves | Tarkan | 114–129 | 1 (+NPCs, cap 6) | Treant of Tarkan | T5 | T3 |
| 8 | Trial of Roots | Icarus | 128–143 | 1 (+NPCs, cap 6) | Titan of Icarus | T5 | — |
| 9 | Trial of Gears | Aida* | 142–157 | 1 (+NPCs, cap 6) | Champion of Aida | T5 | — |
| 10 | Trial of Blood | Kanturu* | 156–171 | 1 (+NPCs, cap 6) | Wraith King of Kanturu | T5 | T4 |
| 11 | Trial of Chaos | Blood Castle | 170–185 | 1 (+NPCs, cap 6) | Dragon of Blood Castle | T5 | — |
| 12 | Trial of the Arena | Devil Square | 184–199 | 1 (+NPCs, cap 6) | Phoenix of Devil Square | T5 | — |
| 13 | Trial of Exile | Chaos Castle* | 198–213 | 1 (+NPCs, cap 6) | Golem of Chaos Castle | T6 | T5 |
| 14 | Trial of Dawn | Arena | 212–227 | 1 (+NPCs, cap 6) | Hydra of Arena | T6 | — |
| 15 | Trial of Dusk | Exile | 226–241 | 1 (+NPCs, cap 6) | Reaper of Exile | T6 | — |
| 16 | Trial of Storms | Lorencia | 240–255 | 1 (+NPCs, cap 6) | Warlord of Lorencia | T6 | T6 |
| 17 | Trial of Embers | Noria | 254–269 | 1 (+NPCs, cap 6) | Matriarch of Noria | T6 | — |
| 18 | Trial of Mirrors | Devias | 268–283 | 1 (+NPCs, cap 6) | Giant of Devias | T6 | — |
| 19 | Trial of Chains | Dungeon | 282–297 | 1 (+NPCs, cap 6) | Archlich of Dungeon | T7 | T7 |
| 20 | Trial of Wings | Atlans | 296–311 | 1 (+NPCs, cap 6) | Balrog of Atlans | T7 | — |
| 21 | Trial of Thorns | Lost Tower | 310–325 | 1 (+NPCs, cap 6) | Roc of Lost Tower | T7 | — |
| 22 | Trial of Stars | Tarkan | 324–339 | 1 (+NPCs, cap 6) | Treant of Tarkan | T7 | T8 |
| 23 | Trial of the Deep | Icarus | 338–353 | 1 (+NPCs, cap 6) | Titan of Icarus | T7 | — |
| 24 | Trial of the Crown | Aida* | 352–367 | 1 (+NPCs, cap 6) | Champion of Aida | T7 | — |
| 25 | Trial of the Golden Tree | Kanturu* | 366–381 | 1 (+NPCs, cap 6) | Wraith King of Kanturu | T8 | T9 |

### Towers (15)

| # | Instance | Anchor | Level | Party | Boss | Rarity ≤ | Fairy |
|---|----------|--------|-------|-------|------|----------|-------|
| 1 | Tower of Lorencia | Lorencia | 50–65 | 1 (+NPCs, cap 4) | Warlord of Lorencia | T5 | T1 |
| 2 | Tower of Noria | Noria | 70–85 | 1 (+NPCs, cap 4) | Matriarch of Noria | T5 | — |
| 3 | Tower of Devias | Devias | 90–105 | 1 (+NPCs, cap 4) | Giant of Devias | T5 | — |
| 4 | Tower of Atlans | Dungeon | 110–125 | 1 (+NPCs, cap 4) | Archlich of Dungeon | T6 | T2 |
| 5 | Lost Tower Ascent | Atlans | 130–145 | 1 (+NPCs, cap 4) | Balrog of Atlans | T6 | — |
| 6 | Tower of Tarkan | Lost Tower | 150–165 | 1 (+NPCs, cap 4) | Roc of Lost Tower | T6 | — |
| 7 | Tower of Icarus | Tarkan | 170–185 | 1 (+NPCs, cap 4) | Treant of Tarkan | T7 | T3 |
| 8 | Tower of Aida* | Icarus | 190–205 | 1 (+NPCs, cap 4) | Titan of Icarus | T7 | — |
| 9 | Tower of Kanturu* | Aida* | 210–225 | 1 (+NPCs, cap 4) | Champion of Aida | T7 | — |
| 10 | Blood Tower | Kanturu* | 230–245 | 1 (+NPCs, cap 4) | Wraith King of Kanturu | T8 | T4 |
| 11 | Devil Tower | Blood Castle | 250–265 | 1 (+NPCs, cap 4) | Dragon of Blood Castle | T8 | — |
| 12 | Chaos Tower* | Devil Square | 270–285 | 1 (+NPCs, cap 4) | Phoenix of Devil Square | T8 | — |
| 13 | Arena Tower | Chaos Castle* | 290–305 | 1 (+NPCs, cap 4) | Golem of Chaos Castle | T9 | T5 |
| 14 | Exile Tower | Arena | 310–325 | 1 (+NPCs, cap 4) | Hydra of Arena | T9 | — |
| 15 | Tower of the Golden Tree | Exile | 330–345 | 1 (+NPCs, cap 4) | Reaper of Exile | T9 | — |

**Integration, honest:** Blood Castle 1–6 and Devil Square already exist as events
(`Data/Event/BloodCastle.dat`, `DevilSquare.dat`) and invasions exist
(`InvasionManager.dat`) — those are reskin/rename/reward-table work [DATA]. Everything
else needs an instance system the server does not have: private map copies, boss scripts,
lockouts, NPC party AI [ENGINE]. **First 10 playable-phase candidates:** Blood Castle
Gatehouse/Crimson Chapel/Blood Castle Throne (existing BC), Devil Square Undercroft/
Incursion (existing DS), Cellars of Lorencia, Dungeon Vaults (Lost Tower Vaults),
Siege of Lorencia Gate (invasion reskin), Trial of the Squire, Tower of Lorencia
(Arena/Exile map reuse). Shell Instances roster screen lists all 90 with lock state
[SHELL] now; entries unlock in the journal as phases land — never show a fake "enter"
button for unbuilt instances.


## 7. Story campaign — 12 acts, 50 chapters (original Lorencia story)

Original story: the Golden Tree that shelters Lorencia is waking — and something
under the continent is waking with it. Nine fairy courts scatter, the old maps
darken one by one, and a solo hero with NPC companions rekindles each region.
Not copied MU lore text; classic map names are anchors only.

Gating: each act unlocks its instances (§6), one fairy tier (§4), and raises the
rarity ceiling (§5) — Act I: T1 fairy/T3 rarity → Act XII: T9 fairy/T9 Lorencian.
NPC party beats: companions join at chapter ends (healer Act I, tank Act II,
DPS Act IV, wildcard Act VII), with camp dialogue between chapters.

### Act I — The Golden Tree Wakes · Lorencia/Noria · Lv 1–40

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 1 | First Light | Lorencia | Matriarch | — |
| 2 | The Toll Road | Lorencia | Giant | — |
| 3 | Wolves at the Gate | Lorencia | Archlich | — |
| 4 | The Sprite's Plea | Lorencia | Balrog | — |
| 5 | Roots of Gold | Lorencia | Roc | Fairy T1 |

### Act II — Frost over Devias · Devias/Dungeon · Lv 40–80

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 6 | Snowblind | Devias | Treant | — |
| 7 | The Frozen Bell | Devias | Titan | — |
| 8 | Mines of Teeth | Devias | Champion | — |
| 9 | The Frost Giant Stirs | Devias | Wraith King | Fairy T2 |

### Act III — The Drowned Bell · Atlans · Lv 80–120

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 10 | Low Tide | Atlans | Dragon | — |
| 11 | Coral Crypts | Atlans | Phoenix | — |
| 12 | The Drowned Choir | Atlans | Golem | — |
| 13 | Leviathan's Shadow | Atlans | Hydra | Fairy T3 |

### Act IV — Library of the Dead · Lost Tower · Lv 120–160

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 14 | Dust and Tomes | Lost Tower | Reaper | — |
| 15 | The Wraith Librarian | Lost Tower | Warlord | — |
| 16 | Mirror Halls | Lost Tower | Matriarch | — |
| 17 | The Archlich Wakes | Lost Tower | Giant | Fairy T4 |

### Act V — Ashes of Tarkan · Tarkan · Lv 160–200

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 18 | Ashfall | Tarkan | Archlich | — |
| 19 | Ember Forge | Tarkan | Balrog | — |
| 20 | The Balrog's Tithe | Tarkan | Roc | — |
| 21 | Phoenix Egg | Tarkan | Treant | Fairy T5 |

### Act VI — Wings over Icarus · Icarus · Lv 200–240

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 22 | Cloud Docks | Icarus | Titan | — |
| 23 | Sky Pirates | Icarus | Champion | — |
| 24 | The Storm Roc | Icarus | Wraith King | — |
| 25 | Wings of the Fallen | Icarus | Dragon | Fairy T6 |

### Act VII — Blood and Chaos · Blood Castle/Devil Square · Lv 240–280

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 26 | The Crimson Chapel | Blood Castle | Phoenix | — |
| 27 | Devil's Invitation | Blood Castle | Golem | — |
| 28 | Throne of Blood | Blood Castle | Hydra | — |
| 29 | Incursion | Blood Castle | Reaper | Fairy T7 |

### Act VIII — The Verdant Deep · Aida* · Lv 280–320

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 30 | Root Maze | Aida* | Warlord | — |
| 31 | The Verdant Hollow | Aida* | Matriarch | — |
| 32 | Elder Treant | Aida* | Giant | — |
| 33 | Heart of Aida | Aida* | Archlich | Fairy T8 |

### Act IX — Gears of Kanturu · Kanturu* · Lv 320–360

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 34 | Gearworks | Kanturu* | Balrog | — |
| 35 | Clockwork Sewers | Kanturu* | Roc | — |
| 36 | The Gear Titan | Kanturu* | Treant | — |
| 37 | Rebellion of Iron | Kanturu* | Titan | Fairy T9 |

### Act X — Crown of Chaos · Chaos Castle*/Arena · Lv 360–400

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 38 | Cells of Chaos | Chaos Castle* | Champion | — |
| 39 | Arena of Crowns | Chaos Castle* | Wraith King | — |
| 40 | Crown War | Chaos Castle* | Dragon | — |
| 41 | The Champion Falls | Chaos Castle* | Phoenix | Fairy T9 |

### Act XI — Exile of the Nine · Exile/all maps · Lv 400–450

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 42 | Nine Fairies Scattered | Exile | Golem | — |
| 43 | Courts of the Wraith King | Exile | Hydra | — |
| 44 | Dragon of the Deep | Exile | Reaper | — |
| 45 | The Long Night | Exile | Warlord | Fairy T9 |

### Act XII — Final Dawn · Lorencia/Golden Tree · Lv 450–500

| Ch | Chapter | Zone | Boss beat | Unlocks |
|----|---------|------|-----------|---------|
| 46 | Siege of Lorencia | Lorencia | Matriarch | — |
| 47 | The Tree Burns | Lorencia | Giant | — |
| 48 | Nine Fairies United | Lorencia | Archlich | — |
| 49 | Final Dawn | Lorencia | Balrog | — |
| 50 | Lorencia Eternal | Lorencia | Roc | Fairy T9 |

**Integration, honest:** quest data exists server-side (`Data/Quest/Quest.txt`,
`QuestObjective.txt`, `QuestReward.txt` — NPC-giver, kill-count objectives, level gates,
prerequisite chains) and client text/dialogue is binary (`Client/Data/Local/Quest.bmd`,
`Dialog_Eng.bmd`, `Text_Eng.bmd`). So: [SHELL] campaign journal now — act/chapter list,
story text, unlock tracker, companion roster, saved progress. [DATA] Act 1 main quests
authored into Quest.txt chain + dialogue BMD regeneration + rebuilds. [ENGINE] cutscenes,
instanced story beats, NPC companion AI. Rollout: Act 1 first (5 chapters, Lorencia/
Noria, existing maps/NPCs), then one act per phase; Acts VIII–X wait on Aida/Kanturu/
Chaos Castle maps.


## 8. Quest & side quest redesign

**Main chain:** one main quest per chapter (50 total, §7), chained by prerequisite
(Quest.txt `RequireIndex` already supports this), level-gated, ending in the chapter
boss beat. Rewards: renamed gear piece at rarity = act ceiling, fairy tier at act end.

**Side quest types** (per act, repeatable structure solo-first):
| Type | Loop | Per act | Rewards |
|------|------|---------|---------|
| Hunt | Kill X of a monster family | 6 | Zen, potions, Fine/Rare gear |
| Gather | Collect drops/herbs/ore | 4 | Crafting mats, jewels |
| Escort | Protect NPC caravan/hero | 2 | Rare/Heroic gear |
| Bounty | Named elite/boss mark | 3 | Heroic+ gear, bounty tokens |
| Dungeon | Clear instance (§6) | 3 | Rarity-ceiling loot |
| Fairy bond | Feed/train/play with fairy | 2 | Fairy XP, bond cosmetics |
| Crafting | Forge renamed gear set piece | 2 | Set piece, rarity upgrade chance |
| World event | Invasion/Golden Archer/BC/DS | 2 | Event tokens, fairy shards |

Counts: 24 side quests per act × 12 acts = 288 side quests + 50 main = 338 quests
design total. **Repeatables:** dailies = 3 rotating (hunt/bounty/dungeon), weeklies =
1 raid + 1 tower + fairy bond; solo-tuned, NPC party allowed, no grouping required.
Rewards scale by act rarity ceiling (§5); fairy shards from events craft fairy tiers.

**Tracker/journal [SHELL]:** campaign journal with act/chapter tree, main quest pinned,
side quests by type/zone, daily/weekly reset timers, reward preview with rarity colors,
fairy collection page. Progress saved in shell until server quest state is authoritative.

**Integration, honest:** existing engine pieces — `Data/Quest/Quest.txt` (giver NPC,
prereq chain, level gates), `QuestObjective.txt` (kill-count objectives),
`QuestReward.txt`; client `Quest.bmd`/`Dialog_Eng.bmd` binary text. Kill-count and
talk-to quests are [DATA] today. Gather/escort/bounty/crafting/fairy-bond objectives,
daily/weekly resets, and token currencies are [ENGINE] (new objective types + server
timers). Rollout: Act 1 pack first — 5 main + 24 side quests using only kill/talk
objectives on Lorencia/Noria, journal in shell; new objective types one per phase after.

## 9. Rename everything — NPCs, monsters, bosses, maps, skills, sets

**Where each name set lives (verified):**
- NPCs + monsters (client display): `Client/Data/Local/NPCName.txt` (161 lines; type 0 =
  NPC, type 1 = monster). Server monster names: `src/server/Data/Monster/Monster.txt`
  (166 lines) — rename both or tooltips/desync.
- Skills: server `src/server/Data/Skill/Skill.txt` (47 lines) + client `Skill.bmd`.
- Maps display names: server `Data/MapManager.txt` (17 maps) + client `Text_Eng.bmd`.
- Item sets: §3 (Item.txt + Item.bmd). Dialogue: `Dialog_Eng.bmd`.

**Naming rules:** NPCs keep a role title + Lorencia name ("Hanzo the Blacksmith" →
"Master Smith Corvin of Lorencia"); monsters get place+trait names, elites get deed
names, bosses get unique names; maps keep recognizable roots with a subtitle
("Lorencia, City of the Golden Tree") so players don't get lost; skills keep effect
readable (Fire Ball → Ember Bolt, not poetry); never rename in one file only.

NPC rename table (type-0 entries in NPCName.txt):
| Old | New |
|---|---|
| Wandering Merchant Alex | Peddler Rowan of the Toll Road |
| Thompson Kenel | Stablemaster Thom |
| Archangel / Messenger of Archangel | Seraph of the Golden Tree / Herald of the Seraph |
| Sebina the Priest | High Priestess Sebina |
| Golden Archer | Archer of the Golden Tree |
| Charon | Ferryman Charon of the Deep |
| Chaos Goblin | Goblin Mixmaster Grizzik |
| Arena Guard / Safety Guardian / Archer Guard / Berdysh Guard | Arena Warden / Guardian of the Vault / Skywatch Archer / Halberd Warden |
| Captain Lorence | Captain Lorence, Shield of the City (keep — already Lorencia) |
| Elf Lala | Lala of Noria |
| Eo the Craftsman | Master Craftsman Eo |
| Caren the Barmaid / Lumen the Barmaid | Caren of the Gilded Tankard / Lumen of the Frost Lantern |
| Wizard Izabel / Pasi the Mage | Archmage Izabel / Pasi the Stormcaller |
| Weapons Merchant Zienna / Merchant Martin / Merchant Peddler | Arms Dealer Zienna / Martin the Provisioner / Peddler of the Nine Roads |
| Hanzo the Blacksmith | Master Smith Corvin |
| Potion Girl Amy | Alchemist Amy |

Monster/boss examples (full pass follows the rules; ~140 entries):
Bull Fighter→Lorencian Brawler Bull; Hound→Toll Road Hound; Budge Dragon→Young
Ember Dragon; Spider→Noria Webspinner; Lich→Wraithborn Lich; Giant→Devias Frost
Giant; Ghost→Lost Tower Shade; Skeleton→Graveborn Skeleton; Cyclops→Kanturu
One-Eye; Gorgon→Gorgon of Lost Tower; Yeti→Devias Yeti; Ice Queen→Frost Queen of
Devias (boss); Goblin→Toll Goblin; Cursed Wizard→Cursed Wraith Wizard.
Bosses from §6/§7 get unique names in Monster.txt as new entries [DATA/ENGINE].

Map display names: Lorencia→Lorencia, City of the Golden Tree; Noria→Noria, Forest
of Leaves; Devias→Devias, City of Frost; Dungeon→The Sunken Dungeon; Atlans→Atlans,
City Beneath the Tide; Lost Tower→Lost Tower of the Wraithborn; Tarkan→Tarkan, Ashen
Wastes; Icarus→Icarus, City in the Clouds; Arena→Arena of Crowns; Exile→The Exile
Reaches; Blood Castle→Blood Castle of the Crimson Throne; Devil Square→Devil Square
of the Incursion. (Aida/Kanturu/Chaos Castle display names ready for when maps exist.)

Skills (examples): Poison→Venom Sting; Meteorite→Falling Star; Lightning→Storm
Lance; Fire Ball→Ember Bolt; Flame→Flame Wave (keep); Ice→Frost Shard; Twister→
Skyborn Twister; Evil Spirit→Wraith Spirit; Hell Fire→Ashen Hellfire; Power Wave→
Gearborn Power Wave; Aqua Beam→Tide Beam; Inferno→Tarkan Inferno; Mana Shield→
Soul Barrier (keep); Falling Slash/Lunge/Uppercut/Cyclone/Slash→Knight's Falling
Slash / Lancer's Lunge / Rising Uppercut / Cyclone of Leaves / Lorencian Slash;
Triple Shot→Noria Triple Shot; Heal→Verdant Heal.

Integration: [DATA] text files (NPCName.txt, Monster.txt, Skill.txt, MapManager.txt)
are easy; binary BMDs (Skill.bmd, Text_Eng.bmd, Dialog_Eng.bmd, Item.bmd) need the
regeneration path verified + dual WASM rebuild + repack, same blocker as §3.

## 10. Titles system

Earnable titles, shown before/after character name on title screen, character card,
and (later) in-game nameplate. One active title; collection page in shell journal.
Display rule: `Title Name` prefix for campaign/rank, suffix `Name, the X` for feats;
rarity-colored by source tier (§5 colors).

| Source | Example titles |
|---|---|
| Campaign (§7) | Rootwarden (Act I), Frostbreaker (II), Tidecaller (III), Gravewalker (IV), Ashborn Friend (V), Skyrider (VI), Bloodsworn (VII), Verdant Keeper (VIII), Gearfriend (IX), Crownbreaker (X), Exile's Hope (XI), Dawnbringer (XII) |
| Instances (§6) | Dungeon Delver, Raid Captain, Trial Master, Tower Climber, Blood Castle Victor, Devil Square Survivor |
| Fairy (§4) | Sprite Friend (T1), Fairy Keeper (T5), Courtier of the Nine (T9) |
| Rarity (§5) | Fine Finder, Epic Collector, Lorencian Relic Bearer (first T9) |
| Rank (§11) | Rank title auto-shown at each of 12 ranks |
| Solo feats | Lone Wolf (raid solo, no NPC party), Undying (hardcore realm Lv 360), Speedrunner (trial under par) |

Integration: [SHELL] title collection/equip/display on shell surfaces now, earned via
journal milestones. [ENGINE] in-game nameplate + server-awarded titles.

## 11. Ranks + level system 1–720

**Verified current system:** reset-based. `GameServerInfo - Command.dat`:
`/reset` at level 400 (server default; realms override — Easy/FUN-Easy reset at 300,
others 400, per `web/index.html` realm cards), back to level 1, grand resets at
50/100/150. No 720 cap exists today; levels are the classic 0.97k curve.

**Design:** 12 ranks × 60 levels = 1–720, no resets inside the climb (resets become
optional prestige at 720). Rank = campaign/gear gate: each rank unlocks its act band,
rarity ceiling +1 (to T9), fairy tier band, instance band.

| Rank | Levels | Title | Unlocks |
|---|---|---|---|
| 1 | 1–60 | Squire of Lorencia | Acts I–II, T3 rarity, Fairy T1–2 |
| 2 | 61–120 | Knight Errant | Act III, dungeons |
| 3 | 121–180 | Knight of the Tree | Act IV, trials |
| 4 | 181–240 | Banner Knight | Act V, T5 rarity |
| 5 | 241–300 | Knight Captain | Act VI, raids |
| 6 | 301–360 | Knight Commander | Act VII, Fairy T5 |
| 7 | 361–420 | Lord of the Marches | Act VIII, towers |
| 8 | 421–480 | High Lord | Act IX, T7 rarity |
| 9 | 481–540 | Warlord | Act X |
| 10 | 541–600 | Grand Warlord | Act XI, Fairy T8 |
| 11 | 601–660 | Champion of Lorencia | Act XII, T8 rarity |
| 12 | 661–720 | Dawnbringer Eternal | T9 rarity, Fairy T9, prestige reset |

XP curve design: XP-to-next = 100 × level^1.55 × realm rate divisor; campaign chapters
grant ~40% of a rank band, instances 40%, side quests 20% — a rank every ~6–10 hours
solo at 100x-equivalent pacing, tuned per realm rate. Stat points: 5/level as classic,
+25 bonus at each rank-up; gear gating by rank instead of raw level for renamed sets.

Integration, phased: [SHELL] rank display, XP-to-rank journal, title at rank-up now
(computed from real level+resets: effective level = resets×resetLevel + level, capped
display 720 — honest mapping, labeled). [DATA] realm reset levels raised toward 720.
[ENGINE] true 720 cap = server level/XP tables, stat overflow checks, client level
display, save format — audit first; classic code often assumes ≤400 in formulas.

## 12. Professions — 18 crafting & gathering (WoW-style)

**Verified existing crafting:** Chaos Machine mixing exists
(`GameServerInfo - ChaosMix.dat`, Chaos Goblin NPC) — jewels/wings mixing, not a
profession system. No gathering nodes, no profession skills in source.

Gathering (6): **Mining** (ore, Devias/Dungeon), **Herbalism** (Noria/Aida*),
**Skinning** (beasts everywhere), **Fishing** (Atlans/Lorencia river), **Lumberjacking**
(Noria), **Crystal Harvesting** (Lost Tower/Icarus).
Crafting (12): **Blacksmithing, Weaponsmithing, Armorsmithing** (renamed gear §3),
**Jewelcrafting** (rings/pendants, rarity gems), **Enchanting** (rarity tier-up
attempts), **Alchemy** (potions, fairy food), **Leatherworking** (Noria/Verdant sets),
**Tailoring** (Silk/Wind sets), **Engineering** (Kanturu gadgets, mounts),
**Inscription** (skill scrolls renamed §9), **Cooking** (buff food), **Fairy
Taming & Breeding** (fairy tiers §4, bond items).

Skill ranks: profession skill 1–720 mirroring character ranks — 12 profession ranks
(Apprentice→Dawnbringer Artisan), 60 skill per rank, recipes gated by rank + act.
Recipes produce renamed weapons/armors at rarity by materials (common mats T1–T3,
instance mats T4–T6, raid mats T7–T9); fairy breeding combines two fairies + shards
for tier-up chance. Gathering nodes per map: 8–15 nodes/map on classic maps, respawn
timers, node tier by zone level. Economy solo-first: NPC vendors buy/sell mats at
fixed bands, no auction house dependency; chaos machine stays as the gamble sink.

Integration: [SHELL] profession journal, recipe book, node map, skill tracker now.
[DATA] recipe/material items via Item.txt custom items + chaos-mix recipes.
[ENGINE] gathering nodes, profession skill state, crafting UI in client, vendor
tables. Phased: Mining+Blacksmithing+Alchemy first (Act 1 zones), rest per act.

## 13. Realms & worlds renamed

**Verified existing realms (6)** in `web/index.html` realm cards + `web/app.js`
soloBridge: realm = difficulty id, isolated save per realm in localStorage
(`mu_solo_realm_<id>_vault`, app.js `getSaveKey`), server worker per realm,
`ServerName=SV1` in `GameServerInfo - StartUp.dat`. Current: Arcadia [Easy 300x],
Valhalla [Medium 100x], Asgard [Hard 30x], Elysium [Easy FUN 300x], Olympus
[Med FUN 100x], Atlantis [Hard FUN 30x]; reset 300 (easy) / 400, grand reset 50/100/150.

Rename table (old → new, Lorencia-flavored, rates unchanged):
| Old | New | Type |
|---|---|---|
| Arcadia [Easy] | **Lorencia [Story]** 300x | Solo story |
| Valhalla [Medium] | **Noria [Classic]** 100x | Solo classic |
| Asgard [Hard] | **Devias [Hardcore]** 30x | Hardcore |
| Elysium [Easy FUN] | **Golden Tree [FUN]** 300x | Fun |
| Olympus [Med FUN] | **Icarus [FUN]** 100x | Fun |
| Atlantis [Hard FUN] | **Atlans [FUN Hard]** 30x | Fun hardcore |

Design roster expansion to **9 realms** (matching 9 races/fairy tiers), three new
[DESIGN]: **Tarkan [Seasonal]** (season resets, ladder titles), **Lost Tower
[Ironman]** (no NPC party, no trade), **Kanturu [Craftsman]** (profession XP ×3,
crafted-gear only). World tiers: within each realm, World Tier 1–9 selectable at
rank gates (§11) scaling monster level/loot rarity ceiling — shell selector now,
server scaling [ENGINE]. Character slots: 5 per realm design (verify current
per-realm character count in save container before promising; shell displays slots).

Integration: [SHELL] realm names/cards/badge rename now (index.html/app.js strings,
save keys unchanged so existing saves survive — realm ids stay 0–5). [DATA]
ServerName=SV1 → LORENCIA. [ENGINE] new realm types (seasonal/ironman/craftsman
rules), world-tier scaling, slot expansion if save format limits it.

---

## Phase order (whole spec)

1. **[SHELL] now:** creation screen (9×18 with "plays as"), campaign/quest/profession/
   title/fairy/rarity/instance journals, realm rename, rank display mapping.
2. **[DATA]:** renames (items/NPCs/monsters/skills/maps) + Act 1 quests + realm rates,
   after Item.bmd/BMD regeneration path is verified; dual WASM rebuild + repack.
3. **[ENGINE]:** real classes (DL→Summoner→rest), race passives, rarity field, fairy
   buffs, instance system, profession engine, true 720 cap, new maps (Aida/Kanturu/
   Chaos Castle), NPC party AI. Each is its own project; none is claimed done here.
