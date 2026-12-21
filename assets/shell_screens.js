/**
 * Solo Classic - Aetherfall: Ring of the Fallen God — shell screens
 * Character creation (9 races x 18 classes), Instances roster (90),
 * Options/Settings. Shell-only: choices persist in localStorage on this
 * device; the 0.97k game bundle keeps its original classes/instances.
 */
(function () {
  'use strict';

  var BUILD = { version: 'Version 1.1.0', build: 'Build 126 · 2026.12.21', name: 'Fallen Crowns', id: 'AO-LOR-126' };
  window.muBuild = BUILD;
  document.querySelectorAll('[data-build-line]').forEach(function (el) {
    el.textContent = BUILD.version + ' · ' + BUILD.build + ' · \u201C' + BUILD.name + '\u201D · Build ID ' + BUILD.id;
  });
  // Homepage -> title
  function enterTitle() {
    if (window.muTitleMusic) window.muTitleMusic.backToTitle();
    var home = document.getElementById('muHomeScreen');
    if (home) { home.classList.add('hidden'); home.setAttribute('aria-hidden', 'true'); }
    // Web streaming: start fetching/caching engine files in the background
    // now; title, realms and creation stay usable while it streams.
    if (window.muBootEngine) window.muBootEngine('play');
    var play = document.getElementById('muTitlePlay');
    if (play) play.focus({ preventScroll: true });
  }
  ['muHomePlay', 'muHomePlayBottom'].forEach(function (id) {
    var btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', enterTitle);
  });

  function showHome() {
    var home = document.getElementById('muHomeScreen');
    if (home) { home.classList.remove('hidden'); home.removeAttribute('aria-hidden'); }
    var account = document.getElementById('muHomeAccount');
    if (account) account.focus({ preventScroll: true });
  }
  function openGuideTab(tab) {
    if (window.muOpenInfoModal) window.muOpenInfoModal();
    if (tab) {
      var btn = document.querySelector('.mu-tab-btn[data-tab="' + tab + '"]');
      if (btn) btn.click();
    }
  }
  function homePanel(title, body, actions) {
    var panel = document.getElementById('muHomePanel');
    if (!panel) return;
    document.getElementById('muHomePanelTitle').textContent = title;
    document.getElementById('muHomePanelBody').innerHTML = body;
    var box = document.getElementById('muHomePanelActions');
    box.innerHTML = '';
    (actions || []).forEach(function (action) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = action[0];
      btn.addEventListener('click', action[1]);
      box.appendChild(btn);
    });
    panel.hidden = false;
    var close = document.getElementById('muHomePanelClose');
    if (close) close.focus({ preventScroll: true });
  }
  function closeHomePanel() {
    var panel = document.getElementById('muHomePanel');
    if (panel) panel.hidden = true;
  }
  function heroSummary() {
    return hero && hero.saved
      ? '<p><strong>' + escHtml(hero.name || 'Unnamed Hero') + '</strong> · ' + escHtml(hero.race) + ' ' + escHtml(hero.cls) + ' · Lv ' + (hero.level || 1) + '</p>'
      : '<p>No shell hero created on this device yet.</p>';
  }
  function homeAction(action) {
    var realmLine = '<p>Selected realm: <strong>' + escHtml(selectedRealm) + '</strong> · World ' + selectedWorld() + ' · capacity 100 players/world · 5,000/realm.</p>';
    var panels = {
      play: function () { enterTitle(); },
      download: function () { homePanel('Play in Browser / Install', '<p><strong>No download needed on web.</strong> Press Play and the world streams in the background — about <strong>210 MB</strong> the first time (Wi-Fi recommended) because the classic engine needs its full data package before Enter World can open. After that the files stay cached on this device: later visits load from cache, and only an update/patch re-downloads. Clear them anytime in Options.</p>', [['Enter Aetherfall', enterTitle], ['Install app', function () { var b = document.getElementById('muBtnInstallPwa'); if (b && b.style.display !== 'none') b.click(); else toast('Use your browser menu: Add to Home Screen'); }]]); },
      expansions: function () { homePanel('Expansions', '<p>Twelve realms are charted: six open now — Lorencia, Noria, Devias, Golden Tree, Icarus and Atlans — with Tarkan, Aida, Kanturu, Lost Tower, Dungeon and Chaos locked for later phases.</p>' + realmLine, [['View realms', function () { renderRealms(); openScreen('muRealmsScreen'); }]]); },
      roadmap: function () { homePanel('Roadmap', '<p>Now: homepage, clean title, 9 realms, 50 worlds per realm, world lobbies, character selection and Diablo IV-style creation. Later: engine worlds, real multiplayer, distinct class kits and in-world instances.</p>', [['Campaign', function () { document.getElementById('muHomeCampaign').scrollIntoView({ behavior: 'smooth' }); closeHomePanel(); }], ['Instances', function () { document.getElementById('muHomeInstances').scrollIntoView({ behavior: 'smooth' }); closeHomePanel(); }]]); },
      rules: function () { homePanel('Rules', '<p>Players first, honestly: <strong>no pay-to-win — power is earned in the world.</strong> Solo Classic keeps its shell heroes and saves on this device; export a backup from Options before resetting anything.</p>', [['Open guide', function () { openGuideTab('tabControls'); }]]); },
      news: function () { homePanel('News', '<p><strong>“Golden Tree” is live.</strong> Solo Classic - Aetherfall: Ring of the Fallen God now opens on this homepage, then a clean title screen: Continue, Realm, Character and Back.</p><p>' + BUILD.version + ' · Build ' + BUILD.build + ' · ID ' + BUILD.id + '</p>', [['Play', enterTitle]]); },
      patch: function () { homePanel('Updates / Patch Notes', '<ul><li>Exact Aether gold, navy and teal homepage palette</li><li>Grouped left navigation and Account / Options / Settings corner</li><li>Second title cleaned to Continue, Realm, Character/New Character and Back</li><li>9 realms · 50 worlds each · 100 players/world · 5,000/realm</li><li>Aethervale class, race, boss and monster art wired in</li><li>Web streaming: no upfront download — files cache on device, only updates/patches re-download</li></ul>', [['Play', enterTitle]]); },
      leaderboard: function () { homePanel('Leaderboard', '<p>Solo Classic has no online leaderboard yet — no invented rankings. Your local hero progress:</p>' + heroSummary(), [['Characters', function () { enterTitle(); renderSelect(); openScreen('muSelectScreen'); }]]); },
      stats: function () { homePanel('Live Stats', '<p>Online players: <strong>—</strong> · Characters created: <strong>—</strong></p><p>This is a solo shell world for now, so live population numbers are not invented.</p>' + realmLine, [['Realm status', function () { homeAction('realms'); }]]); },
      discord: function () { homePanel('Discord', '<p>No public Discord link is published in this build yet. When Rimhin Studios opens one, it will appear here — no placeholder invite.</p>', [['About the studio', function () { homeAction('about'); }]]); },
      realms: function () { homePanel('Realm Status', '<p>Six realms open · three locked for later phases · 20 character slots per account and 50 worlds per realm.</p>' + realmLine, [['Choose realm', function () { renderRealms(); openScreen('muRealmsScreen'); }]]); },
      maintenance: function () { homePanel('Maintenance', '<p>No maintenance is scheduled in this shell build. Locked realms open in later phases; your local saves stay on this device.</p>', [['Realm status', function () { homeAction('realms'); }]]); },
      store: function () { homePanel('Store — Sealed', '<p>The store is sealed. Nothing here sells power: <strong>no pay-to-win, power is earned in the world.</strong></p>', [['Rules', function () { homeAction('rules'); }]]); },
      plus: function () { homePanel('Aether Plus', '<p>Aether Plus is not offered in this build. No subscription, no wallet and no paid power — the Golden Tree stands on earned progress.</p>', [['Store', function () { homeAction('store'); }]]); },
      support: function () { homePanel('Support', '<p>Start with the Game Guide for controls, PS5 DualSense pairing, realms and saves. If loading stalls, check Wi-Fi and reopen Aetherfall.</p>', [['Open guide', function () { openGuideTab('tabControls'); }], ['Options', function () { openScreen('muOptionsScreen'); }]]); },
      about: function () { homePanel('About the Studio', '<p><strong>Rimhin Studios: Hyakume Shinpo</strong> (百目進歩, “Hundred-Eyes Progress”) — an independent Canadian team in Oakville, Ontario.</p><p>Players first, honestly: no pay-to-win, power is earned in the world.</p>', [['Credits', function () { openGuideTab('tabAbout'); }]]); },
      credits: function () { openScreen('muCreditsScreen'); },
      account: function () { homePanel('Account', '<p>Solo Classic account: a local profile on this device — no online login in this build.</p>' + heroSummary() + realmLine, [['Characters', function () { enterTitle(); renderSelect(); openScreen('muSelectScreen'); }], ['Options', function () { openScreen('muOptionsScreen'); }]]); }
    };
    if (panels[action]) panels[action]();
  }

  var SETTINGS_KEY = 'lorencia_shell_settings_v1';
  var HERO_KEY = 'lorencia_hero_v1';

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? Object.assign({}, fallback, JSON.parse(raw)) : Object.assign({}, fallback);
    } catch (e) { return Object.assign({}, fallback); }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function toast(msg) { if (window.muShowToast) window.muShowToast(msg); }

  // ── Screen open/close ────────────────────────────────────────────────────
  function openScreen(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    var first = el.querySelector('.mu-screen-body button, .mu-screen-body input, .mu-modal-close');
    if (first && first.tagName !== 'INPUT') first.focus({ preventScroll: true });
  }
  function closeScreen(el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  }
  window.muOpenScreen = openScreen;
  window.muCloseTopScreen = function () {
    var drawer = document.getElementById('muHudDrawer');
    if (drawer && drawer.classList.contains('open')) { closeDrawer(); return true; }
    var open = document.querySelectorAll('.mu-screen.open');
    if (open.length) { closeScreen(open[open.length - 1]); return true; }
    return false;
  };
  document.querySelectorAll('.mu-screen').forEach(function (screen) {
    screen.querySelectorAll('[data-close-screen]').forEach(function (btn) {
      btn.addEventListener('click', function () { closeScreen(screen); });
    });
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') window.muCloseTopScreen();
  });

  function bind(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }
  bind('muTitleCreate', function () { openCreate(); });
  bind('muTitlePlay', function () { startEnterWorld(); });
  bind('muTitleCharacter', function () { renderSelect(); openScreen('muSelectScreen'); });
  bind('muRealmChip', function () { renderRealms(); openScreen('muRealmsScreen'); });
  bind('muBtnOptions', function () { openScreen('muOptionsScreen'); });
  bind('muTitleBack', showHome);
  bind('muHomeAccount', function () {
    var menu = document.getElementById('muAccountMenu');
    var btn = document.getElementById('muHomeAccount');
    var open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) document.getElementById('muHomeAccountProfile').focus({ preventScroll: true });
  });
  function closeAccountMenu() {
    var menu = document.getElementById('muAccountMenu');
    if (menu) menu.hidden = true;
    var btn = document.getElementById('muHomeAccount');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  bind('muHomeAccountProfile', function () { closeAccountMenu(); homeAction('account'); });
  bind('muHomeOptionsSettings', function () { closeAccountMenu(); openScreen('muOptionsScreen'); });
  bind('muHomeFooterOptions', function () { openScreen('muOptionsScreen'); });
  bind('muHomeGuide', function () { openGuideTab('tabControls'); });
  bind('muHomeCredits', function () { openScreen('muCreditsScreen'); });
  bind('muTitleCredits', function () { openScreen('muCreditsScreen'); });
  bind('muTitlePatch', function () { openScreen('muPatchScreen'); });
  bind('muHomePanelClose', closeHomePanel);
  document.querySelectorAll('[data-home-action]').forEach(function (btn) {
    btn.addEventListener('click', function () { homeAction(btn.getAttribute('data-home-action')); });
  });
  bind('muHomeDownload', function () { homeAction('download'); });
  bind('muHomeChooseWorld', function () { renderRealms(); openScreen('muRealmsScreen'); });
  bind('muJourneyWorld', function () { renderRealms(); openScreen('muRealmsScreen'); });
  bind('muJourneyLobby', enterTitle);
  document.querySelectorAll('.mu-rail-toggle').forEach(function (toggle) {
    toggle.addEventListener('click', function () {
      var group = toggle.parentElement;
      var items = document.getElementById(toggle.getAttribute('aria-controls'));
      var willOpen = items.hidden;
      document.querySelectorAll('.mu-rail-group').forEach(function (other) {
        other.classList.remove('open');
        var otherToggle = other.querySelector('.mu-rail-toggle');
        var otherItems = other.querySelector('.mu-rail-items');
        if (otherToggle) otherToggle.setAttribute('aria-expanded', 'false');
        if (otherItems) otherItems.hidden = true;
      });
      if (willOpen) {
        group.classList.add('open');
        toggle.setAttribute('aria-expanded', 'true');
        items.hidden = false;
      }
    });
  });

  // ── Character creation: 9 races x 18 classes ─────────────────────────────
  var RACES = [
    ['Lorencian', 'Balanced STR/VIT · Banner of Lorencia'],
    ['Noria Elf', 'AGI · Forest Step'],
    ['Devias Frostborn', 'VIT/ENE · Winter Blood'],
    ['Atlans Tideborn', 'ENE · Deep Current'],
    ['Tarkan Ashborn', 'STR · Ember Heart'],
    ['Icarus Skyborn', 'AGI/ENE · High Wind'],
    ['Losttower Wraithborn', 'ENE · Grave Whisper'],
    ['Aida Verdant', 'VIT/AGI · Old Growth'],
    ['Kanturu Gearborn', 'STR/VIT · Ironbound']
  ];
  // [class, role, plays-as in the 0.97k bundle]
  var CLASSES = [
    ['Dark Knight', 'Melee bruiser', 'Dark Knight'],
    ['Blade Master', 'Dual-blade DPS', 'Dark Knight'],
    ['Dragon Knight', 'Heavy bruiser', 'Dark Knight'],
    ['Dark Wizard', 'Elemental caster', 'Dark Wizard'],
    ['Soul Master', 'Soul-fire caster', 'Dark Wizard'],
    ['Grand Master', 'Archmage', 'Dark Wizard'],
    ['Fairy Elf', 'Archer & support', 'Fairy Elf'],
    ['Muse Elf', 'Battle muse', 'Fairy Elf'],
    ['High Elf', 'Elven royalty', 'Fairy Elf'],
    ['Magic Gladiator', 'Blade & spell hybrid', 'Magic Gladiator'],
    ['Duel Master', 'Arena champion', 'Magic Gladiator'],
    ['Dark Lord', 'Commander, pet + buffs', 'Magic Gladiator'],
    ['Lord Emperor', 'Sovereign commander', 'Magic Gladiator'],
    ['Summoner', 'Spirit caller', 'Dark Wizard'],
    ['Bloody Summoner', 'Blood-rite caller', 'Dark Wizard'],
    ['Rage Fighter', 'Fist & fury melee', 'Dark Knight'],
    ['Fist Master', 'Martial master', 'Dark Knight'],
    ['Grow Lancer', 'Spear lancer', 'Dark Knight']
  ];


  // Aethervale art pack (Stephen's repo), lazy-loaded per screen.
  var CLASS_ART = {"Dark Knight": "einherjar", "Blade Master": "valkyrie", "Dragon Knight": "skald", "Dark Wizard": "galdr-mage", "Soul Master": "stormcaller", "Grand Master": "chronomancer", "Fairy Elf": "wildhunter", "Muse Elf": "beastmaster", "High Elf": "grovekeeper", "Magic Gladiator": "spellblade", "Duel Master": "shadowblade", "Dark Lord": "dawnwarden", "Lord Emperor": "runepriest", "Summoner": "necromancer", "Bloody Summoner": "voidbinder", "Rage Fighter": "berserker", "Fist Master": "artificer", "Grow Lancer": "warden"};
  var RACE_ART = {"Lorencian": "aethborn", "Noria Elf": "alfar", "Devias Frostborn": "jotunborn", "Atlans Tideborn": "vaettir-kin", "Tarkan Ashborn": "draugr-touched", "Icarus Skyborn": "svartalfar", "Losttower Wraithborn": "huldrefolk", "Aida Verdant": "skogfolk", "Kanturu Gearborn": "dvergr"};
  var BOSS_ART = ["boss-alfhild", "boss-aslaug", "boss-astrid", "boss-balgath", "boss-bergdis", "boss-bersi", "boss-bjornulf", "boss-drakemaw-broodlord", "boss-freydis", "boss-frost-queen", "boss-gravewyrm", "boss-gudrun", "boss-hakon", "boss-hallvard", "boss-hrafnkel", "boss-ingrid", "boss-ivarr", "boss-ketil", "boss-kolbein", "boss-liv", "boss-maren", "boss-ogmund", "boss-orm", "boss-rognvald", "boss-runa", "boss-sigrid", "boss-sigrun", "boss-skarde", "boss-solveig", "boss-sten", "boss-storm-lord", "boss-thorgils", "boss-tora", "boss-ulfhedin", "boss-void-lord", "boss-yrsa"];
  var MONSTER_ART = ["abyssal-maw", "acolyte-tessa", "ancient-guardian", "anvil-shackle", "apprentice-wren", "archon-nyxaris", "ashbone-raider", "ashbone-warcaller", "aurelhorn-first-of-the-herd", "azgorath-lord-of-the-pit", "balgath-the-one-eyed-foreman", "barrow-wight", "basin-raptor", "bastion-revenant", "bastion-warhound", "bellows-shackle", "bloated-cap", "bloodmane-ravager", "bog-bloat", "bog-thrall", "bogtoad", "bone-brute", "bone-mage", "bone-minion", "bone-spike", "bonechill-widow", "boneclad-revenant", "boneclad-warrior", "bonelord-xarreth", "bound-pulsar", "bound-soul", "brakka-the-wallbreaker", "breach-wretch", "brood-clutch", "brood-cocoon", "broodmother-egg", "broodmother-vysska", "broodsworn-goadsmith", "broodsworn-necromancer", "broodsworn-pyre-tender", "broodsworn-thawcaller", "broodsworn-zealot", "brutok-skullsmasher", "candlewright-acolyte", "canopy-weaver", "cantor-ilvane", "captain-verlan", "carrion-crow", "cave-swarmer", "chapel-gargoyle", "choirmother-selthe", "cinder-artificer", "cindraleth-the-maw-matriarch", "coinsack-scurrier", "colossal-bat", "corrupted-priest-malric", "corrupted-sporeling", "crow-caller", "crucible-warden", "crypt-shambler", "crystal-lich", "dawnhold-knight", "deacon-vandric", "deacon-voss", "deathstalker-voss", "deep-lurker", "deepfen-snapper", "deepfen-spearjaw", "deeprake", "deeprock-digger", "deeprock-tunneler", "derelict-mech", "downs-bandit", "dragonkin-broodguard", "dragonkin-egg", "dragonkin-whelp", "drakemaw-broodlord", "dread-stalker", "drowned-anchor", "drowned-cantor", "drowned-dead", "drowned-deckhand", "drowned-pilgrim", "drowned-sergeant", "drowned-templeguard", "drowned-thrall", "drowned-votary", "drowned-watchman", "dune-troll", "duskmurk", "duskwisp", "eastbrook-freight-caravan", "edda-reedhand", "ember-fiend", "ember-sentinel", "emberforge-tyrant", "emberkin", "emberwing-drake", "fallen-captain-aldren", "fanglord-beastmaster", "fanglord-s-great-jaguar", "fen-sprite", "fire-demon", "fisher-bram", "flicker-and-glimmer", "fogbound-arbalest", "forest-wolf", "forgemaw-the-molten", "frostbound-revenant", "frostveil-supply-caravan", "funeral-ringer", "gale-wisp", "gaol-turnkey", "gaoler-ossick", "gilded-stag", "glacier-splinter", "gleamfolk-pixie", "gleaning-sprite", "glimmermere-wader", "glimmerscale-lurker", "glimmerwisp", "gloam-fox", "gloam-strider", "gloamkin-stargazer", "gorrak-the-ruthless", "gourdlight-crow", "grand-necromancer-velkhar", "grave-silt-bulwark", "gravecall-acolyte", "gravecaller-adept", "gravecaller-cultist", "gravecaller-mender", "gravecaller-necromancer", "gravecaller-summoner", "gravedigger-mosley", "graveguard", "gravenbark-shambler", "gravewing", "great-saurian", "grix-the-tunnelking", "grubjaw-the-glutton", "hammer-shackle", "healing-tide-totem", "hedge-gnome", "hellguard", "hoarfrost-warden", "hollow-acolyte", "hollow-chorister", "hollow-gravedigger", "howdah-hexcaller", "hunting-spear", "ice-wisp", "ice-wraith", "ignivar-ashcaller", "ignivar-herald-of-the-last-flame", "iron-cage", "ironvein-foreman", "ironvein-sapper", "knellwyrm", "knight-commander-olen", "korgath-the-bound", "korzul-the-gravewyrm", "lady-of-the-bonechill", "lagoon-snapper", "ledger-wraith", "lily-wisp", "magma-brute", "magus-vel-kor-the-pactbound", "marrow-golem", "marrow-troll", "marrowlord-varkas", "mere-hydra", "mere-lurker", "mire-prowler", "mirefen-troll", "mirefen-widow", "mirefen-widowling", "mirejaw-frenzy", "mirejaw-the-ravenous", "mist-chanter", "mister-crabs", "mogger-lackey", "mogger", "moonfleece-grazer", "moonlit-siren", "moonmantle-ray", "moonspawn", "moor-ram", "morthen-the-gravecaller", "mother-of-mushrooms", "mudfin-skulker", "muster-chaplain", "muster-drillmaster", "muster-footman", "muster-sergeant", "navigator-suli", "nhalia-mourner", "nythraxis-scourge-of-thornpeak", "ogre-sledge-hauler", "old-cragmaw", "old-greyjaw", "old-marrowshell", "old-thatchgrin", "orchard-treant", "ossuary-cutthroat", "ossuary-drake", "ossuary-sentinel", "ossuary-warrior", "pact-acolyte", "pale-choir-acolyte", "pyre-colossus", "raised-bonewalker", "reedbound-acolyte", "remembrance-candle", "restless-bones", "ridge-stalker", "rift-spawnling", "riftspawn", "rime-egg-sac", "rime-elemental", "rime-whelp", "rimemane-yeti", "rimeweb-hatchling", "rimeweb-spinner", "risen-bonewalker", "risen-royal-guard", "roused-stormling", "sableweb-lurker", "saintless-effigy", "sanctum-boneguard", "sanctum-scaleguard", "sethrael-the-palecoil", "sexton-marrow", "shackled-prisoner", "shardlord-kazzix", "shipwreck-captain", "shoal-scuttler", "shore-scuttler", "silk-cocoon", "sister-nhalia-the-drowned-canticle", "sister-nhalia", "skeletal-warrior", "sledge-tusker", "sloomtooth-the-drowned", "snarlvine-lasher", "snowdrift-wolf", "soul-brazier", "spider-egg-sac", "spirit-of-aldren", "spirit-of-malric", "spirit-of-voss", "spore-toad", "sporeling-gatherer", "sporeling", "stable-horse", "stirring-bones", "stone-ogre", "storm-caller", "stormcrag-elemental", "stormscale-drake", "straw-foreman", "strawling", "sump-troll-devourer", "sunbone-dread-totem", "sunbone-hexcaller", "sunbone-totem-binder", "sunbone-totem", "swelling-gourd", "tempest-vharok", "tentacle-of-the-maw", "terrace-howler", "the-barrow-king", "the-borrowed-face", "the-bound-guardian", "the-broodmother", "the-drowned-warlord", "the-drowsy-croaker", "the-gleamstag", "the-gorgebloom", "the-idol-guardian", "the-meredark", "the-pale-huntsman", "the-sundered-horror", "the-topiary-bull", "the-waking-warden", "the-wreck-warden", "thicket-boar", "thorn-sprout", "thornback-stalker", "thornpeak-crusher", "thornpeak-ogre", "threnos-the-first-voice", "thunzharr-the-waking-peak", "tide-scuttler", "tide-thrall", "tidebound-acolyte", "tideglass-colossus", "tideglass-reflection", "tidewisp", "tolling-bell", "tongs-shackle", "topiary-stag", "topiary-wolf", "training-effigy", "treant-elder", "tug-the-warhorse", "vael-the-fogbinder", "vale-bandit", "varkas-boneguard", "varkhul-forgefather-of-the-last-flame", "veiled-doe", "veiled-stag", "venom-weaver", "vineclaw-stalker", "vision-of-captain-aldren", "vision-of-high-priest-malric", "vision-of-royal-assassin-voss", "void-demon", "void-stalker", "voidscar-acolyte", "voracious-chest", "voskar-the-emberwing", "vysska-s-hatchling", "warlord-drogmar", "warlord-grask", "water-elemental", "widow-hatchling", "widowsilk-spinner", "wild-boar", "willow-sprite", "willowfen-remedy-caravan", "wood-wraith", "wraithbinder-maldrec", "wreckbound-sailor", "wreckfield-thief", "ysolei-avatar-of-the-drowned-moon", "yumi", "zulgar-voice-of-the-basin"];
  var RACE_DISPLAY = { 'Lorencian': 'Aethborn', 'Noria Elf': 'Alfar', 'Devias Frostborn': 'Jotunborn',
    'Atlans Tideborn': 'Vaettir-kin', 'Tarkan Ashborn': 'Draugr-touched', 'Icarus Skyborn': 'Svartalfar',
    'Losttower Wraithborn': 'Huldrefolk', 'Aida Verdant': 'Skogfolk', 'Kanturu Gearborn': 'Dvergr' };
  var CLASS_DISPLAY = { 'Dark Knight': 'Einherjar', 'Blade Master': 'Valkyrie', 'Dragon Knight': 'Skald',
    'Dark Wizard': 'Galdr Mage', 'Soul Master': 'Stormcaller', 'Grand Master': 'Chronomancer',
    'Fairy Elf': 'Wildhunter', 'Muse Elf': 'Beastmaster', 'High Elf': 'Grovekeeper',
    'Magic Gladiator': 'Spellblade', 'Duel Master': 'Shadowblade', 'Dark Lord': 'Dawnwarden',
    'Lord Emperor': 'Runepriest', 'Summoner': 'Necromancer', 'Bloody Summoner': 'Voidbinder',
    'Rage Fighter': 'Berserker', 'Fist Master': 'Artificer', 'Grow Lancer': 'Warden' };
  function dispRace(r) { return RACE_DISPLAY[r] || r; }
  function dispClass(c) { return CLASS_DISPLAY[c] || c; }
  function classArt(cls) { return 'assets/aethervale/classes/' + (CLASS_ART[cls] || 'einherjar') + '.webp'; }
  function raceArt(race) { return 'assets/aethervale/races/' + (RACE_ART[race] || 'aethborn') + '.webp'; }
  // Aethervale item icons (86 obtained so far), lazy-loaded per screen:
  // starter gear, equipment slots and the character-sheet inventory.
  var ITEM_ART = ["abyssal_loop", "abysswrought_band", "acolyte_chain_grips", "acolytes_circlet", "acolytes_signet", "alien_armor_plate", "allied_hearthstone", "allied_vanguard_duffel", "amber_crimson_armor_plate", "amber_hide", "amberfall_sap_bucket", "amethyst_silver_armor_plate", "ancient_crypt_door", "anglers_feast_platter", "anvilguard_blade", "anvilstance_sabatons", "apprentice_robe", "apprentice_staff", "arcane_dust", "arcane_essence", "arcane_shard", "arcanite_bar", "arcanite_mining_pick", "arcanite_war_axe", "architects_cornerstone", "artificers_welding_cowl", "artisans_eye", "ashbone_war_brand", "ashen_focus_ring", "ashenbark_treads", "ashrunner_boots", "ashstalker_cowl", "ashstalker_grips", "ashstalker_harness", "ashstalker_legguards", "ashstalker_shoulderguards", "ashstalker_treads", "ashstalker_waistband", "ashveil_chest", "ashveil_gloves", "ashveil_helmet", "ashveil_legs", "ashveil_shoulder", "ashwood_axe", "ashwood_log", "automaton_cog_ring", "barrow_grave_offering", "barrowfield_tower_shield", "bastion_kite_shield", "benison_dawnweave_gloves", "benison_dawnweave_helmet", "bogiron_mace", "bogwalker_boots", "bogwalker_gloves", "bogwalker_helm", "bogwalker_robe", "bonewrought_greatsword", "boundstone_helm", "briarroot_staff", "brinewarden_robe", "bronzework_mace", "broodmother_silk_robe", "brookwatch_boots", "brookwatch_gloves", "burnished_thorium_amulet", "copper_bearded_axe", "copper_flanged_mace", "craghorn_staff", "cragmaw_prowlboots", "cragthorn_greatstaff", "crimson_amber_armor_plate", "dawnkeeper_consecrated_mace", "deathless_greatblade", "direfang_greatblade", "drowned_offering", "duskforged_warblade", "eastbrook_arming_sword", "eastbrook_greatsword", "elderwood_axe", "fenbridge_rice_bowl", "forgefathers_warhammer", "hammer_of_the_open_lock", "hammered_copper_band", "heartspring_amulet", "highwatch_greatsword", "highwatch_wallshield"];
  function itemArt(name) { return 'assets/aethervale/items/' + name + '.webp'; }
  var SLOT_ART = { Helm: 'ashveil_helmet', Armor: 'alien_armor_plate',
    Pants: 'ashveil_legs', Gloves: 'ashveil_gloves', Boots: 'ashstalker_treads',
    Weapon: 'anvilguard_blade', Shield: 'bastion_kite_shield',
    Wings: 'arcane_essence', Ring: 'ashen_focus_ring',
    Pendant: 'heartspring_amulet' };
  var GEAR_ART = { 'Training Sword': 'eastbrook_arming_sword',
    'Worn Leather Armor': 'amber_hide', 'Wooden Shield': 'barrowfield_tower_shield',
    'Apprentice Staff': 'apprentice_staff', 'Novice Robe': 'apprentice_robe',
    'Mana Charm': 'arcane_shard', 'Short Bow': 'ashwood_axe',
    'Scout Leathers': 'ashstalker_harness', 'Quiver of Sparks': 'allied_vanguard_duffel',
    'Runed Blade': 'duskforged_warblade', 'Battlemage Coat': 'bogwalker_robe',
    'Arcane Sigil': 'abyssal_loop' };
  function bossArt(seed) {
    var h = 0; seed = String(seed);
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return 'assets/aethervale/bosses/' + BOSS_ART[h % BOSS_ART.length] + '.webp';
  }

  var hero = load(HERO_KEY, { name: '', race: 'Lorencian', cls: 'Dark Knight', playsAs: 'Dark Knight', level: 1, realm: '' });
  var REALM_KEY = 'lorencia_realm_v1';
  var selectedRealm = 'Lorencia [Story]';
  try { selectedRealm = localStorage.getItem(REALM_KEY) || hero.realm || selectedRealm; } catch (e) {}
  function setRealm(name) {
    selectedRealm = name;
    try { localStorage.setItem(REALM_KEY, name); } catch (e) {}
  }
  var ROMAN12 = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var RANK_TITLES = ['Squire of Lorencia', 'Knight Errant', 'Knight of the Tree', 'Banner Knight',
    'Knight Captain', 'Knight Commander', 'Lord of the Marches', 'High Lord', 'Warlord',
    'Grand Warlord', 'Champion of Lorencia', 'Dawnbringer Eternal'];
  function rankIdx(level) { return Math.min(11, Math.floor((Math.max(1, level) - 1) / 60)); }
  function rankOf(level) { return ROMAN12[rankIdx(level)] + ' · ' + RANK_TITLES[rankIdx(level)]; }

  function renderHeroLine() {
    var line = document.getElementById('muHeroLine');
    if (!line) return;
    if (hero.name || hero.saved) {
      line.hidden = false;
      line.textContent = 'Your hero: ' + (hero.name || 'Unnamed') + ' — ' + dispRace(hero.race) + ' ' + dispClass(hero.cls) +
        ' · Lv ' + (hero.level || 1) + ' · ' + rankOf(hero.level || 1) +
        (hero.realm ? ' · ' + hero.realm : '') + ' (plays as ' + hero.playsAs + ' in-game)';
    } else {
      line.hidden = true;
    }
    var chip = document.getElementById('muRealmChip');
    if (chip) chip.textContent = 'Realm: ' + selectedRealm + ' · Change';
    var hudName = document.getElementById('muHudName');
    var hudSub = document.getElementById('muHudSub');
    var hudInitial = document.getElementById('muHudInitial');
    if (hudName) hudName.textContent = hero.name || 'Hero';
    if (hudSub) hudSub.textContent = 'Lv ' + (hero.level || 1) + ' · ' + dispClass(hero.cls) + ' · shell profile';
    if (hudInitial) hudInitial.textContent = (hero.name || '?').charAt(0).toUpperCase();
    var stageInitial = document.getElementById('muStageInitial');
    var stageClass = document.getElementById('muStageClass');
    var stageName = document.getElementById('muStageName');
    if (stageInitial) stageInitial.textContent = (hero.name || '?').charAt(0).toUpperCase();
    if (stageName) stageName.textContent = hero.name || 'Unnamed Hero';
    if (stageClass) stageClass.textContent = dispRace(hero.race) + ' ' + dispClass(hero.cls) + ' · Lv ' + (hero.level || 1) +
      ' · Rank ' + rankOf(hero.level || 1);
    var selName = document.getElementById('muSelectHeroName');
    var selSub = document.getElementById('muSelectHeroSub');
    var selRealm = document.getElementById('muSelectRealm');
    var onRealm = hero.saved && (hero.realm || 'Lorencia [Story]') === selectedRealm;
    if (selName) selName.textContent = onRealm ? (hero.name || 'Unnamed Hero') : 'No Hero on This Realm';
    if (selSub) selSub.textContent = onRealm
      ? dispRace(hero.race) + ' ' + dispClass(hero.cls) + ' · Lv ' + (hero.level || 1) + ' · Rank ' + rankOf(hero.level || 1)
      : (hero.saved ? 'Your hero lives on ' + (hero.realm || 'Lorencia [Story]') : 'Create a hero, or enter the world');
    if (selRealm) selRealm.textContent = 'Realm: ' + selectedRealm + ' · World ' + (typeof selectedWorld === 'function' ? selectedWorld() : 1) + ' · 20 slots';
    var titleArt = document.getElementById('muTitleHeroArt');
    if (titleArt && titleArt.getAttribute('src') !== classArt(hero.cls)) titleArt.src = classArt(hero.cls);
    var selArt = document.getElementById('muSelectHeroImg');
    if (selArt) selArt.src = classArt(hero.cls);
    var hudArt = document.getElementById('muHudArt');
    if (hudArt) hudArt.src = classArt(hero.cls);
    var homeRealm = document.getElementById('muHomeRealm');
    if (homeRealm) homeRealm.textContent = 'Realm: ' + selectedRealm + ' · 9 races × 18 classes · PS5 controller ready';
    var homeStatus = document.getElementById('muHomeRealmStatus');
    if (homeStatus) homeStatus.textContent = selectedRealm + ' · World ' + (typeof selectedWorld === 'function' ? selectedWorld() : 1) + ' · Open';
    var createRealm = document.getElementById('muCreateRealm');
    if (createRealm) createRealm.textContent = 'Realm: ' + selectedRealm + ' · 9 races × 18 classes';
  }

  function pickGrid(elId, items, selected, onPick, render) {
    var grid = document.getElementById(elId);
    if (!grid) return;
    grid.innerHTML = '';
    items.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mu-pick-card' + (item[0] === selected ? ' selected' : '');
      btn.setAttribute('aria-pressed', item[0] === selected ? 'true' : 'false');
      btn.innerHTML = render(item);
      btn.addEventListener('click', function () { onPick(item); });
      grid.appendChild(btn);
    });
  }

  function escHtml(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function classDifficulty(item) {
    return { 'Dark Knight': 'Easy', 'Dark Wizard': 'Medium', 'Fairy Elf': 'Medium', 'Magic Gladiator': 'Hard' }[item[2]] || 'Medium';
  }
  var STARTER_TITLES = ['Squire of Lorencia', 'Rootwarden', 'Dawn-touched'];
  var STARTER_FAIRIES = ['Pebble Sprite', 'Ember Sprite', 'Leaf Sprite'];
  var STARTER_GEAR = {
    'Dark Knight': [['Training Sword', 'Fine'], ['Worn Leather Armor', 'Common'], ['Wooden Shield', 'Common']],
    'Dark Wizard': [['Apprentice Staff', 'Fine'], ['Novice Robe', 'Common'], ['Mana Charm', 'Common']],
    'Fairy Elf': [['Short Bow', 'Fine'], ['Scout Leathers', 'Common'], ['Quiver of Sparks', 'Common']],
    'Magic Gladiator': [['Runed Blade', 'Fine'], ['Battlemage Coat', 'Common'], ['Arcane Sigil', 'Common']]
  };
  var createStep = 1;
  var draftName = '';
  var draftTitle = STARTER_TITLES[0];
  var draftFairy = STARTER_FAIRIES[0];
  function monogram(name) {
    return name.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
  }
  // Party-art focus per playable archetype until the Aethervale pack lands.
  var ARCHETYPE_FOCUS = { 'Dark Knight': '20%', 'Dark Wizard': '-17%', 'Fairy Elf': '-52%', 'Magic Gladiator': '-72%' };

  // ── Attributes / stats / substats (Project Homepage design) ─────────────
  var ATTRS = ['Vigor', 'Mind', 'Endurance', 'Strength', 'Dexterity', 'Intelligence', 'Faith', 'Arcane', 'Spirit'];
  var ATTR_BASE = {
    'Dark Knight':      [16, 9, 15, 17, 11, 8, 11, 7, 12],
    'Dark Wizard':      [11, 16, 10, 8, 11, 17, 10, 17, 13],
    'Fairy Elf':        [12, 12, 13, 11, 17, 12, 13, 11, 14],
    'Magic Gladiator':  [14, 13, 13, 15, 13, 14, 11, 14, 12]
  };
  var RACE_MOD = {
    'Lorencian': [2,0,1,2,0,0,1,0,1], 'Noria Elf': [0,1,0,0,3,1,1,1,1],
    'Devias Frostborn': [3,1,2,1,0,1,0,1,0], 'Atlans Tideborn': [1,2,1,0,1,2,1,2,1],
    'Tarkan Ashborn': [2,0,2,3,0,0,0,1,0], 'Icarus Skyborn': [0,1,1,0,3,1,0,2,1],
    'Losttower Wraithborn': [0,2,0,1,1,2,0,3,1], 'Aida Verdant': [2,1,2,0,2,0,2,0,2],
    'Kanturu Gearborn': [3,0,3,2,0,1,0,0,0]
  };
  var PRESETS = {
    'Balanced': [2,2,2,2,2,2,2,2,2], 'Might': [4,0,3,5,2,0,1,0,3],
    'Arcane': [1,4,1,0,1,4,2,4,1], 'Swift': [2,1,3,2,5,1,1,1,2],
    'Devout': [3,2,2,1,1,1,4,1,3]
  };
  var draftPreset = 'Balanced';
  var draftAlloc = {};
  var spendOpen = false;
  var openAttr = 'Vigor';
  var openStat = 'Health';
  function applyPreset(name) {
    draftPreset = name; draftAlloc = {};
    (PRESETS[name] || []).forEach(function (v, i) { if (v) draftAlloc[ATTRS[i]] = v; });
  }
  applyPreset('Balanced');
  function allocTotal() {
    return ATTRS.reduce(function (n, a) { return n + (draftAlloc[a] || 0); }, 0);
  }
  function attrValues() {
    var base = ATTR_BASE[hero.playsAs] || ATTR_BASE['Dark Knight'];
    var mod = RACE_MOD[hero.race] || RACE_MOD.Lorencian;
    var out = {};
    ATTRS.forEach(function (a, i) { out[a] = base[i] + mod[i] + (draftAlloc[a] || 0); });
    return out;
  }
  function rating12(value, cap) {
    var stars = Math.max(1, Math.min(12, Math.round(value / cap * 12)));
    return { stars: stars, pct: Math.round(stars / 12 * 100),
      glyphs: '★★★★★★★★★★★★'.slice(0, stars) + '☆☆☆☆☆☆☆☆☆☆☆☆'.slice(0, 12 - stars) };
  }
  var STAT_HIERARCHY = {
    Vigor: ['Health', 'Armor', 'Stamina', 'Guard'], Mind: ['Mastery', 'Haste'],
    Endurance: ['Stamina', 'Speed', 'Guard'], Strength: ['Power', 'Guard'],
    Dexterity: ['Speed', 'Critical', 'Haste', 'Versatility'],
    Intelligence: ['Mastery', 'Critical'], Faith: ['Mastery', 'Health'],
    Arcane: ['Mastery', 'Haste'], Spirit: ['Health', 'Versatility', 'Mastery']
  };
  var SUBSTATS = {
    Power: [['Weapon Power', .72], ['Physical Power', .58]],
    Guard: [['Armor', .78], ['Block', .52]],
    Speed: [['Move Speed', .82], ['Attack Speed', .64]],
    Critical: [['Crit Chance', 1], ['Crit Damage', .7]],
    Haste: [['Cast Speed', .8], ['Cooldown', .55]],
    Mastery: [['Elemental Mastery', .76], ['Weapon Mastery', .62]],
    Versatility: [['Damage', .68], ['Defense', .6]],
    Health: [['Max Health', 1], ['Health Regen', .42]],
    Armor: [['Armor Rating', 1], ['Physical Resist', .55]],
    Stamina: [['Max Stamina', 1], ['Stamina Regen', .48]]
  };
  function statValues(av) {
    return {
      Health: 90 + av.Vigor * 6 + av.Spirit * 2,
      Armor: av.Vigor + av.Endurance, Stamina: 70 + av.Endurance * 5,
      Guard: Math.round((av.Strength + av.Endurance) / 1.6),
      Power: Math.round((av.Strength + av.Arcane) / 1.5),
      Speed: 82 + av.Dexterity, Critical: Math.round(av.Dexterity * .7),
      Haste: Math.round((av.Mind + av.Dexterity) / 1.4),
      Mastery: av.Arcane + av.Faith + av.Intelligence,
      Versatility: av.Dexterity + av.Spirit
    };
  }
  var STAT_CAPS = { Health: 400, Armor: 80, Stamina: 300, Guard: 44, Power: 44,
    Speed: 230, Critical: 32, Haste: 48, Mastery: 110, Versatility: 44 };
  function ringHTML(value, cap, numeric) {
    var r = rating12(value, cap);
    return '<span class="mu-ring" role="img" aria-label="' + r.stars + ' of 12 stars">' +
      '<span class="mu-ring-stars">' + r.glyphs + '</span>' +
      '<span class="mu-ring-num">' + r.stars + '/12 · ' + r.pct + '% · ' + numeric + '</span></span>';
  }
  function renderAttributes() {
    var presetBox = document.getElementById('muPresetGrid');
    if (presetBox) {
      presetBox.innerHTML = '';
      Object.keys(PRESETS).forEach(function (name) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mu-choice-btn' + (name === draftPreset ? ' selected' : '');
        btn.setAttribute('aria-pressed', name === draftPreset ? 'true' : 'false');
        btn.textContent = name;
        btn.addEventListener('click', function () { applyPreset(name); renderCreate(); });
        presetBox.appendChild(btn);
      });
    }
    var left = 18 - allocTotal();
    var toggle = document.getElementById('muSpendToggle');
    if (toggle) {
      toggle.textContent = (spendOpen ? 'Done Spending' : 'Spend Points') + ' · ' + left + ' left';
      toggle.setAttribute('aria-expanded', spendOpen ? 'true' : 'false');
    }
    var list = document.getElementById('muAttrList');
    if (!list) return;
    var av = attrValues(), sv = statValues(av);
    list.innerHTML = '';
    ATTRS.forEach(function (a, idx) {
      var li = document.createElement('div');
      li.className = 'mu-attr';
      li.style.setProperty('--arc', (Math.abs(idx - 4) * 7) + 'px');
      var row = document.createElement('div');
      row.className = 'mu-attr-row';
      var main = document.createElement('button');
      main.type = 'button'; main.className = 'mu-attr-main';
      main.setAttribute('aria-expanded', openAttr === a ? 'true' : 'false');
      main.innerHTML = '<span class="mu-attr-name">' + a +
        '<span class="mu-attr-chev">' + (openAttr === a ? '▴' : '▾') + '</span></span>' +
        ringHTML(av[a], 36, av[a]);
      main.addEventListener('click', function () {
        openAttr = openAttr === a ? '' : a;
        if (openAttr) openStat = (STAT_HIERARCHY[a] || [])[0] || '';
        renderAttributes();
      });
      row.appendChild(main);
      if (spendOpen) {
        var ctl = document.createElement('span');
        ctl.className = 'mu-alloc';
        ctl.innerHTML = '<button type="button" aria-label="Decrease ' + a + '"' +
          ((draftAlloc[a] || 0) <= 0 ? ' disabled' : '') + '>−</button>' +
          '<b>' + (draftAlloc[a] || 0) + '</b>' +
          '<button type="button" aria-label="Increase ' + a + '"' +
          (left <= 0 ? ' disabled' : '') + '>+</button>';
        var btns = ctl.querySelectorAll('button');
        btns[0].addEventListener('click', function () {
          draftAlloc[a] = Math.max(0, (draftAlloc[a] || 0) - 1); draftPreset = ''; renderCreate();
        });
        btns[1].addEventListener('click', function () {
          if (allocTotal() >= 18) return;
          draftAlloc[a] = (draftAlloc[a] || 0) + 1; draftPreset = ''; renderCreate();
        });
        row.appendChild(ctl);
      }
      li.appendChild(row);
      if (openAttr === a) {
        var stats = document.createElement('div');
        stats.className = 'mu-stat-list';
        (STAT_HIERARCHY[a] || []).forEach(function (st) {
          var sBtn = document.createElement('button');
          sBtn.type = 'button'; sBtn.className = 'mu-stat-row';
          sBtn.setAttribute('aria-expanded', openStat === st ? 'true' : 'false');
          var suffix = (st === 'Critical' || st === 'Haste' || st === 'Versatility') ? '%' : '';
          sBtn.innerHTML = '<span>' + st + '<span class="mu-attr-chev">' +
            (openStat === st ? '▴' : '▾') + '</span></span>' +
            ringHTML(sv[st], STAT_CAPS[st] || 44, sv[st] + suffix);
          sBtn.addEventListener('click', function () {
            openStat = openStat === st ? '' : st; renderAttributes();
          });
          stats.appendChild(sBtn);
          if (openStat === st) {
            var subs = document.createElement('div');
            subs.className = 'mu-substat-list';
            (SUBSTATS[st] || []).forEach(function (ss) {
              var v = Math.max(1, Math.round(sv[st] * ss[1]));
              var d = document.createElement('div');
              d.className = 'mu-substat-row';
              d.innerHTML = '<span>' + ss[0] + '</span>' +
                ringHTML(v, (STAT_CAPS[st] || 44) * ss[1], v);
              subs.appendChild(d);
            });
            stats.appendChild(subs);
          }
        });
        li.appendChild(stats);
      }
      list.appendChild(li);
    });
  }
  function renderCreate() {
    var nameInput = document.getElementById('muHeroName');
    if (nameInput && document.activeElement !== nameInput) nameInput.value = draftName;
    function arcPick(elId, items, selected, artFn, labelFn, onPick) {
      var box = document.getElementById(elId);
      if (!box) return;
      box.innerHTML = '';
      var mid = (items.length - 1) / 2;
      items.forEach(function (item, i) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mu-arc-pick' + (item[0] === selected ? ' selected' : '');
        btn.setAttribute('aria-pressed', item[0] === selected ? 'true' : 'false');
        btn.setAttribute('aria-label', 'Choose ' + labelFn(item));
        btn.style.setProperty('--arc-y', Math.round(Math.pow(Math.abs(i - mid), 1.6) * 2.2) + 'px');
        btn.innerHTML = '<img src="' + artFn(item[0]) + '" alt="" loading="lazy">' +
          '<span>' + labelFn(item).split(' ')[0].replace('-touched','').replace('-kin','') + '</span>';
        btn.addEventListener('click', function () { onPick(item); });
        box.appendChild(btn);
      });
    }
    arcPick('muRaceGrid', RACES, hero.race, raceArt,
      function (item) { return dispRace(item[0]); },
      function (item) { hero.race = item[0]; renderCreate(); heroVoice('race'); });
    arcPick('muClassBack', CLASSES.slice(8), hero.cls, classArt,
      function (item) { return dispClass(item[0]); },
      function (item) { hero.cls = item[0]; hero.playsAs = item[2]; renderCreate(); heroVoice('class'); });
    arcPick('muClassGrid', CLASSES.slice(0, 8), hero.cls, classArt,
      function (item) { return dispClass(item[0]); },
      function (item) { hero.cls = item[0]; hero.playsAs = item[2]; renderCreate(); heroVoice('class'); });
    var raceInfo = RACES.filter(function (r) { return r[0] === hero.race; })[0] || RACES[0];
    var classInfo = CLASSES.filter(function (c) { return c[0] === hero.cls; })[0] || CLASSES[0];
    var stageImg = document.getElementById('muCreateHeroImg');
    var stageSrc = createStep === 1 ? raceArt(hero.race) : classArt(hero.cls);
    if (stageImg && stageImg.getAttribute('src') !== stageSrc) stageImg.src = stageSrc;
    var stageName = document.getElementById('muCreateHeroName');
    var stageSub = document.getElementById('muCreateHeroSub');
    var typedName = draftName.trim();
    var raceIdx = RACES.findIndex(function (r) { return r[0] === hero.race; });
    var classIdx = CLASSES.findIndex(function (c) { return c[0] === hero.cls; });
    if (createStep === 1) {
      if (stageName) stageName.textContent = dispRace(hero.race);
      if (stageSub) stageSub.textContent = 'Race ' + (raceIdx + 1) + ' of 9 · ' + raceInfo[1];
    } else if (createStep === 2) {
      if (stageName) stageName.textContent = dispClass(hero.cls);
      if (stageSub) stageSub.textContent = 'Class ' + (classIdx + 1) + ' of 18 · ' + classInfo[1] +
        ' · plays as ' + hero.playsAs + ' in-game';
    } else {
      if (stageName) stageName.textContent = typedName || dispClass(hero.cls);
      if (stageSub) stageSub.textContent = dispRace(hero.race) + ' ' + dispClass(hero.cls) +
        ' · plays as ' + hero.playsAs + ' in-game';
    }
    var raceDetail = document.getElementById('muRaceDetail');
    if (raceDetail) raceDetail.innerHTML = '<b>' + dispRace(hero.race) + '</b> — ' + raceInfo[1];
    var classDetail = document.getElementById('muClassDetail');
    if (classDetail) classDetail.innerHTML = '<b>' + dispClass(hero.cls) + '</b> — ' + classInfo[1] +
      ' · Difficulty: ' + classDifficulty(classInfo) + ' · Plays as <b>' + hero.playsAs + '</b> in-game';
    var desc = document.getElementById('muCreateDesc');
    if (desc) {
      desc.innerHTML = 'Beneath the Great Aethertree, where the Fallen God left their crowns in the roots: ' +
        '<b>' + dispRace(hero.race) + ' ' + dispClass(hero.cls) + '</b> — ' + classInfo[1] +
        '. ' + raceInfo[1] + '. Plays as <b>' + hero.playsAs + '</b> in the classic world for now.';
    }
    var levelInput = document.getElementById('muHeroLevel');
    if (levelInput && document.activeElement !== levelInput) levelInput.value = hero.level || 1;
    var rankLine = document.getElementById('muRankLine');
    if (rankLine) {
      rankLine.textContent = 'Level ' + (hero.level || 1) + ' of 720 · Rank ' + rankOf(hero.level || 1) +
        ' · Title: ' + RANK_TITLES[rankIdx(hero.level || 1)] + ' (shell profile for now)';
    }
    var summary = document.getElementById('muCreateSummary');
    if (summary) {
      summary.textContent = selectedRealm + ' · ' + dispRace(hero.race) + ' ' + dispClass(hero.cls) + ' · plays as ' + hero.playsAs;
    }
    renderChoiceRow('muTitleGrid', STARTER_TITLES, draftTitle, function (v) { draftTitle = v; renderCreate(); });
    renderChoiceRow('muFairyGrid', STARTER_FAIRIES, draftFairy, function (v) { draftFairy = v; renderCreate(); });
    var gear = document.getElementById('muGearPreview');
    if (gear) {
      gear.innerHTML = (STARTER_GEAR[hero.playsAs] || STARTER_GEAR['Dark Knight']).map(function (g) {
        return '<div class="mu-gear-row"><img class="mu-item-icon" src="' +
          itemArt(GEAR_ART[g[0]] || 'arcane_shard') + '" alt="" loading="lazy">' +
          '<span class="mu-gear-name">' + g[0] + '</span><span class="mu-rarity-' +
          g[1].toLowerCase() + '">' + g[1] + '</span></div>';
      }).join('');
    }
    var confirm = document.getElementById('muConfirmSummary');
    if (confirm) {
      var nm = draftName;
      confirm.innerHTML =
        '<img class="mu-confirm-art" src="' + classArt(hero.cls) + '" alt="" loading="lazy">' +
        '<div class="mu-confirm-rows">' +
        '<div><span>Name</span><b>' + escHtml(nm.trim() || '—') + '</b></div>' +
        '<div><span>Title</span><b>' + draftTitle + '</b></div>' +
        '<div><span>Race</span><b>' + dispRace(hero.race) + '</b></div>' +
        '<div><span>Class</span><b>' + dispClass(hero.cls) + ' (plays as ' + hero.playsAs + ')</b></div>' +
        '<div><span>Attributes</span><b>' + (draftPreset || 'Custom') + ' · ' + allocTotal() + '/18 points</b></div>' +
        '<div><span>Realm</span><b>' + selectedRealm + '</b></div>' +
        '<div><span>Level</span><b>1 · Rank I · Squire of Lorencia</b></div>' +
        '<div><span>Fairy</span><b>Tier 1 · ' + draftFairy + '</b></div></div>';
    }
    renderAttributes();
    renderCreateStep();
  }
  function renderChoiceRow(id, values, selected, onPick) {
    var el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = '';
    values.forEach(function (v) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mu-choice-btn' + (v === selected ? ' selected' : '');
      btn.setAttribute('aria-pressed', v === selected ? 'true' : 'false');
      btn.textContent = v;
      btn.addEventListener('click', function () { onPick(v); });
      el.appendChild(btn);
    });
  }
  function renderCreateStep() {
    document.querySelectorAll('.mu-create-panel').forEach(function (panel) {
      panel.hidden = parseInt(panel.getAttribute('data-panel'), 10) !== createStep;
    });
    document.querySelectorAll('.mu-create-steps [data-step]').forEach(function (li) {
      var n = parseInt(li.getAttribute('data-step'), 10);
      li.classList.toggle('active', n === createStep);
      li.classList.toggle('done', n < createStep);
      li.setAttribute('aria-pressed', n === createStep ? 'true' : 'false');
    });
    var primary = document.getElementById('muCreateSave');
    if (primary) primary.textContent = createStep === 5 ? 'Create Hero & Enter World' : 'Next';
    var back = document.getElementById('muCreateBack');
    if (back) back.textContent = createStep === 1 ? 'Back to Characters' : 'Back';
  }
  function openCreate() {
    createStep = 1;
    spendOpen = false; openAttr = 'Vigor'; openStat = 'Health';
    if (hero.alloc && Object.keys(hero.alloc).length) {
      draftAlloc = Object.assign({}, hero.alloc); draftPreset = hero.preset || '';
    } else applyPreset('Balanced');
    draftName = '';
    draftTitle = hero.title && STARTER_TITLES.indexOf(hero.title) !== -1 ? hero.title : STARTER_TITLES[0];
    draftFairy = hero.fairyChoice && STARTER_FAIRIES.indexOf(hero.fairyChoice) !== -1 ? hero.fairyChoice : STARTER_FAIRIES[0];
    renderCreate();
    openScreen('muCreateScreen');
  }
  function createBack() {
    if (createStep > 1) { createStep--; renderCreate(); return; }
    closeScreen(document.getElementById('muCreateScreen'));
    renderSelect(); openScreen('muSelectScreen');
  }
  function validateCreateName() {
    var input = document.getElementById('muHeroName');
    var error = document.getElementById('muCreateError');
    if (input) draftName = input.value;
    var name = draftName.trim();
    var msg = '';
    if (!name) msg = 'Your hero needs a name — tap the name bar and type 4–10 letters or numbers.';
    else if (!/^[A-Za-z0-9]{4,10}$/.test(name)) {
      msg = name.length < 4
        ? 'Too short — hero names are 4–10 letters or numbers. Add ' + (4 - name.length) + ' more.'
        : 'Use only letters and numbers, 4–10 characters — no spaces or symbols.';
    }
    // Re-creating with your current hero's name overwrites that hero —
    // it is not "taken". Blocking it dead-ended the name bar.
    if (error) {
      error.hidden = !msg; error.textContent = msg;
      if (msg) error.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    if (input) { input.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) input.focus({ preventScroll: true }); }
    return !msg;
  }
  function startHomeCreation() {
    renderCreate(); renderHeroLine();
    renderRealms(); openScreen('muRealmsScreen');
    toast('Choose your realm and world — then create your ' + dispRace(hero.race) + ' ' + dispClass(hero.cls));
  }
  function renderHomePicks() {
    var raceBox = document.getElementById('muHomeRacePicks');
    if (raceBox) {
      raceBox.innerHTML = '';
      RACES.forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'mu-home-pick';
        btn.innerHTML = '<img src="' + raceArt(item[0]) + '" alt="" loading="lazy"><span><b>' + dispRace(item[0]) + '</b><small>' + item[1] + '</small></span>';
        btn.addEventListener('click', function () { hero.race = item[0]; startHomeCreation(); });
        raceBox.appendChild(btn);
      });
    }
    var classBox = document.getElementById('muHomeClassPicks');
    if (classBox) {
      classBox.innerHTML = '';
      CLASSES.forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'mu-home-pick';
        btn.innerHTML = '<img src="' + classArt(item[0]) + '" alt="" loading="lazy"><span><b>' + dispClass(item[0]) + '</b><small>' + item[1] + ' · plays as ' + item[2] + '</small></span>';
        btn.addEventListener('click', function () { hero.cls = item[0]; hero.playsAs = item[2]; startHomeCreation(); });
        classBox.appendChild(btn);
      });
    }
  }
  renderHomePicks();
  renderCreate();
  renderHeroLine();
  var playLabel = document.getElementById('muPlayLabel');
  if (playLabel && hero.saved) playLabel.textContent = 'Continue';

  var heroNameInput = document.getElementById('muHeroName');
  if (heroNameInput) heroNameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      heroNameInput.blur();
      var next = document.getElementById('muCreateSave');
      if (next) next.click();
    }
  });
  if (heroNameInput) heroNameInput.addEventListener('input', function () {
    draftName = heroNameInput.value;
    var stageName = document.getElementById('muCreateHeroName');
    if (stageName) stageName.textContent = draftName.trim() || dispClass(hero.cls);
    var err = document.getElementById('muCreateError'); if (err) err.hidden = true;
  });
  var levelRange = document.getElementById('muHeroLevel');
  if (levelRange) levelRange.addEventListener('input', function () {
    hero.level = Math.max(1, Math.min(720, parseInt(levelRange.value, 10) || 1));
    renderCreate();
  });
  bind('muCreateBack', createBack);
  bind('muCreateBackHead', createBack);
  function gotoCreateStep(n) {
    if (n === 5 && !validateCreateName()) { createStep = 4; renderCreate(); focusHeroName(); return; }
    createStep = Math.max(1, Math.min(5, n));
    renderCreate();
    if (createStep === 4) focusHeroName();
  }
  function focusHeroName() {
    var ni = document.getElementById('muHeroName');
    if (ni) setTimeout(function () {
      ni.focus({ preventScroll: true });
      ni.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 60);
  }
  document.querySelectorAll('.mu-create-steps [data-step]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      gotoCreateStep(parseInt(btn.getAttribute('data-step'), 10));
    });
  });
  bind('muSpendToggle', function () { spendOpen = !spendOpen; renderAttributes(); });
  bind('muSpendReset', function () {
    ATTRS.forEach(function (a) { draftAlloc[a] = 0; });
    draftPreset = ''; spendOpen = true; renderAttributes();
    toast('18 creation points freed — spend them your way');
  });
  bind('muCreateSave', function () {
    if (createStep < 4) { gotoCreateStep(createStep + 1); return; }
    if (createStep === 4) {
      if (!validateCreateName()) return;
      gotoCreateStep(5); return;
    }
    if (!validateCreateName()) { gotoCreateStep(4); return; }
    hero.name = draftName.trim().slice(0, 10);
    hero.inGameName = hero.name;
    hero.title = draftTitle;
    hero.fairyChoice = draftFairy;
    hero.preset = draftPreset;
    hero.alloc = Object.assign({}, draftAlloc);
    hero.attrs = attrValues();
    hero.level = 1;
    hero.saved = true;
    hero.realm = selectedRealm;
    save(HERO_KEY, hero);
    renderHeroLine();
    var label = document.getElementById('muPlayLabel');
    if (label) label.textContent = 'Continue';
    closeScreen(document.getElementById('muCreateScreen'));
    heroVoice('created');
    toast(hero.name + ' the ' + dispClass(hero.cls) + ' created on ' + selectedRealm +
      ' — entering as ' + hero.playsAs);
    startEnterWorld();
  });

  // ── Instances roster: 30 / 20 / 25 / 15 ──────────────────────────────────
  // Entries are placeholders until the Lorencia design spec names them.
  var INSTANCES = {"dungeons": [["Cellars of Lorencia", "Lorencia", "10\u201325", "1 (+NPCs)", "Warlord of Lorencia", "T3", "T1"], ["Rat King's Warren", "Noria", "22\u201337", "1 (+NPCs)", "Matriarch of Noria", "T3", "\u2014"], ["Noria Spider Hollow", "Devias", "34\u201349", "1 (+NPCs)", "Giant of Devias", "T3", "\u2014"], ["Frostbite Mines", "Dungeon", "46\u201361", "1 (+NPCs)", "Archlich of Dungeon", "T3", "T2"], ["Devias Ice Caves", "Atlans", "58\u201373", "1 (+NPCs)", "Balrog of Atlans", "T3", "\u2014"], ["Sunken Stair of Atlans", "Lost Tower", "70\u201385", "1 (+NPCs)", "Roc of Lost Tower", "T3", "\u2014"], ["Coral Crypts", "Tarkan", "82\u201397", "1 (+NPCs)", "Treant of Tarkan", "T3", "T3"], ["Lost Tower Vaults", "Icarus", "94\u2013109", "1 (+NPCs)", "Titan of Icarus", "T4", "\u2014"], ["Wraith Library", "Aida*", "106\u2013121", "1 (+NPCs)", "Champion of Aida", "T4", "\u2014"], ["Tarkan Ash Pits", "Kanturu*", "118\u2013133", "1 (+NPCs)", "Wraith King of Kanturu", "T4", "T4"], ["Ember Forge Depths", "Blood Castle", "130\u2013145", "1 (+NPCs)", "Dragon of Blood Castle", "T4", "\u2014"], ["Icarus Cloud Docks", "Devil Square", "142\u2013157", "1 (+NPCs)", "Phoenix of Devil Square", "T4", "\u2014"], ["Sky Pirate Roost", "Chaos Castle*", "154\u2013169", "1 (+NPCs)", "Golem of Chaos Castle", "T4", "T5"], ["Aida Root Maze*", "Arena", "166\u2013181", "1 (+NPCs)", "Hydra of Arena", "T4", "\u2014"], ["Verdant Hollow*", "Exile", "178\u2013193", "1 (+NPCs)", "Reaper of Exile", "T5", "\u2014"], ["Kanturu Gearworks*", "Lorencia", "190\u2013205", "1 (+NPCs)", "Warlord of Lorencia", "T5", "T6"], ["Clockwork Sewers*", "Noria", "202\u2013217", "1 (+NPCs)", "Matriarch of Noria", "T5", "\u2014"], ["Blood Castle Gatehouse", "Devias", "214\u2013229", "1 (+NPCs)", "Giant of Devias", "T5", "\u2014"], ["Crimson Chapel", "Dungeon", "226\u2013241", "1 (+NPCs)", "Archlich of Dungeon", "T5", "T7"], ["Devil Square Undercroft", "Atlans", "238\u2013253", "1 (+NPCs)", "Balrog of Atlans", "T5", "\u2014"], ["Chaos Castle Cells*", "Lost Tower", "250\u2013265", "1 (+NPCs)", "Roc of Lost Tower", "T5", "\u2014"], ["Arena Beast Pens", "Tarkan", "262\u2013277", "1 (+NPCs)", "Treant of Tarkan", "T6", "T8"], ["Exile's Prison", "Icarus", "274\u2013289", "1 (+NPCs)", "Titan of Icarus", "T6", "\u2014"], ["Golden Tree Roots", "Aida*", "286\u2013301", "1 (+NPCs)", "Champion of Aida", "T6", "\u2014"], ["Goblin Toll Road", "Kanturu*", "298\u2013313", "1 (+NPCs)", "Wraith King of Kanturu", "T6", "T9"], ["Bandit Stockade", "Blood Castle", "310\u2013325", "1 (+NPCs)", "Dragon of Blood Castle", "T6", "\u2014"], ["Drowned Bell Tower", "Devil Square", "322\u2013337", "1 (+NPCs)", "Phoenix of Devil Square", "T6", "\u2014"], ["Mirror Halls of Devias", "Chaos Castle*", "334\u2013349", "1 (+NPCs)", "Golem of Chaos Castle", "T6", "T9"], ["Dragon's Hoard Approach", "Arena", "346\u2013361", "1 (+NPCs)", "Hydra of Arena", "T7", "\u2014"], ["Throne of the Ashen King", "Exile", "358\u2013373", "1 (+NPCs)", "Reaper of Exile", "T7", "\u2014"]], "raids": [["Siege of Lorencia Gate", "Lorencia", "80\u201395", "1 (+NPCs, cap 12)", "Warlord of Lorencia", "T5", "T1"], ["The Golden Tree Burns", "Noria", "98\u2013113", "1 (+NPCs, cap 12)", "Matriarch of Noria", "T5", "\u2014"], ["Frost Giant of Devias", "Devias", "116\u2013131", "1 (+NPCs, cap 12)", "Giant of Devias", "T5", "\u2014"], ["Leviathan of Atlans", "Dungeon", "134\u2013149", "1 (+NPCs, cap 12)", "Archlich of Dungeon", "T5", "T2"], ["Archlich of Lost Tower", "Atlans", "152\u2013167", "1 (+NPCs, cap 12)", "Balrog of Atlans", "T5", "\u2014"], ["Ashen Balrog of Tarkan", "Lost Tower", "170\u2013185", "1 (+NPCs, cap 12)", "Roc of Lost Tower", "T6", "\u2014"], ["Storm Roc of Icarus", "Tarkan", "188\u2013203", "1 (+NPCs, cap 12)", "Treant of Tarkan", "T6", "T3"], ["Elder Treant of Aida*", "Icarus", "206\u2013221", "1 (+NPCs, cap 12)", "Titan of Icarus", "T6", "\u2014"], ["Gear Titan of Kanturu*", "Aida*", "224\u2013239", "1 (+NPCs, cap 12)", "Champion of Aida", "T6", "\u2014"], ["Blood Castle Throne", "Kanturu*", "242\u2013257", "1 (+NPCs, cap 12)", "Wraith King of Kanturu", "T6", "T4"], ["Devil Square Incursion", "Blood Castle", "260\u2013275", "1 (+NPCs, cap 12)", "Dragon of Blood Castle", "T7", "\u2014"], ["Chaos Castle Crown War*", "Devil Square", "278\u2013293", "1 (+NPCs, cap 12)", "Phoenix of Devil Square", "T7", "\u2014"], ["Arena Champion's Fall", "Chaos Castle*", "296\u2013311", "1 (+NPCs, cap 12)", "Golem of Chaos Castle", "T7", "T5"], ["Exile Warlord", "Arena", "314\u2013329", "1 (+NPCs, cap 12)", "Hydra of Arena", "T7", "\u2014"], ["Nine Fairies' Trial", "Exile", "332\u2013347", "1 (+NPCs, cap 12)", "Reaper of Exile", "T7", "\u2014"], ["Dragon of the Deep", "Lorencia", "350\u2013365", "1 (+NPCs, cap 12)", "Warlord of Lorencia", "T8", "T6"], ["Phoenix Reborn", "Noria", "368\u2013383", "1 (+NPCs, cap 12)", "Matriarch of Noria", "T8", "\u2014"], ["Wraith King's Court", "Devias", "386\u2013401", "1 (+NPCs, cap 12)", "Giant of Devias", "T8", "\u2014"], ["The Gearborn Rebellion*", "Dungeon", "404\u2013419", "1 (+NPCs, cap 12)", "Archlich of Dungeon", "T8", "T7"], ["Final Dawn over Lorencia", "Atlans", "422\u2013437", "1 (+NPCs, cap 12)", "Balrog of Atlans", "T8", "\u2014"]], "trials": [["Trial of the Squire", "Lorencia", "30\u201345", "1 (+NPCs, cap 6)", "Warlord of Lorencia", "T4", "T1"], ["Trial of Leaves", "Noria", "44\u201359", "1 (+NPCs, cap 6)", "Matriarch of Noria", "T4", "\u2014"], ["Trial of Frost", "Devias", "58\u201373", "1 (+NPCs, cap 6)", "Giant of Devias", "T4", "\u2014"], ["Trial of Tides", "Dungeon", "72\u201387", "1 (+NPCs, cap 6)", "Archlich of Dungeon", "T4", "T2"], ["Trial of Ash", "Atlans", "86\u2013101", "1 (+NPCs, cap 6)", "Balrog of Atlans", "T4", "\u2014"], ["Trial of Winds", "Lost Tower", "100\u2013115", "1 (+NPCs, cap 6)", "Roc of Lost Tower", "T4", "\u2014"], ["Trial of Graves", "Tarkan", "114\u2013129", "1 (+NPCs, cap 6)", "Treant of Tarkan", "T5", "T3"], ["Trial of Roots", "Icarus", "128\u2013143", "1 (+NPCs, cap 6)", "Titan of Icarus", "T5", "\u2014"], ["Trial of Gears", "Aida*", "142\u2013157", "1 (+NPCs, cap 6)", "Champion of Aida", "T5", "\u2014"], ["Trial of Blood", "Kanturu*", "156\u2013171", "1 (+NPCs, cap 6)", "Wraith King of Kanturu", "T5", "T4"], ["Trial of Chaos", "Blood Castle", "170\u2013185", "1 (+NPCs, cap 6)", "Dragon of Blood Castle", "T5", "\u2014"], ["Trial of the Arena", "Devil Square", "184\u2013199", "1 (+NPCs, cap 6)", "Phoenix of Devil Square", "T5", "\u2014"], ["Trial of Exile", "Chaos Castle*", "198\u2013213", "1 (+NPCs, cap 6)", "Golem of Chaos Castle", "T6", "T5"], ["Trial of Dawn", "Arena", "212\u2013227", "1 (+NPCs, cap 6)", "Hydra of Arena", "T6", "\u2014"], ["Trial of Dusk", "Exile", "226\u2013241", "1 (+NPCs, cap 6)", "Reaper of Exile", "T6", "\u2014"], ["Trial of Storms", "Lorencia", "240\u2013255", "1 (+NPCs, cap 6)", "Warlord of Lorencia", "T6", "T6"], ["Trial of Embers", "Noria", "254\u2013269", "1 (+NPCs, cap 6)", "Matriarch of Noria", "T6", "\u2014"], ["Trial of Mirrors", "Devias", "268\u2013283", "1 (+NPCs, cap 6)", "Giant of Devias", "T6", "\u2014"], ["Trial of Chains", "Dungeon", "282\u2013297", "1 (+NPCs, cap 6)", "Archlich of Dungeon", "T7", "T7"], ["Trial of Wings", "Atlans", "296\u2013311", "1 (+NPCs, cap 6)", "Balrog of Atlans", "T7", "\u2014"], ["Trial of Thorns", "Lost Tower", "310\u2013325", "1 (+NPCs, cap 6)", "Roc of Lost Tower", "T7", "\u2014"], ["Trial of Stars", "Tarkan", "324\u2013339", "1 (+NPCs, cap 6)", "Treant of Tarkan", "T7", "T8"], ["Trial of the Deep", "Icarus", "338\u2013353", "1 (+NPCs, cap 6)", "Titan of Icarus", "T7", "\u2014"], ["Trial of the Crown", "Aida*", "352\u2013367", "1 (+NPCs, cap 6)", "Champion of Aida", "T7", "\u2014"], ["Trial of the Golden Tree", "Kanturu*", "366\u2013381", "1 (+NPCs, cap 6)", "Wraith King of Kanturu", "T8", "T9"]], "towers": [["Tower of Lorencia", "Lorencia", "50\u201365", "1 (+NPCs, cap 4)", "Warlord of Lorencia", "T5", "T1"], ["Tower of Noria", "Noria", "70\u201385", "1 (+NPCs, cap 4)", "Matriarch of Noria", "T5", "\u2014"], ["Tower of Devias", "Devias", "90\u2013105", "1 (+NPCs, cap 4)", "Giant of Devias", "T5", "\u2014"], ["Tower of Atlans", "Dungeon", "110\u2013125", "1 (+NPCs, cap 4)", "Archlich of Dungeon", "T6", "T2"], ["Lost Tower Ascent", "Atlans", "130\u2013145", "1 (+NPCs, cap 4)", "Balrog of Atlans", "T6", "\u2014"], ["Tower of Tarkan", "Lost Tower", "150\u2013165", "1 (+NPCs, cap 4)", "Roc of Lost Tower", "T6", "\u2014"], ["Tower of Icarus", "Tarkan", "170\u2013185", "1 (+NPCs, cap 4)", "Treant of Tarkan", "T7", "T3"], ["Tower of Aida*", "Icarus", "190\u2013205", "1 (+NPCs, cap 4)", "Titan of Icarus", "T7", "\u2014"], ["Tower of Kanturu*", "Aida*", "210\u2013225", "1 (+NPCs, cap 4)", "Champion of Aida", "T7", "\u2014"], ["Blood Tower", "Kanturu*", "230\u2013245", "1 (+NPCs, cap 4)", "Wraith King of Kanturu", "T8", "T4"], ["Devil Tower", "Blood Castle", "250\u2013265", "1 (+NPCs, cap 4)", "Dragon of Blood Castle", "T8", "\u2014"], ["Chaos Tower*", "Devil Square", "270\u2013285", "1 (+NPCs, cap 4)", "Phoenix of Devil Square", "T8", "\u2014"], ["Arena Tower", "Chaos Castle*", "290\u2013305", "1 (+NPCs, cap 4)", "Golem of Chaos Castle", "T9", "T5"], ["Exile Tower", "Arena", "310\u2013325", "1 (+NPCs, cap 4)", "Hydra of Arena", "T9", "\u2014"], ["Tower of the Golden Tree", "Exile", "330\u2013345", "1 (+NPCs, cap 4)", "Reaper of Exile", "T9", "\u2014"]]};
  var finderKind = 'dungeons', finderRole = 'Damage', finderQueue = null, finderTimer = null;
  function finderDifficulty() { var el = document.getElementById('muFinderDifficulty'); return el ? el.value : 'Normal'; }
  function renderFinderQueue() {
    var box = document.getElementById('muFinderQueue'); if (!box) return;
    if (!finderQueue) {
      box.innerHTML = '<span class="mu-finder-queue-idle">Pick an instance and press Queue. Solo queue: companions fill the other roles &mdash; this is not multiplayer matchmaking.</span>';
      return;
    }
    var q = finderQueue;
    box.innerHTML = '<div class="mu-finder-queue-main"><b>' + q.name + '</b><span>' + q.difficulty +
      ' \u00b7 You: ' + q.role + ' \u00b7 Companions: ' + q.companions + '</span><span class="mu-finder-queue-state">' +
      q.state + '</span></div><div class="mu-finder-queue-actions">' +
      (q.ready ? '<button type="button" id="muFinderEnter" class="mu-toggle mu-finder-enter">Enter (shell preview)</button>' : '') +
      '<button type="button" id="muFinderLeave" class="mu-toggle">Leave queue</button></div>';
    var leave = document.getElementById('muFinderLeave');
    if (leave) leave.addEventListener('click', function () {
      finderQueue = null; if (finderTimer) clearTimeout(finderTimer);
      renderFinderQueue(); renderInstances(finderKind); toast('Left the dungeon queue');
    });
    var enter = document.getElementById('muFinderEnter');
    if (enter) enter.addEventListener('click', function () {
      toast(q.name + ': shell preview only \u2014 this instance is not yet playable inside the classic world bundle.');
    });
  }
  function queueForInstance(r) {
    var roles = ['Tank', 'Healer', 'Damage', 'Damage'].filter(function (x) { return x !== finderRole; });
    finderQueue = { name: r[0], difficulty: finderDifficulty(), role: finderRole,
      companions: roles.slice(0, 3).join(', '), ready: false,
      state: 'Finding companions\u2026 (simulated solo queue)' };
    renderFinderQueue(); renderInstances(finderKind);
    if (finderTimer) clearTimeout(finderTimer);
    finderTimer = setTimeout(function () {
      if (!finderQueue) return;
      finderQueue.ready = true;
      finderQueue.state = 'Group ready \u2014 companion party assembled (simulated). Entering shows the shell preview; the instance itself is not yet in the classic bundle.';
      renderFinderQueue();
    }, 1800);
  }
  function renderInstances(kind) {
    finderKind = kind || finderKind;
    var list = document.getElementById('muInstanceList');
    if (!list) return;
    var query = ((document.getElementById('muFinderSearch') || {}).value || '').toLowerCase();
    var rows = (INSTANCES[finderKind] || INSTANCES.dungeons).filter(function (r) {
      return !query || (r[0] + ' ' + r[1] + ' ' + r[4]).toLowerCase().indexOf(query) !== -1;
    });
    list.innerHTML = '';
    if (!rows.length) { list.innerHTML = '<p class="mu-pick-note">No instances match your search.</p>'; return; }
    rows.forEach(function (r) {
      var row = document.createElement('div'); row.className = 'mu-instance-row mu-finder-row';
      var queued = finderQueue && finderQueue.name === r[0];
      row.innerHTML = '<img class="mu-row-thumb" src="' + bossArt(r[4] + r[0]) + '" alt="" loading="lazy">' +
        '<span class="mu-finder-info"><span class="mu-instance-name">' + r[0] + '</span>' +
        '<span class="mu-instance-meta">Lv ' + r[2] + ' \u00b7 ' + r[1] + ' \u00b7 ' + r[3] + '<br>Boss: ' + r[4] +
        ' \u00b7 Rewards rarity \u2264' + r[5] + (r[6] !== '\u2014' ? ' \u00b7 Fairy ' + r[6] : '') +
        ' \u00b7 ' + finderDifficulty() + '</span></span>';
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mu-toggle mu-finder-queue-btn';
      btn.textContent = queued ? 'Queued' : 'Queue';
      btn.disabled = !!queued;
      btn.setAttribute('aria-label', 'Queue for ' + r[0] + ' as ' + finderRole);
      btn.addEventListener('click', function () { queueForInstance(r); });
      row.appendChild(btn); list.appendChild(row);
    });
  }
  renderInstances('dungeons'); renderFinderQueue();
  var instTabs = document.getElementById('muInstanceTabs');
  if (instTabs) instTabs.querySelectorAll('.mu-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      instTabs.querySelectorAll('.mu-tab-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active'); renderInstances(btn.getAttribute('data-inst'));
    });
  });
  var finderSearch = document.getElementById('muFinderSearch');
  if (finderSearch) finderSearch.addEventListener('input', function () { renderInstances(finderKind); });
  var finderDiff = document.getElementById('muFinderDifficulty');
  if (finderDiff) finderDiff.addEventListener('change', function () { renderInstances(finderKind); });
  document.querySelectorAll('.mu-finder-roles [data-role]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      finderRole = btn.getAttribute('data-role');
      document.querySelectorAll('.mu-finder-roles [data-role]').forEach(function (b) {
        var on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      renderInstances(finderKind);
    });
  });


  // ── Campaign journal: 12 acts, 50 chapters ───────────────────────────────
  // Chapter names/levels are placeholders until the design spec lands.
  var CAMPAIGN_KEY = 'lorencia_campaign_v1';
  var ACTS = [["I", "The Golden Tree Wakes", "Lorencia/Noria", "1\u201340", [[1, "First Light", "Lorencia", "\u2014"], [2, "The Toll Road", "Lorencia", "\u2014"], [3, "Wolves at the Gate", "Lorencia", "\u2014"], [4, "The Sprite's Plea", "Lorencia", "\u2014"], [5, "Roots of Gold", "Lorencia", "Fairy T1"]]], ["II", "Frost over Devias", "Devias/Dungeon", "40\u201380", [[6, "Snowblind", "Devias", "\u2014"], [7, "The Frozen Bell", "Devias", "\u2014"], [8, "Mines of Teeth", "Devias", "\u2014"], [9, "The Frost Giant Stirs", "Devias", "Fairy T2"]]], ["III", "The Drowned Bell", "Atlans", "80\u2013120", [[10, "Low Tide", "Atlans", "\u2014"], [11, "Coral Crypts", "Atlans", "\u2014"], [12, "The Drowned Choir", "Atlans", "\u2014"], [13, "Leviathan's Shadow", "Atlans", "Fairy T3"]]], ["IV", "Library of the Dead", "Lost Tower", "120\u2013160", [[14, "Dust and Tomes", "Lost Tower", "\u2014"], [15, "The Wraith Librarian", "Lost Tower", "\u2014"], [16, "Mirror Halls", "Lost Tower", "\u2014"], [17, "The Archlich Wakes", "Lost Tower", "Fairy T4"]]], ["V", "Ashes of Tarkan", "Tarkan", "160\u2013200", [[18, "Ashfall", "Tarkan", "\u2014"], [19, "Ember Forge", "Tarkan", "\u2014"], [20, "The Balrog's Tithe", "Tarkan", "\u2014"], [21, "Phoenix Egg", "Tarkan", "Fairy T5"]]], ["VI", "Wings over Icarus", "Icarus", "200\u2013240", [[22, "Cloud Docks", "Icarus", "\u2014"], [23, "Sky Pirates", "Icarus", "\u2014"], [24, "The Storm Roc", "Icarus", "\u2014"], [25, "Wings of the Fallen", "Icarus", "Fairy T6"]]], ["VII", "Blood and Chaos", "Blood Castle/Devil Square", "240\u2013280", [[26, "The Crimson Chapel", "Blood Castle", "\u2014"], [27, "Devil's Invitation", "Blood Castle", "\u2014"], [28, "Throne of Blood", "Blood Castle", "\u2014"], [29, "Incursion", "Blood Castle", "Fairy T7"]]], ["VIII", "The Verdant Deep", "Aida*", "280\u2013320", [[30, "Root Maze", "Aida*", "\u2014"], [31, "The Verdant Hollow", "Aida*", "\u2014"], [32, "Elder Treant", "Aida*", "\u2014"], [33, "Heart of Aida", "Aida*", "Fairy T8"]]], ["IX", "Gears of Kanturu", "Kanturu*", "320\u2013360", [[34, "Gearworks", "Kanturu*", "\u2014"], [35, "Clockwork Sewers", "Kanturu*", "\u2014"], [36, "The Gear Titan", "Kanturu*", "\u2014"], [37, "Rebellion of Iron", "Kanturu*", "Fairy T9"]]], ["X", "Crown of Chaos", "Chaos Castle*/Arena", "360\u2013400", [[38, "Cells of Chaos", "Chaos Castle*", "\u2014"], [39, "Arena of Crowns", "Chaos Castle*", "\u2014"], [40, "Crown War", "Chaos Castle*", "\u2014"], [41, "The Champion Falls", "Chaos Castle*", "Fairy T9"]]], ["XI", "Exile of the Nine", "Exile/all maps", "400\u2013450", [[42, "Nine Fairies Scattered", "Exile", "\u2014"], [43, "Courts of the Wraith King", "Exile", "\u2014"], [44, "Dragon of the Deep", "Exile", "\u2014"], [45, "The Long Night", "Exile", "Fairy T9"]]], ["XII", "Final Dawn", "Lorencia/Golden Tree", "450\u2013500", [[46, "Siege of Lorencia", "Lorencia", "\u2014"], [47, "The Tree Burns", "Lorencia", "\u2014"], [48, "Nine Fairies United", "Lorencia", "\u2014"], [49, "Final Dawn", "Lorencia", "\u2014"], [50, "Lorencia Eternal", "Lorencia", "Fairy T9"]]]];
  var campaign = load(CAMPAIGN_KEY, { done: [], side: [] });

  function checkButton(done, label, onToggle) {
    var check = document.createElement('button');
    check.type = 'button';
    check.className = 'mu-check' + (done ? ' done' : '');
    check.setAttribute('role', 'checkbox');
    check.setAttribute('aria-checked', done ? 'true' : 'false');
    check.setAttribute('aria-label', label);
    check.textContent = done ? '◆' : '◇';
    check.addEventListener('click', onToggle);
    return check;
  }

  function renderCampaign() {
    var list = document.getElementById('muCampaignList');
    if (!list) return;
    list.innerHTML = '';
    ACTS.forEach(function (act) {
      var head = document.createElement('h3');
      head.className = 'mu-pick-title';
      head.textContent = 'Act ' + act[0] + ' — ' + act[1] + ' · ' + act[2] + ' · Lv ' + act[3];
      list.appendChild(head);
      act[4].forEach(function (ch) {
        var num = ch[0];
        var done = campaign.done.indexOf(num) !== -1;
        var row = document.createElement('div');
        row.className = 'mu-instance-row';
        var thumb = document.createElement('img');
        thumb.className = 'mu-row-thumb'; thumb.loading = 'lazy'; thumb.alt = '';
        thumb.src = 'assets/aethervale/monsters/' + MONSTER_ART[(num * 7) % MONSTER_ART.length] + '.webp';
        row.appendChild(thumb);
        var label = document.createElement('span');
        label.className = 'mu-instance-name';
        label.innerHTML = 'Ch ' + num + ' · ' + ch[1] +
          ' <span class="mu-instance-meta">' + ch[2] + (ch[3] !== '—' ? ' · Unlocks ' + ch[3] : '') + '</span>';
        row.appendChild(label);
        row.appendChild(checkButton(done, 'Mark chapter ' + num + (done ? ' not complete' : ' complete'), function () {
          var at = campaign.done.indexOf(num);
          if (at === -1) campaign.done.push(num); else campaign.done.splice(at, 1);
          save(CAMPAIGN_KEY, campaign);
          renderCampaign();
        }));
        list.appendChild(row);
      });
    });
    var tracker = document.getElementById('muQuestTracker');
    if (tracker) {
      var next = null;
      ACTS.forEach(function (act) { act[4].forEach(function (ch) {
        if (!next && campaign.done.indexOf(ch[0]) === -1) next = { act: act, ch: ch };
      }); });
      tracker.innerHTML = next
        ? '<span class="mu-tracker-act">Act ' + next.act[0] + ' · ' + next.act[1] + '</span>' +
          '<span class="mu-tracker-ch">Ch ' + next.ch[0] + ' · ' + next.ch[1] + '</span>' +
          '<span class="mu-tracker-meta">' + next.ch[2] + ' · ' + campaign.done.length + '/50 chapters</span>'
        : '<span class="mu-tracker-act">Campaign complete</span><span class="mu-tracker-ch">Lorencia Eternal</span>';
    }
    var progress = document.getElementById('muCampaignProgress');
    if (progress) {
      progress.textContent = campaign.done.length + ' of 50 chapters complete · ' +
        campaign.side.length + ' side-quest packs complete (saved on this device).';
    }
    renderSideQuests();
  }

  var SIDE_TYPES = [
    ['Hunt', 6, 'Kill a monster family'], ['Gather', 4, 'Collect drops, herbs, ore'],
    ['Escort', 2, 'Protect a caravan or hero'], ['Bounty', 3, 'Named elite or boss mark'],
    ['Dungeon', 3, 'Clear an instance'], ['Fairy Bond', 2, 'Feed, train, play with your fairy'],
    ['Crafting', 2, 'Forge a renamed gear piece'], ['World Event', 2, 'Invasion, Blood Castle, Devil Square']
  ];
  function renderSideQuests() {
    var list = document.getElementById('muSideQuestList');
    if (!list) return;
    list.innerHTML = '';
    SIDE_TYPES.forEach(function (type) {
      var head = document.createElement('h3');
      head.className = 'mu-pick-title';
      head.textContent = type[0] + ' — ' + type[1] + ' per act · ' + type[2];
      list.appendChild(head);
      ACTS.forEach(function (act) {
        var id = type[0] + '-' + act[0];
        var done = campaign.side.indexOf(id) !== -1;
        var row = document.createElement('div');
        row.className = 'mu-instance-row';
        var label = document.createElement('span');
        label.className = 'mu-instance-name';
        label.innerHTML = type[0] + ' quests · Act ' + act[0] +
          ' <span class="mu-instance-meta">' + type[1] + ' quests · Lv ' + act[3] + '</span>';
        row.appendChild(label);
        row.appendChild(checkButton(done, 'Mark ' + type[0] + ' Act ' + act[0] + ' pack ' + (done ? 'not complete' : 'complete'), function () {
          var at = campaign.side.indexOf(id);
          if (at === -1) campaign.side.push(id); else campaign.side.splice(at, 1);
          save(CAMPAIGN_KEY, campaign);
          renderCampaign();
        }));
        list.appendChild(row);
      });
    });
  }
  var questTabs = document.getElementById('muQuestTabs');
  if (questTabs) {
    questTabs.querySelectorAll('.mu-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        questTabs.querySelectorAll('.mu-tab-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var side = btn.getAttribute('data-quest') === 'side';
        document.getElementById('muCampaignList').hidden = side;
        document.getElementById('muSideQuestList').hidden = !side;
      });
    });
  }

  renderCampaign();


  // ── Character sheet (D4-style, shell profile) ────────────────────────────
  var CHAR_KEY = 'lorencia_character_v1';
  var character = load(CHAR_KEY, { equip: {}, fairy: 1 });
  var RARITY = [
    ['Common', '#9a9a9a'], ['Fine', '#f2f2f2'], ['Rare', '#4f8ff7'], ['Heroic', '#a55eea'],
    ['Epic', '#e84393'], ['Legendary', '#f39c2c'], ['Mythic', '#e74c3c'],
    ['Celestial', '#7fd4c1'], ['Lorencian', '#f3d894']
  ];
  var FAIRIES = ['Pebble Sprite', 'Ember Imp', 'Noria Leaf Fairy', 'Devias Frost Fairy',
    'Atlans Tide Fairy', 'Tarkan Ash Fairy', 'Icarus Sky Fairy', 'Losttower Grave Fairy', 'Golden Tree Fairy'];
  var SLOTS = ['Helm', 'Armor', 'Pants', 'Gloves', 'Boots', 'Weapon', 'Shield', 'Wings', 'Ring', 'Pendant'];

  function renderCharacter() {
    var name = hero.name || 'Unnamed Hero';
    var set = function (id, text) { var el = document.getElementById(id); if (el) el.textContent = text; };
    set('muCharInitial', name.charAt(0).toUpperCase());
    var charArt = document.getElementById('muCharArt');
    if (charArt) charArt.src = classArt(hero.cls);
    var equipArt = document.getElementById('muEquipArt');
    if (equipArt) equipArt.src = classArt(hero.cls);
    set('muEquipName', name + ' · ' + dispClass(hero.cls));
    set('muCharName', name);
    set('muCharSub', dispRace(hero.race) + ' ' + dispClass(hero.cls) + ' · plays as ' + hero.playsAs + ' in-game' +
      (hero.realm ? ' · ' + hero.realm : ''));
    set('muCharRank', 'Level ' + (hero.level || 1) + ' / 720 · Rank ' + rankOf(hero.level || 1));
    var lvl = hero.level || 1;
    var lean = { 'Dark Knight': [4, 2, 3, 1], 'Dark Wizard': [1, 2, 2, 5], 'Fairy Elf': [2, 5, 2, 2], 'Magic Gladiator': [3, 3, 2, 3] }[hero.playsAs] || [3, 3, 3, 3];
    var statsEl = document.getElementById('muCharStats');
    if (statsEl) {
      statsEl.innerHTML = ['Strength', 'Agility', 'Vitality', 'Energy'].map(function (label, i) {
        return '<div class="mu-stat"><b>' + (10 + lean[i] * lvl) + '</b><span>' + label + '</span></div>';
      }).join('') + '<div class="mu-stat"><b>' + (100 + lean[2] * lvl * 4) + '</b><span>Health</span></div>' +
        '<div class="mu-stat"><b>' + (50 + lean[3] * lvl * 3) + '</b><span>Mana</span></div>';
    }
    var equipEl = document.getElementById('muCharEquip');
    if (equipEl) {
      equipEl.innerHTML = '';
      SLOTS.forEach(function (slot) {
        var tier = character.equip[slot] || 1;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mu-equip-slot';
        btn.setAttribute('aria-label', slot + ', rarity ' + RARITY[tier - 1][0] + '. Tap to change rarity tier.');
        btn.innerHTML = '<img class="mu-item-icon mu-equip-icon" src="' +
          itemArt(SLOT_ART[slot] || 'arcane_shard') + '" alt="" loading="lazy">' +
          '<span class="mu-equip-gem" style="background:' + RARITY[tier - 1][1] +
          ';box-shadow:0 0 10px ' + RARITY[tier - 1][1] + '"></span><span class="mu-equip-name">' + slot +
          '</span><span class="mu-equip-rarity">T' + tier + ' ' + RARITY[tier - 1][0] + '</span>';
        btn.addEventListener('click', function () {
          character.equip[slot] = (character.equip[slot] || 1) % 9 + 1;
          save(CHAR_KEY, character);
          renderCharacter();
        });
        equipEl.appendChild(btn);
      });
    }
    var invEl = document.getElementById('muCharInventory');
    if (invEl && !invEl.getAttribute('data-rendered')) {
      // Built once, only when the character sheet first opens; every
      // icon is lazy so opening the sheet does not fetch all 86 at once.
      invEl.setAttribute('data-rendered', '1');
      invEl.innerHTML = ITEM_ART.map(function (name) {
        var label = name.replace(/_/g, ' ').replace(/\b\w/g, function (c) {
          return c.toUpperCase();
        });
        return '<figure class="mu-inv-cell"><img src="' + itemArt(name) +
          '" alt="' + label + '" loading="lazy"><figcaption>' + label +
          '</figcaption></figure>';
      }).join('');
    }
    var fairyEl = document.getElementById('muCharFairy');
    if (fairyEl) {
      fairyEl.innerHTML = '';
      var row = document.createElement('div');
      row.className = 'mu-instance-row';
      var label = document.createElement('span');
      label.className = 'mu-instance-name';
      label.innerHTML = 'T' + character.fairy + ' ' + FAIRIES[character.fairy - 1] +
        ' <span class="mu-instance-meta">tap + to raise fairy tier</span>';
      var up = document.createElement('button');
      up.type = 'button'; up.className = 'mu-check'; up.textContent = '+';
      up.setAttribute('aria-label', 'Raise fairy tier');
      up.addEventListener('click', function () {
        character.fairy = character.fairy % 9 + 1;
        save(CHAR_KEY, character);
        renderCharacter();
      });
      row.appendChild(label); row.appendChild(up);
      fairyEl.appendChild(row);
    }
    var summary = document.getElementById('muCharSummary');
    if (summary) {
      var profs = Object.keys(professions.skill).filter(function (k) { return professions.skill[k] > 0; })
        .sort(function (a, b) { return professions.skill[b] - professions.skill[a]; }).slice(0, 3)
        .map(function (k) { return k + ' ' + professions.skill[k] + '/720'; }).join(' · ') || 'No profession skill yet';
      summary.innerHTML =
        '<div class="mu-instance-row"><span class="mu-instance-name">Professions</span><span class="mu-instance-meta">' + profs + '</span></div>' +
        '<div class="mu-instance-row" style="margin-top:7px"><span class="mu-instance-name">Campaign</span><span class="mu-instance-meta">' +
        campaign.done.length + ' / 50 chapters · ' + campaign.side.length + ' side-quest packs</span></div>';
    }
  }

  window.muRenderCharacter = renderCharacter;
  function showCharTab(tab) {
    document.querySelectorAll('[data-char-panel]').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-char-panel') !== tab;
    });
    document.querySelectorAll('.mu-char-tabs [data-char-tab]').forEach(function (btn) {
      var on = btn.getAttribute('data-char-tab') === tab;
      btn.classList.toggle('active', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var title = document.getElementById('muCharTitle');
    if (title) title.textContent = tab === 'equipment' ? 'Equipment' : tab === 'inventory' ? 'Inventory' : 'Character';
    renderCharacter();
  }
  window.muShowCharTab = showCharTab;
  document.querySelectorAll('[data-char-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showCharTab(btn.getAttribute('data-char-tab'));
      if (!btn.closest('.mu-char-tabs')) openScreen('muCharacterScreen');
    });
  });

  // ── Realms: DI server-select before character creation ───────────────────
  // [name, type, detail]
  var REALMS = [
    ['Lorencia [Story]', 'Solo · Story', '300x EXP · reset Lv 300 · gentle monsters'],
    ['Noria [Classic]', 'Solo · Classic', '100x EXP · reset Lv 400 · authentic rates'],
    ['Devias [Hardcore]', 'Hardcore', '30x EXP · reset Lv 400 · dangerous monsters'],
    ['Golden Tree [FUN]', 'Solo · FUN', '300x EXP · top-gear shops'],
    ['Icarus [FUN]', 'Solo · FUN', '100x EXP · top-gear shops'],
    ['Atlans [FUN Hard]', 'Hardcore · FUN', '30x EXP · top-gear shops']
  ];
  var DESIGN_REALMS = [
    ['Tarkan [Seasonal]', 'Seasonal', 'Season resets · ladder titles'],
    ['Aida [Verdant]', 'Solo · Verdant', 'Old-growth wilds · fairy bonds'],
    ['Kanturu [Craftsman]', 'Craftsman', 'Profession XP x3 · crafted gear only'],
  ];
  var REALM_ART = {
    'Lorencia [Story]': 'assets/aethervale/monsters/treant-elder.webp',
    'Noria [Classic]': 'assets/aethervale/monsters/forest-wolf.webp',
    'Devias [Hardcore]': 'assets/aethervale/bosses/boss-frost-queen.webp',
    'Golden Tree [FUN]': 'assets/aethervale/races/aethborn.webp',
    'Icarus [FUN]': 'assets/aethervale/bosses/boss-storm-lord.webp',
    'Atlans [FUN Hard]': 'assets/aethervale/monsters/tide-thrall.webp',
    'Tarkan [Seasonal]': 'assets/aethervale/monsters/emberkin.webp',
    'Lost Tower [Ironman]': 'assets/aethervale/bosses/boss-gravewyrm.webp',
    'Kanturu [Craftsman]': 'assets/aethervale/races/dvergr.webp',
    'Aida [Verdant]': 'assets/aethervale/monsters/forest-wolf.webp',
    'Dungeon [Depths]': 'assets/aethervale/monsters/abyssal-maw.webp',
    'Chaos [Castle]': 'assets/aethervale/bosses/boss-void-lord.webp'
  };
  function realmHeroCount(name) {
    return hero.saved && (hero.realm || 'Lorencia [Story]') === name ? 1 : 0;
  }
  function renderRealms() {
    var grid = document.getElementById('muRealmGrid');
    if (!grid) return;
    var query = ((document.getElementById('muRealmSearch') || {}).value || '').toLowerCase();
    grid.innerHTML = '';
    REALMS.forEach(function (item) {
      if (query && item[0].toLowerCase().indexOf(query) === -1) return;
      var count = realmHeroCount(item[0]);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mu-realm-row' + (selectedRealm === item[0] ? ' selected' : '');
      btn.setAttribute('aria-pressed', selectedRealm === item[0] ? 'true' : 'false');
      btn.innerHTML = '<img class="mu-realm-art" src="' + REALM_ART[item[0]] + '" alt="" loading="lazy">' +
        '<span class="mu-realm-row-main"><span class="mu-pick-name">' + item[0] +
        (selectedRealm === item[0] ? ' <span class="mu-realm-current">Current</span>' : '') + '</span>' +
        '<span class="mu-pick-sub"><span class="mu-realm-type">' + item[1] + '</span> · ' + item[2] + '</span>' +
        '<span class="mu-realm-slots">' + count + ' / 20 slots · 50 worlds · 100/world · 5,000/realm</span></span>';
      btn.addEventListener('click', function () {
        setRealm(item[0]);
        renderRealms(); renderHeroLine();
      });
      grid.appendChild(btn);
    });
    DESIGN_REALMS.forEach(function (item) {
      if (query && item[0].toLowerCase().indexOf(query) === -1) return;
      var row = document.createElement('button');
      row.type = 'button'; row.disabled = true;
      row.className = 'mu-realm-row mu-realm-design';
      row.setAttribute('aria-label', item[0] + ', locked, coming later');
      row.innerHTML = '<img class="mu-realm-art" src="' + REALM_ART[item[0]] + '" alt="" loading="lazy">' +
        '<span class="mu-realm-row-main"><span class="mu-pick-name">' + item[0] + '</span>' +
        '<span class="mu-pick-sub"><span class="mu-realm-type">' + item[1] + '</span> · ' + item[2] + '</span>' +
        '<span class="mu-realm-slots">&#128274; Locked · coming later</span></span>';
      grid.appendChild(row);
    });
    if (!grid.children.length) {
      grid.innerHTML = '<p class="mu-pick-note">No realms match your search.</p>';
    }
  }
  var WORLD_KEY = 'lorencia_worlds_v1';
  var worldByRealm = load(WORLD_KEY, {});
  function selectedWorld() { return (worldByRealm || {})[selectedRealm] || 1; }
  function renderWorlds() {
    var grid = document.getElementById('muWorldGrid');
    var title = document.getElementById('muWorldTitle');
    if (title) title.textContent = selectedRealm + ' — Select World';
    if (!grid) return;
    var query = ((document.getElementById('muWorldSearch') || {}).value || '').trim();
    grid.innerHTML = '';
    for (var w = 1; w <= 50; w++) {
      if (query && String(w).indexOf(query) === -1) continue;
      (function (n) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mu-world-btn' + (selectedWorld() === n ? ' selected' : '');
        btn.setAttribute('aria-pressed', selectedWorld() === n ? 'true' : 'false');
        btn.innerHTML = '<b>World ' + n + '</b><span>Capacity 100</span>';
        btn.addEventListener('click', function () {
          worldByRealm[selectedRealm] = n;
          save(WORLD_KEY, worldByRealm);
          renderWorlds(); renderHeroLine();
        });
        grid.appendChild(btn);
      })(w);
    }
    if (!grid.children.length) grid.innerHTML = '<p class="mu-pick-note">No worlds match your search.</p>';
  }
  bind('muRealmContinue', function () {
    closeScreen(document.getElementById('muRealmsScreen'));
    renderWorlds(); openScreen('muWorldScreen');
  });
  bind('muWorldBack', function () {
    closeScreen(document.getElementById('muWorldScreen'));
    renderRealms(); openScreen('muRealmsScreen');
  });
  bind('muWorldContinue', function () {
    closeScreen(document.getElementById('muWorldScreen'));
    renderLobby(); openScreen('muLobbyScreen');
  });
  var NPC_HEROES = [
    ['Ser Brannock', 'Dark Knight', 42], ['Elowen', 'Fairy Elf', 37],
    ['Magister Corvin', 'Dark Wizard', 51], ['Sister Ysolde', 'Summoner', 29],
    ['Kael Thorn', 'Blade Master', 64], ['Mother Hilde', 'High Elf', 48]
  ];
  function renderLobby() {
    var title = document.getElementById('muLobbyTitle');
    var sub = document.getElementById('muLobbySub');
    if (title) title.textContent = selectedRealm + ' · World ' + selectedWorld() + ' Lobby';
    if (sub) sub.textContent = 'Capacity 100 players · 20 character slots per account on this realm · shell lobby, engine multiplayer later';
    var list = document.getElementById('muLobbyPlayers');
    if (list) {
      var rows = '';
      if (hero.saved && (hero.realm || 'Lorencia [Story]') === selectedRealm) {
        rows += '<div class="mu-lobby-player you"><img src="' + classArt(hero.cls) + '" alt="" loading="lazy">' +
          '<span><b>' + escHtml(hero.name || 'Unnamed') + ' (you)</b><small>' + hero.race + ' ' + hero.cls +
          ' · Lv ' + (hero.level || 1) + '</small></span></div>';
      }
      rows += NPC_HEROES.map(function (n) {
        return '<div class="mu-lobby-player"><img src="' + classArt(n[1]) + '" alt="" loading="lazy">' +
          '<span><b>' + n[0] + '</b><small>' + n[1] + ' · Lv ' + n[2] + ' · simulated NPC hero</small></span></div>';
      }).join('');
      list.innerHTML = rows;
    }
    var chat = document.getElementById('muLobbyChat');
    if (chat && !chat.children.length) {
      chat.innerHTML = '<p><b>Ser Brannock</b> <span>(simulated)</span> The Golden Tree road is clear tonight.</p>' +
        '<p><b>Elowen</b> <span>(simulated)</span> Fairy tiers rise fast past the Noria gate.</p>' +
        '<p class="mu-lobby-system">Lobby chat is local to this device for now.</p>';
    }
  }
  bind('muLobbyBack', function () {
    closeScreen(document.getElementById('muLobbyScreen'));
    renderWorlds(); openScreen('muWorldScreen');
  });
  bind('muLobbyCharacters', function () {
    closeScreen(document.getElementById('muLobbyScreen'));
    renderSelect(); openScreen('muSelectScreen');
  });
  bind('muLobbyCreate', function () {
    closeScreen(document.getElementById('muLobbyScreen'));
    openCreate();
  });
  bind('muLobbyEnter', function () {
    closeScreen(document.getElementById('muLobbyScreen'));
    var play = document.getElementById('muTitlePlay');
    if (play) play.click();
  });
  var lobbyForm = document.getElementById('muLobbyChatForm');
  if (lobbyForm) lobbyForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = document.getElementById('muLobbyChatInput');
    var chat = document.getElementById('muLobbyChat');
    var text = input ? input.value.trim() : '';
    if (!text || !chat) return;
    var p = document.createElement('p');
    p.innerHTML = '<b>' + escHtml(hero.name || 'You') + '</b> ';
    p.appendChild(document.createTextNode(text));
    chat.appendChild(p);
    chat.scrollTop = chat.scrollHeight;
    input.value = '';
  });
  var worldSearch = document.getElementById('muWorldSearch');
  if (worldSearch) worldSearch.addEventListener('input', renderWorlds);
  var realmSearch = document.getElementById('muRealmSearch');
  if (realmSearch) realmSearch.addEventListener('input', renderRealms);
  renderRealms();

  // ── Professions journal: 9 gathering + 9 crafting, skill 0-100 ──────────
  var PROF_KEY = 'lorencia_professions_v1';
  var professions = load(PROF_KEY, { skill: {} });
  function renderProfessions() {
    [['muGatherList', 'Gathering', ['Mining', 'Herbalism', 'Skinning', 'Fishing', 'Lumberjacking', 'Crystal Harvesting']],
     ['muCraftList', 'Crafting', ['Blacksmithing', 'Weaponsmithing', 'Armorsmithing', 'Jewelcrafting', 'Enchanting', 'Alchemy', 'Leatherworking', 'Tailoring', 'Engineering', 'Inscription', 'Cooking', 'Fairy Taming & Breeding']]].forEach(function (group) {
      var list = document.getElementById(group[0]);
      if (!list) return;
      list.innerHTML = '';
      for (var i = 0; i < group[2].length; i++) {
        (function (num) {
          var id = num;
          var skill = professions.skill[id] || 0;
          var row = document.createElement('div');
          row.className = 'mu-instance-row';
          var label = document.createElement('span');
          label.className = 'mu-instance-name';
          label.innerHTML = num + ' <span class="mu-instance-meta">Skill ' + skill + '/720</span>';
          var controls = document.createElement('span');
          controls.className = 'mu-prof-controls';
          [['−', -10], ['+', 10]].forEach(function (adj) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mu-check';
            btn.textContent = adj[0];
            btn.setAttribute('aria-label', (adj[1] > 0 ? 'Increase' : 'Decrease') + ' ' + num + ' skill');
            btn.addEventListener('click', function () {
              professions.skill[id] = Math.max(0, Math.min(720, (professions.skill[id] || 0) + adj[1]));
              save(PROF_KEY, professions);
              renderProfessions();
            });
            controls.appendChild(btn);
          });
          row.appendChild(label);
          row.appendChild(controls);
          list.appendChild(row);
        })(group[2][i]);
      }
    });
  }
  renderProfessions();


  // ── Character selection ──────────────────────────────────────────────────
  var selectPage = 1;
  var selectedSlot = 1; // character slot shown center-stage (arrows/swipe cycle)
  function cycleCharacter(dir) {
    selectedSlot = ((selectedSlot - 1 + dir) % 5 + 5) % 5 + 1;
    selectPage = Math.ceil(selectedSlot / 10);
    renderSelect();
    var onRealm = hero.saved && (hero.realm || 'Lorencia [Story]') === selectedRealm;
    if (selectedSlot === 1 && onRealm) heroVoice('select');
    else toast('Open Slot ' + selectedSlot + ' — create a new hero');
  }
  window.muCycleCharacter = cycleCharacter;
  function renderSelect() {
    var list = document.getElementById('muSelectList');
    if (!list) return;
    renderHeroLine();
    list.innerHTML = '';
    var query = ((document.getElementById('muSelectSearch') || {}).value || '').toLowerCase();
    var slots = [];
    for (var n0 = 1; n0 <= 20; n0++) {
      var label0 = n0 === 1 && hero.saved ? (hero.name || 'Unnamed') : 'Empty Slot ' + n0;
      if (!query || label0.toLowerCase().indexOf(query) !== -1 || String(n0) === query) slots.push(n0);
    }
    var pages = Math.max(1, Math.ceil(slots.length / 10));
    if (selectPage > pages) selectPage = pages;
    var pageSlots = slots.slice((selectPage - 1) * 10, selectPage * 10);
    var info = document.getElementById('muSelectPageInfo');
    if (info) info.textContent = slots.length
      ? 'Slots ' + pageSlots[0] + '-' + pageSlots[pageSlots.length - 1] + ' of 20 · 5 open, 15 locked · page ' + selectPage + '/' + pages
      : 'No slots match';
    pageSlots.forEach(function (slot) {
      (function (n) {
        var btn = document.createElement('button');
        btn.type = 'button';
        if (n === 1 && hero.saved && (hero.realm || 'Lorencia [Story]') === selectedRealm) {
          btn.className = 'mu-slot-card' + (selectedSlot === n ? ' selected' : '');
          btn.setAttribute('aria-pressed', 'true');
          btn.setAttribute('aria-label', 'Selected hero ' + (hero.name || 'Unnamed') + ', ' +
            hero.race + ' ' + hero.cls + ', level ' + (hero.level || 1));
          btn.innerHTML = '<span class="mu-slot-portrait"><img src="' + classArt(hero.cls) +
            '" alt="" loading="lazy"></span>' +
            '<span class="mu-slot-name">' + escHtml(hero.name || 'Unnamed') + '</span>' +
            '<span class="mu-slot-meta">' + dispRace(hero.race) + '<br>' + dispClass(hero.cls) +
            '<br>Lv ' + (hero.level || 1) + ' · Rank ' + rankOf(hero.level || 1).split(' · ')[0] + '</span>';
          btn.addEventListener('click', function () {
            selectedSlot = n;
            renderSelect();
            toast((hero.name || 'Hero') + ' selected — Enter World when loading completes');
            heroVoice('select');
          });
        } else if (n > 5) {
          btn.className = 'mu-slot-card locked';
          btn.disabled = true;
          btn.setAttribute('aria-label', 'Slot ' + n + ' locked');
          btn.innerHTML = '<span class="mu-slot-portrait">᛭</span>' +
            '<span class="mu-slot-name">Slot ' + n + '</span>' +
            '<span class="mu-slot-meta">Locked<br>5 open of 20</span>';
        } else {
          btn.className = 'mu-slot-card empty' + (selectedSlot === n ? ' selected' : '');
          btn.setAttribute('aria-label', 'Open empty slot ' + n + ', create a new hero');
          btn.innerHTML = '<span class="mu-slot-portrait">+</span>' +
            '<span class="mu-slot-name">Open Slot ' + n + '</span>' +
            '<span class="mu-slot-meta">Create a new hero<br>9 races × 18 classes</span>';
          btn.addEventListener('click', function () {
            if (selectedSlot !== n) { selectedSlot = n; renderSelect(); return; }
            closeScreen(document.getElementById('muSelectScreen'));
            openCreate();
          });
        }
        list.appendChild(btn);
      })(slot);
    });
    // Center stage follows the arrow/swipe-selected slot.
    var stageName = document.getElementById('muSelectHeroName');
    var stageSub = document.getElementById('muSelectHeroSub');
    var stageArt = document.getElementById('muSelectHeroImg');
    var heroHere = selectedSlot === 1 && hero.saved &&
      (hero.realm || 'Lorencia [Story]') === selectedRealm;
    if (!heroHere) {
      if (stageName) stageName.textContent = 'Open Slot ' + selectedSlot;
      if (stageSub) stageSub.textContent = 'Open slot \u00b7 create a new hero \u00b7 slot ' + selectedSlot + ' of 20 (5 open, 15 locked)';
      if (stageArt) stageArt.style.filter = 'grayscale(1) brightness(.45)';
    } else {
      if (stageSub) stageSub.textContent = dispRace(hero.race) + ' ' + dispClass(hero.cls) + ' \u00b7 Lv ' +
        (hero.level || 1) + ' \u00b7 Rank ' + rankOf(hero.level || 1) + ' \u00b7 slot 1 of 20 (5 open)';
      if (stageArt) stageArt.style.filter = '';
    }
    var del = document.getElementById('muSelectDelete');
    var sheet = document.getElementById('muSelectSheet');
    var onRealm = hero.saved && (hero.realm || 'Lorencia [Story]') === selectedRealm;
    if (del) { del.disabled = !onRealm; if (!onRealm) { del.dataset.armed = ''; del.textContent = 'Delete'; } }
    if (sheet) sheet.disabled = !onRealm;
  }
  bind('muSelectPrev', function () { if (selectPage > 1) { selectPage--; renderSelect(); } });
  bind('muSelectNext', function () { selectPage++; renderSelect(); });
  var selectSearch = document.getElementById('muSelectSearch');
  if (selectSearch) selectSearch.addEventListener('input', function () { selectPage = 1; renderSelect(); });
  [['muSelCampaign', 'muCampaignScreen'], ['muSelInstances', 'muInstancesScreen'],
   ['muSelProfessions', 'muProfessionsScreen']].forEach(function (pair) {
    bind(pair[0], function () {
      closeScreen(document.getElementById('muSelectScreen'));
      openScreen(pair[1]);
    });
  });
  bind('muSelSheet2', function () {
    closeScreen(document.getElementById('muSelectScreen'));
    renderCharacter(); openScreen('muCharacterScreen');
  });
  bind('muSelectCreate', function () {
    closeScreen(document.getElementById('muSelectScreen'));
    openCreate();
  });
  bind('muSelectSheet', function () {
    closeScreen(document.getElementById('muSelectScreen'));
    renderCharacter(); openScreen('muCharacterScreen');
  });
  bind('muSelectEnter', function () {
    var heroHere = selectedSlot === 1 && hero.saved &&
      (hero.realm || 'Lorencia [Story]') === selectedRealm;
    if (!heroHere) {
      closeScreen(document.getElementById('muSelectScreen'));
      openCreate();
      return;
    }
    closeScreen(document.getElementById('muSelectScreen'));
    var play = document.getElementById('muTitlePlay');
    if (play) play.click();
  });
  bind('muSelectDelete', function (ev) {
    var btn = ev.currentTarget;
    if (!hero.saved) return;
    if (btn.dataset.armed) {
      hero = { name: '', race: 'Lorencian', cls: 'Dark Knight', playsAs: 'Dark Knight', level: 1, realm: hero.realm };
      save(HERO_KEY, hero);
      btn.dataset.armed = ''; btn.textContent = 'Delete';
      var label = document.getElementById('muPlayLabel');
      if (label) label.textContent = 'Enter World';
      renderCreate(); renderHeroLine(); renderSelect();
      toast('Shell hero deleted (in-game characters untouched)');
    } else {
      btn.dataset.armed = '1'; btn.textContent = 'Confirm?';
      setTimeout(function () { btn.dataset.armed = ''; btn.textContent = 'Delete'; }, 4000);
    }
  });

  // ── HUD overlay wiring ───────────────────────────────────────────────────
  document.querySelectorAll('#muHud [data-hud]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.getAttribute('data-hud') === 'muSelectScreen') renderSelect();
      openScreen(btn.getAttribute('data-hud'));
    });
  });
  bind('muHudProfile', function () { renderCharacter(); openScreen('muCharacterScreen'); });
  document.querySelectorAll('#muHud [data-potion]').forEach(function (btn) {
    var parts = btn.getAttribute('data-potion').split(',');
    var send = function (down) {
      if (typeof Module !== 'undefined' && Module._mu_key) {
        Module._mu_key(down ? 1 : 0, parseInt(parts[0], 10), down ? parseInt(parts[1], 10) : 0);
      }
    };
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); send(true); });
    btn.addEventListener('pointerup', function () { send(false); });
    btn.addEventListener('pointercancel', function () { send(false); });
  });


  // ── Aether sign-in automation + in-game HUD ─────────────────────────────
  // The bundle's internal scenes (server select with the old logo/ships,
  // character select) are never shown: the canvas stays hidden until the
  // client reports flag=5 (in-world), and this state machine drives the
  // classic sign-in underneath the Aether cover using the client's own
  // input exports (_mu_cursor/_mu_lbutton/_mu_key) and scene prints.
  // Solo auto-login ("solo"/"solo") is built into the client, so the only
  // steps are: click realm -> (auto-login) -> pick/create hero -> OK.
  var scene = { flag: 0, sub: 0, y: 0 };
  var auto = { active: false, phase: 'idle', timers: [], tries: 0, pickSlot: -1, createTries: 0, deadline: 0 };
  var inGameChars = null;
  var currentCharName = '';
  var PENDING_KEY = 'lorencia_pending_enter_v1'; // [{slot,name,level}] from F3/00, null = unknown yet
  var vitals = { hp: 0, maxHp: 0, mp: 0, maxMp: 0, bp: 0, maxBp: 0, level: 0,
                 str: 0, agi: 0, vit: 0, ene: 0, exp: 0, nextExp: 0, gold: 0, world: -1 };
  var ZONE_NAMES = ['Lorencia', 'Dungeon', 'Devias', 'Noria', 'Lost Tower', 'Exile',
    'Arena', 'Atlans', 'Tarkan', 'Devil Square', 'Icarus', 'Blood Castle',
    'Blood Castle', 'Blood Castle', 'Blood Castle', 'Blood Castle', 'Blood Castle'];

  function autoLater(ms, fn) { var t = setTimeout(fn, ms); auto.timers.push(t); return t; }
  function autoClear() {
    auto.timers.forEach(clearTimeout); auto.timers = [];
    if (auto.driveTimer) { clearTimeout(auto.driveTimer); auto.driveTimer = null; }
  }
  // driveAuto is re-entered from scene changes, packets and timers.
  // Without dedup, every LOGIN print scheduled another drive timer and
  // the pile-up froze the main thread during sign-in.
  function scheduleDrive(ms) {
    if (auto.driveTimer) return;
    auto.driveTimer = setTimeout(function () {
      auto.driveTimer = null;
      driveAuto();
    }, ms);
  }
  function gameClick(x, y) {
    if (typeof Module === 'undefined' || !Module._mu_cursor || !Module._mu_lbutton) return false;
    Module._mu_cursor(Math.round(x), Math.round(y));
    // Let the client register the cursor position for a frame before
    // the button goes down — same-tick clicks were missed at low FPS.
    autoLater(80, function () {
      if (!Module._mu_lbutton) return;
      Module._mu_lbutton(1);
      autoLater(160, function () { if (Module._mu_lbutton) Module._mu_lbutton(0); });
    });
    return true;
  }
  function gameKey(vk, ch) {
    if (typeof Module === 'undefined' || !Module._mu_key) return;
    Module._mu_key(1, vk, ch || 0);
    Module._mu_key(0, vk, 0);
  }
  function gameType(text, done) {
    // One keystroke per beat: firing every character in the same tick
    // dropped most of the hero name at low FPS, so the in-game name
    // bar stayed empty and Enter did nothing.
    var i = 0;
    (function step() {
      if (i >= text.length) { if (done) done(); return; }
      gameKey(text.charCodeAt(i), text.charCodeAt(i));
      i++;
      autoLater(95, step);
    })();
  }
  function realmIndex() {
    for (var i = 0; i < REALMS.length; i++) if (REALMS[i][0] === selectedRealm) return i;
    return 0;
  }
  function heroGameName() {
    var raw = (hero.inGameName || hero.name || '').replace(/[^A-Za-z0-9]/g, '');
    if (raw.length > 0 && raw.length < 4) raw = (raw + 'Hero').slice(0, 10);
    return raw.slice(0, 10);
  }
  function coverStep(step, text) {
    document.querySelectorAll('#muCoverSteps li').forEach(function (li) {
      var order = ['realm', 'signin', 'hero', 'world'];
      li.classList.toggle('done', order.indexOf(li.dataset.step) < order.indexOf(step));
      li.classList.toggle('active', li.dataset.step === step);
    });
    if (text) {
      var el = document.getElementById('muCoverText');
      if (el) el.textContent = text;
    }
  }
  function coverChars(list, note) {
    var box = document.getElementById('muCoverChars');
    if (!box) return;
    box.innerHTML = '';
    box.hidden = !list;
    if (!list) return;
    if (note) {
      var p = document.createElement('p');
      p.className = 'mu-cover-chars-note'; p.textContent = note;
      box.appendChild(p);
    }
    list.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mu-cover-char';
      btn.innerHTML = '<img src="' + classArt(hero.cls) + '" alt="" loading="lazy">' +
        '<span><b>' + escHtml(c.name) + '</b><small>Level ' + c.level + ' · ' + escHtml(selectedRealm) + '</small></span>';
      btn.addEventListener('click', function () {
        auto.pickSlot = c.slot;
        coverChars(null);
        auto.active = true; auto.phase = 'select'; auto.tries = 0;
        coverStep('hero', 'Entering as ' + c.name + '…');
        driveAuto();
      });
      box.appendChild(btn);
    });
  }
  function coverFail(text) {
    auto.active = false; auto.phase = 'failed'; autoClear();
    coverStep('hero', text);
    var retry = document.getElementById('muCoverRetry');
    if (retry) retry.hidden = false;
  }

  function startEnterWorld() {
    if (!hero.saved) {
      // No hero yet: creation first, right now — not after minutes of
      // loading behind a cover that then says "create your hero".
      // The world keeps streaming in the background meanwhile.
      if (window.muBootEngine) window.muBootEngine('enter-world');
      document.querySelectorAll('.mu-screen.open').forEach(closeScreen);
      openCreate();
      toast('Create your hero first — the world keeps loading in the background');
      return;
    }
    if (window.muEngineFailed && !window.muEngineReady &&
        !(window.muRetryBoot && window.muRetryBoot())) {
      // The engine script itself half-started and cannot be reused:
      // reload and come straight back in. (A merely failed stream is
      // retried in place by muRetryBoot above, resuming at the byte it
      // reached — reloading would restart the bar at 0%.)
      try { localStorage.setItem(PENDING_KEY, selectedRealm); } catch (e) {}
      coverStep('realm', 'Retrying the load — resuming where it left off…');
      setTimeout(function () { location.reload(); }, 350);
      return;
    }
    if (window.muBootEngine) window.muBootEngine('enter-world');
    heroVoice('enter');
    if (window.muTitleMusic) window.muTitleMusic.fadeOut(2.5);
    var home = document.getElementById('muHomeScreen');
    if (home) home.classList.add('hidden');
    document.body.classList.add('mu-entered');
    document.body.classList.remove('mu-cover-off');
    var pre = document.getElementById('muPreloader');
    if (pre && !pre._finished) {
      window.muEnterWorldPending = true;
      var label = document.getElementById('muPlayLabel');
      if (label) label.textContent = 'Entering…';
    } else if (window.muHideTitle) {
      window.muHideTitle();
    }
    if (scene.flag === 5) {
      var connectedRealm = (window.soloBridge && window.soloBridge.getRealm)
        ? window.soloBridge.getRealm() : realmIndex();
      var heroChanged = currentCharName && heroGameName() &&
        currentCharName.toLowerCase() !== heroGameName().toLowerCase();
      if (connectedRealm !== realmIndex() || heroChanged) {
        // Switching hero/realm: save, reload, and sign straight back in
        // under the cover — the old in-game menu is never shown.
        if (window.soloSaveGameNow) window.soloSaveGameNow();
        try { localStorage.setItem(PENDING_KEY, selectedRealm); } catch (e) {}
        coverStep('realm', 'Switching to ' + selectedRealm + '…');
        setTimeout(function () { location.reload(); }, 900);
        return;
      }
      enterWorldDone(); return;
    }
    auto.active = true; auto.phase = 'wait'; auto.tries = 0; auto.createTries = 0;
    auto.pickSlot = -1;
    auto.deadline = Date.now() + 120000;
    var retry = document.getElementById('muCoverRetry');
    if (retry) retry.hidden = true;
    coverChars(null);
    coverStep('realm', 'Signing you in to ' + selectedRealm + ' — no classic sign-in screen, ever.');
    driveAuto();
  }
  window.muStartEnterWorld = startEnterWorld;

  function enterWorldDone() {
    // Keep the cover/HUD up until the engine has actually presented
    // frames in-world; dropping it onto a not-yet-rendering canvas is
    // the black screen. WebGL-lost is handled in app.js.
    if (enterWorldDone._framing) return;
    if (!enterWorldDone._framed) {
      enterWorldDone._framing = true;
      coverStep('world', 'Entering world…');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          enterWorldDone._framing = false;
          if (window.muWebglLost) return;
          enterWorldDone._framed = true;
          enterWorldDone();
        });
      });
      return;
    }
    enterWorldDone._framed = false;
    auto.active = false; auto.phase = 'world'; autoClear();
    try { localStorage.removeItem(PENDING_KEY); } catch (e) {}
    document.body.classList.add('mu-in-world');
    document.body.classList.add('mu-cover-off');
    if (window.muSyncEngineAudio) window.muSyncEngineAudio();
    renderParty(); renderHud();
    toast('Welcome to ' + selectedRealm);
    chatLog('System', 'Entered ' + selectedRealm + ' · World ' + selectedWorld());
  }

  // Slot figure positions in the 640x480 layout. Spacing widens as the
  // canvas aspect narrows (measured desktop 1280x760 and phone 412x892).
  function slotXY(slot) {
    var c = document.getElementById('canvas');
    var aspect = c && c.clientHeight ? c.clientWidth / c.clientHeight : 1.68;
    var spacing = 31 + 44 / Math.max(0.4, aspect);
    return { x: 320 + (slot - 2) * spacing, y: 298 };
  }

  function driveAuto() {
    if (!auto.active) return;
    if (window.muPatch && window.muPatch.isLoading()) {
      auto.deadline = Date.now() + 180000;
      var ps = window.muPatch.state;
      var pp = ps.total ? Math.round(ps.loaded / ps.total * 100) : 0;
      coverStep('realm', (ps.status === 'patching'
        ? 'Downloading update/patch… ' : 'Streaming world files… ') + pp +
        '% — the engine needs its full data package before the world opens.');
      scheduleDrive(800);
      return;
    }
    if (window.muEngineFailed && !window.muEngineReady) {
      coverFail('Loading was interrupted. Tap Refresh below to resume where it left off — your hero and saves are safe.');
      return;
    }
    if (Date.now() > auto.deadline) {
      coverFail('Entering the world is taking too long — the load may have stalled after 100%. Tap Refresh below to resume from cache with no re-download; your hero and saves are safe.');
      return;
    }
    var flag = scene.flag, sub = scene.sub;
    if (flag === 5) { enterWorldDone(); return; }
    if (flag === 3) {
      coverStep('world', 'Entering world — loading beneath the Great Aethertree…');
      auto.deadline = Math.max(auto.deadline, Date.now() + 90000);
      scheduleDrive(2500); return;
    }
    if (flag === 2 && sub === 0) {
      // Server select: click the realm entry (x 150-220, rows from y=220).
      auto.phase = 'realm';
      coverStep('realm', 'Choosing ' + selectedRealm + '…');
      autoLater(350, function () {
        if (!auto.active || scene.flag !== 2 || scene.sub !== 0) return;
        gameClick(185, 228 + realmIndex() * 16);
        scheduleDrive(4000); // retry if still on server select
      });
      return;
    }
    if (flag === 2) { coverStep('signin', 'Signing in…'); scheduleDrive(3000); return; }
    if (flag === 4) {
      if (sub === 27) { scheduleDrive(2500); return; } // create-name panel; keep deadline checks alive
      if (sub === 22 || sub === 28) { scheduleDrive(900); return; } // sliding
      if (sub === 23 || sub === 24) {
        // Hero selected, camera sliding: click OK until loading starts.
        auto.phase = 'ok';
        coverStep('world', 'Entering the world…');
        autoLater(700, function () {
          if (!auto.active || scene.flag !== 4) return;
          gameClick(475, 158);
          scheduleDrive(2600);
        });
        return;
      }
      if (sub === 20 || sub === 21) { decideHero(); return; }
      scheduleDrive(1200);
      return;
    }
    // flag 0/1: still loading/intro under the cover.
    coverStep('realm', 'Loading Aetherfall…');
    scheduleDrive(2500);
  }

  function decideHero() {
    if (!auto.active) return;
    if (auto.pickSlot >= 0) { selectSlot(auto.pickSlot); return; }
    var want = heroGameName().toLowerCase();
    if (inGameChars && want) {
      for (var i = 0; i < inGameChars.length; i++) {
        if (inGameChars[i].name.toLowerCase() === want) {
          coverStep('hero', 'Found ' + inGameChars[i].name + ' — entering…');
          selectSlot(inGameChars[i].slot);
          return;
        }
      }
    }
    if (scene.sub !== 20 && hero.saved && heroGameName().length >= 4 && (!inGameChars || inGameChars.length < 5)) {
      createHero();
      return;
    }
    if (inGameChars && inGameChars.length) {
      auto.active = false; auto.phase = 'pick';
      coverStep('hero', 'Choose your hero on ' + selectedRealm + ':');
      coverChars(inGameChars, hero.saved
        ? 'Your shell hero is not on this realm yet — pick an existing hero, or create a new one.'
        : 'Pick a hero, or create your own below.');
      return;
    }
    if (!hero.saved || heroGameName().length < 4) {
      auto.active = false; auto.phase = 'need-hero';
      coverStep('hero', 'Create your hero first — nine peoples, eighteen classes — then Enter World signs you in automatically.');
      return;
    }
    // Char list packet not seen yet (e.g. resumed session): wait, then
    // fall back to creating/selecting slot 0 by name match attempt.
    auto.tries++;
    if (auto.tries < 6) { scheduleDrive(1500); return; }
    createHero();
  }

  function selectSlot(slot) {
    auto.phase = 'select';
    if (inGameChars) inGameChars.forEach(function (c) {
      if (c.slot === slot) currentCharName = c.name; if (c.level) vitals.level = c.level;
    });
    var pos = slotXY(slot);
    if (typeof Module !== 'undefined' && Module._mu_cursor) Module._mu_cursor(Math.round(pos.x), pos.y);
    autoLater(650, function () {
      if (!auto.active || scene.flag !== 4) return;
      gameClick(pos.x, pos.y);
      autoLater(2800, function () {
        if (!auto.active) return;
        if (scene.flag === 4 && (scene.sub === 20 || scene.sub === 21)) {
          auto.tries++;
          if (auto.tries > 8) {
            coverFail('Could not select your hero. Try again, or pick a character below.');
            if (inGameChars) coverChars(inGameChars);
            return;
          }
          selectSlot(slot);
        } else driveAuto();
      });
    });
  }

  var CLASS_PAGE = { 'Dark Wizard': 0, 'Dark Knight': 1, 'Fairy Elf': 2, 'Magic Gladiator': 3 };
  function createHero() {
    if (auto.phase === 'create') return;
    auto.phase = 'create';
    var name = heroGameName();
    if (auto.createTries > 0) {
      name = (name.slice(0, 9) + auto.createTries).slice(0, 10);
    }
    coverStep('hero', 'Creating ' + name + ' the ' + hero.cls + ' on ' + selectedRealm + '…');
    gameClick(320, 93); // NEW CHARACTER
    autoLater(1800, function () {
      if (!auto.active) return;
      if (scene.flag !== 4 || scene.sub !== 27) {
        auto.phase = 'wait';
        auto.tries++;
        if (auto.tries > 8) { coverFail('Character creation did not open. Try again.'); return; }
        scheduleDrive(1200);
        return;
      }
      // Rotate class from default Dark Knight (page 1) to the shell class.
      var target = CLASS_PAGE[hero.playsAs];
      if (target === undefined) target = 1;
      var steps = target - 1;
      var arrowX = steps > 0 ? 394 : 373;
      for (var i = 0; i < Math.abs(steps); i++) {
        (function (n) { autoLater(n * 450, function () { gameClick(arrowX, 218); }); })(i);
      }
      autoLater(Math.abs(steps) * 450 + 500, function () {
        if (!auto.active) return;
        auto.typeTries = 0;
        (function typeAndConfirm() {
          gameType(name, function () {
            autoLater(500, function () {
              if (!auto.active) return;
              gameKey(13, 13); // confirm creation
              auto.pendingName = name;
              autoLater(4000, function () {
                if (!auto.active) return;
                if (scene.flag === 4 && scene.sub === 27 && auto.typeTries < 2) {
                  // Name panel still open: keystrokes were dropped or
                  // the name was rejected. Clear the bar and retype.
                  auto.typeTries++;
                  coverStep('hero', 'Retyping your hero name…');
                  var clears = '';
                  for (var ci = 0; ci < 12; ci++) clears += '\b';
                  gameType(clears, function () { typeAndConfirm(); });
                  return;
                }
                auto.phase = 'wait';
                driveAuto();
              });
            });
          });
        })();
      });
    });
  }

  window.muOnScene = function (s) {
    var wasWorld = scene.flag === 5;
    scene = s;
    if (auto.active) {
      auto.deadline = Math.max(auto.deadline, Date.now() + 90000);
    }
    if (s.flag === 5) {
      if (!wasWorld) enterWorldDone();
      return;
    }
    if (wasWorld && (s.flag === 4 || s.flag === 2)) {
      // Left the world via in-game menu (switch character / realm):
      // cover comes back instantly, canvas hides, no old screens shown.
      document.body.classList.remove('mu-in-world');
      document.body.classList.add('mu-entered');
      auto.active = false; auto.phase = 'pick'; auto.pickSlot = -1;
      if (s.flag === 4 && inGameChars && inGameChars.length) {
        coverStep('hero', 'Choose your hero on ' + selectedRealm + ':');
        coverChars(inGameChars);
      } else {
        coverStep('realm', 'Choose a realm, then Enter World signs you in automatically.');
        var retry = document.getElementById('muCoverRetry');
        if (retry) { retry.hidden = false; retry.textContent = 'Enter World'; }
      }
      return;
    }
    if (auto.active) driveAuto();
  };

  function packetName(b, off, len) {
    var out = '';
    for (var i = 0; i < len && off + i < b.length; i++) {
      if (!b[off + i]) break;
      out += String.fromCharCode(b[off + i]);
    }
    return out;
  }
  function wordLE(b, off) { return (b[off] || 0) | ((b[off + 1] || 0) << 8); }
  function wordBE(b, off) { return ((b[off] || 0) << 8) | (b[off + 1] || 0); }
  function dwordLE(b, off) {
    return ((b[off] || 0) | ((b[off + 1] || 0) << 8) | ((b[off + 2] || 0) << 16) |
      ((b[off + 3] || 0) << 24)) >>> 0;
  }

  // SimpleModulus decrypt (Dec2.dat keys), port of client Crypto.cpp
  var SM_MOD=[0x11bab,0x11bf3,0x11db0,0x132f0],SM_DEC=[0x584e,0x9e0f,0x81b9,0x8191],SM_XOR=[0x230,0x207b,0x52cc,0x6d2a];
  function smShift(a,n,s){if(!s)return;var i;if(s>0){for(i=n-1;i>0;i--)a[i]=((a[i]>>s)|(a[i-1]<<(8-s)))&255;a[0]>>=s;}else{var v=-s;for(i=0;i<n-1;i++)a[i]=((a[i]<<v)|(a[i+1]>>(8-v)))&255;a[n-1]=(a[n-1]<<v)&255;}}
  function smAddBits(dst,dstOff,src,srcOff,n){
    var last=(srcOff+n-1)>>3,first=srcOff>>3,v6=1+last-first,mem=new Uint8Array(v6+1),i;
    for(i=0;i<v6;i++)mem[i]=src[first+i];
    var tail=(srcOff+n)%8; if(tail)mem[v6-1]&=(0xff<<(8-tail))&255;
    smShift(mem,v6,-(srcOff%8)); smShift(mem,v6+1,dstOff%8);
    var nBytes=v6+((dstOff%8)>(srcOff%8)?1:0),base=dstOff>>3;
    for(i=0;i<nBytes;i++)dst[base+i]|=mem[i];
  }
  function smDecryptBlock(src){
    var packed=[],i,bitOff=0;
    for(i=0;i<4;i++){var buf=new Uint8Array(4);smAddBits(buf,0,src,bitOff,16);bitOff+=16;smAddBits(buf,22,src,bitOff,2);bitOff+=2;
      packed[i]=(buf[0]|(buf[1]<<8)|(buf[2]<<16)|(buf[3]<<24))>>>0;}
    var prevLo=packed[3]&0xffff;
    packed[2]=(prevLo^SM_XOR[2]^packed[2])>>>0;prevLo=packed[2]&0xffff;
    packed[1]=(prevLo^SM_XOR[1]^packed[1])>>>0;prevLo=packed[1]&0xffff;
    packed[0]=(prevLo^SM_XOR[0]^packed[0])>>>0;
    var dst=new Uint8Array(8);prevLo=0;
    for(i=0;i<4;i++){var m=(packed[i]*SM_DEC[i])%SM_MOD[i];var w=(SM_XOR[i]^m)&0xffff;var out=(prevLo^w)&0xffff;
      dst[i*2]=out&255;dst[i*2+1]=(out>>8)&255;prevLo=packed[i]&0xffff;}
    var tailBuf=new Uint8Array(4);smAddBits(tailBuf,0,src,72,16);
    var tail=tailBuf[0]|(tailBuf[1]<<8),byteSeed=tail&255,byteChk=(tail>>8)&255;
    var xorSeed=(byteSeed^byteChk^0x3d)&255,chk=0xf8;
    for(i=0;i<8;i++)chk^=dst[i];
    if(chk!==byteChk)return null;
    return {bytes:dst,valid:xorSeed};
  }
  function smDecryptPacket(b){
    var hdrSz=b[0]===0xc3?2:3,enc=b.subarray?b.subarray(hdrSz):b.slice(hdrSz),out=[];
    for(var off=0;off+11<=enc.length;off+=11){
      var blk=smDecryptBlock(enc.subarray?enc.subarray(off,off+11):enc.slice(off,off+11));
      if(!blk)return null;
      var n=Math.min(blk.valid,8);
      for(var i=0;i<n;i++)out.push(blk.bytes[i]);
      if(blk.valid<8)break;
    }
    return out; // [serial, opcode, sub, payload...]
  }

  window.muOnPacket = function (b) {
    if (!b || b.length < 3) return;
    if (b[0] === 0xC3 || b[0] === 0xC4) { // encrypted: decrypt to plain C1 layout
      var plain = smDecryptPacket(b);
      if (!plain || plain.length < 3) return;
      b = new Uint8Array(plain.length + 1);
      b[0] = 0xC1; b[1] = plain.length + 1;
      b.set(plain.slice(1), 2);
    } else if (b[0] === 0xC2) b = b.subarray(1); // C2 header is one byte longer; offsets below are C1-based
    else if (b[0] !== 0xC1) return;
    var op = b[2];
    if (op === 0xF3 && b.length >= 5) {
      var sub = b[3];
      if (sub === 0x00) {
        var count = Math.min(b[4], 5), list = [];
        for (var i = 0; i < count; i++) {
          var rec = 5 + i * 26;
          if (rec + 14 > b.length) break;
          list.push({ slot: b[rec], name: packetName(b, rec + 1, 10), level: wordLE(b, rec + 12) });
        }
        inGameChars = list;
        if (auto.active && scene.flag === 4) scheduleDrive(60);
      } else if (sub === 0x01) {
        if (b[4] === 1) {
          var created = { slot: b[15], name: packetName(b, 5, 10), level: 1 };
          if (!inGameChars) inGameChars = [];
          inGameChars = inGameChars.filter(function (c) { return c.slot !== created.slot; });
          inGameChars.push(created);
          if (hero.inGameName !== created.name) {
            hero.inGameName = created.name;
            save(HERO_KEY, hero);
          }
          auto.pickSlot = created.slot;
          currentCharName = created.name;
          toast(created.name + ' created on ' + selectedRealm);
        } else if (auto.phase === 'create' || auto.pendingName) {
          auto.createTries++;
          auto.pendingName = null;
          if (auto.createTries <= 3 && auto.active) {
            auto.phase = 'wait';
            coverStep('hero', 'That name is taken on ' + selectedRealm + ' — trying another…');
            autoLater(1500, function () { if (auto.active) createHero(); });
          }
        }
      } else if (sub === 0x03 && b.length >= 44) {
        vitals.world = b[6];
        vitals.exp = dwordLE(b, 8); vitals.nextExp = dwordLE(b, 12);
        vitals.level = wordLE(b, 16);
        vitals.str = wordLE(b, 18); vitals.agi = wordLE(b, 20);
        vitals.vit = wordLE(b, 22); vitals.ene = wordLE(b, 24);
        vitals.hp = wordLE(b, 26); vitals.maxHp = wordLE(b, 28);
        vitals.mp = wordLE(b, 30); vitals.maxMp = wordLE(b, 32);
        vitals.bp = wordLE(b, 34); vitals.maxBp = wordLE(b, 36);
        vitals.gold = dwordLE(b, 40);
        if (vitals.level > 0 && hero.level !== vitals.level) {
          hero.level = vitals.level; save(HERO_KEY, hero); renderHeroLine();
        }
        renderHud();
      } else if (sub === 0x05 && b.length >= 18) {
        vitals.level = wordLE(b, 4);
        vitals.maxHp = wordLE(b, 8); vitals.hp = vitals.maxHp;
        vitals.maxMp = wordLE(b, 10); vitals.mp = vitals.maxMp;
        vitals.maxBp = wordLE(b, 12);
        if (b.length >= 48) { vitals.exp = dwordLE(b, 40); vitals.nextExp = dwordLE(b, 44); }
        hero.level = vitals.level; save(HERO_KEY, hero); renderHeroLine();
        chatLog('System', 'Level up! You are now level ' + vitals.level + '.');
        renderHud();
      }
    } else if (op === 0x26 && b.length >= 6) {
      if (b[3] === 0xFE) vitals.maxHp = wordBE(b, 4);
      else if (b[3] === 0xFF) vitals.hp = wordBE(b, 4);
      renderHud();
    } else if (op === 0x27 && b.length >= 8) {
      if (b[3] === 0xFE) { vitals.maxMp = wordBE(b, 4); vitals.maxBp = wordBE(b, 6); }
      else if (b[3] === 0xFF) { vitals.mp = wordBE(b, 4); vitals.bp = wordBE(b, 6); }
      renderHud();
    } else if ((op === 0x00 || op === 0x02) && b.length >= 14) {
      var who = packetName(b, 3, 10);
      var msg = packetName(b, 13, Math.min(60, b.length - 13));
      if (msg) chatLog(who || 'World', msg);
    } else if (op === 0x01 && b.length >= 6) {
      var npcMsg = packetName(b, 5, Math.min(60, b.length - 5));
      if (npcMsg) chatLog('NPC', npcMsg);
    }
  };

  // ── HUD rendering ────────────────────────────────────────────────────────
  function battlePower() {
    var lvl = vitals.level || hero.level || 1;
    if (!vitals.maxHp && !vitals.str) return 0;
    return Math.round(lvl * 100 +
      (vitals.str + vitals.agi + vitals.vit + vitals.ene) * 10 +
      vitals.maxHp + vitals.maxMp + vitals.maxBp * 2);
  }
  function setBar(fillId, textId, cur, max, label) {
    var fill = document.getElementById(fillId);
    var text = document.getElementById(textId);
    var pct = max > 0 ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
    if (fill) fill.style.width = pct + '%';
    if (text) text.textContent = label + ' ' + cur + ' / ' + max;
  }
  function renderHud() {
    setBar('muUnitHpFill', 'muUnitHpText', vitals.hp, vitals.maxHp, 'HP');
    setBar('muUnitMpFill', 'muUnitMpText', vitals.mp, vitals.maxMp, 'MP');
    var orbHp = document.getElementById('muOrbHpFill');
    var orbMp = document.getElementById('muOrbMpFill');
    if (orbHp) orbHp.style.height = (vitals.maxHp ? vitals.hp / vitals.maxHp * 100 : 0) + '%';
    if (orbMp) orbMp.style.height = (vitals.maxMp ? vitals.mp / vitals.maxMp * 100 : 0) + '%';
    var t;
    t = document.getElementById('muOrbHpText'); if (t) t.textContent = vitals.maxHp ? vitals.hp : '—';
    t = document.getElementById('muOrbMpText'); if (t) t.textContent = vitals.maxMp ? vitals.mp : '—';
    t = document.getElementById('muBattlePower');
    if (t) t.textContent = battlePower() ? battlePower().toLocaleString() : '—';
    t = document.getElementById('muHudLevel');
    if (t) t.textContent = vitals.level || hero.level || 1;
    t = document.getElementById('muHudGold');
    if (t) t.textContent = vitals.gold ? '· ' + vitals.gold.toLocaleString() + ' Zen' : '';
    t = document.getElementById('muMinimapZone');
    if (t) t.textContent = vitals.world >= 0 && ZONE_NAMES[vitals.world]
      ? ZONE_NAMES[vitals.world] : selectedRealm.split(' [')[0];
    t = document.getElementById('muMinimapSub');
    if (t) t.textContent = selectedRealm + ' · World ' + selectedWorld();
    var expFill = document.getElementById('muExpFill');
    var expText = document.getElementById('muExpText');
    if (expFill) expFill.style.width =
      (vitals.nextExp > 0 ? Math.min(100, vitals.exp / vitals.nextExp * 100) : 0) + '%';
    if (expText) expText.textContent = vitals.nextExp > 0
      ? 'EXP ' + vitals.exp.toLocaleString() + ' / ' + vitals.nextExp.toLocaleString() : '';
  }
  function renderParty() {
    var box = document.getElementById('muPartyFrames');
    if (!box) return;
    box.innerHTML = NPC_HEROES.slice(0, 3).map(function (n) {
      return '<div class="mu-party-frame"><img src="' + classArt(n[1]) + '" alt="" loading="lazy">' +
        '<span><b>' + n[0] + '</b><small>' + n[1] + ' · Lv ' + n[2] + ' · simulated</small>' +
        '<span class="mu-party-bar"><i></i></span></span></div>';
    }).join('');
  }
  function chatLog(who, msg) {
    var log = document.getElementById('muChatLog');
    if (!log) return;
    var p = document.createElement('p');
    var b = document.createElement('b'); b.textContent = who;
    p.appendChild(b);
    p.appendChild(document.createTextNode(' ' + msg));
    log.appendChild(p);
    while (log.children.length > 30) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }
  var chatForm = document.getElementById('muChatForm');
  if (chatForm) chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = document.getElementById('muChatInput');
    var text = input ? input.value.trim().slice(0, 60) : '';
    if (!text) return;
    input.value = '';
    if (scene.flag === 5) {
      gameKey(13, 13); // open in-game chat
      autoLater(250, function () {
        gameType(text, function () { autoLater(150, function () { gameKey(13, 13); }); });
      });
    } else {
      chatLog(hero.name || 'You', text);
    }
    input.blur();
  });
  document.querySelectorAll('#muHud [data-hotkey]').forEach(function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var parts = btn.getAttribute('data-hotkey').split(',');
      gameKey(parseInt(parts[0], 10), parseInt(parts[1], 10));
    });
  });
  bind('muHotPickup', function () { gameKey(32, 32); });
  bind('muMinimap', function () { gameKey(9, 9); toast('Minimap toggled'); });
  bind('muHotAuto', function () {
    var b = document.getElementById('muBtnAutoAttack');
    if (b) b.click();
  });
  var castBtn = document.getElementById('muHotCast');
  if (castBtn) {
    castBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (typeof Module !== 'undefined' && Module._mu_rbutton) Module._mu_rbutton(1);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      castBtn.addEventListener(ev, function () {
        if (typeof Module !== 'undefined' && Module._mu_rbutton) Module._mu_rbutton(0);
      });
    });
  }
  document.querySelectorAll('.mu-menu-icons [data-drawer]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-drawer');
      if (kind === 'character') { renderCharacter(); openScreen('muCharacterScreen'); }
      else if (kind === 'bestiary') {
        if (window.muOpenInfoModal) window.muOpenInfoModal();
        var tab = document.querySelector('.mu-tab-btn[data-tab="tabBestiary"]');
        if (tab) tab.click();
      }
    });
  });

  bind('muCoverRetry', function () {
    var retry = document.getElementById('muCoverRetry');
    if (retry) { retry.hidden = true; retry.textContent = 'Try Again'; }
    startEnterWorld();
  });

  // Refresh (right of the loading bar, and on the entering cover): the
  // load-interrupt recovery. Finished files resume from the on-device
  // cache — only a file that never finished streams again.
  var REFRESH_TITLE_KEY = 'lorencia_refresh_title_v1';
  function refreshLoad(auto) {
    // Refresh is silent: no voice line, no engine sound effects. (The
    // title theme keeps playing; engine audio is gated to in-world.)
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
    if (window.muEngineReady && !window.muEngineFailed) {
      toast('World already loaded — press Enter World');
      return;
    }
    if (window.muPatch && window.muPatch.isLoading()) {
      // Already streaming/retrying in place — a reload would throw away
      // the part-downloaded world file and restart the bar at 0%.
      var ps = window.muPatch.state;
      var pp = ps.total ? Math.round(ps.loaded / ps.total * 100) : 0;
      toast('Still loading — ' + pp + '% streamed. It resumes by itself if the connection drops.');
      return;
    }
    if (window.muRetryBoot && window.muRetryBoot()) {
      // Resume in place at the byte reached; finished files come from
      // the on-device cache, the part-finished file continues mid-way.
      var label = document.getElementById('muLoadRefreshLabel');
      if (label) {
        label.textContent = 'Refreshing…';
        setTimeout(function () { label.textContent = 'Refresh'; }, 3000);
      }
      if (window.setPreloaderProgress) {
        window.setPreloaderProgress(3, 'Refreshing load — resuming where it left off…', '');
      }
      document.body.classList.remove('mu-load-interrupted');
      var retry = document.getElementById('muCoverRetry');
      if (retry) retry.hidden = true;
      return;
    }
    // Engine script half-started: only a reload clears that. Preserve
    // intent — entering players re-enter, title players return to the
    // title with the stream resuming from cache.
    try {
      if (window.muEnterWorldPending ||
          document.body.classList.contains('mu-entered')) {
        localStorage.setItem(PENDING_KEY, selectedRealm);
      } else {
        localStorage.setItem(REFRESH_TITLE_KEY, '1');
      }
    } catch (e) {}
    ['muLoadRefresh', 'muCoverRefresh'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.disabled = true;
    });
    var refreshLabel = document.getElementById('muLoadRefreshLabel');
    if (refreshLabel) refreshLabel.textContent = 'Refreshing…';
    if (window.setPreloaderProgress) {
      window.setPreloaderProgress(3, 'Refreshing — resuming from cache, finished files will not re-download…', '');
    }
    setTimeout(function () { location.reload(); }, 250);
  }
  window.muRefreshLoad = refreshLoad;
  bind('muLoadRefresh', refreshLoad);
  bind('muCoverRefresh', refreshLoad);
  bind('muCoverCharacters', function () { renderSelect(); openScreen('muSelectScreen'); });
  bind('muCoverCreate', function () { openCreate(); });
  bind('muCoverBack', function () {
    auto.active = false; auto.phase = 'idle'; autoClear();
    document.body.classList.remove('mu-entered');
    var pre = document.getElementById('muPreloader');
    if (pre) { pre.style.display = ''; pre.classList.remove('fade-out'); }
    var label = document.getElementById('muPlayLabel');
    if (label) label.textContent = 'Enter World';
    window.muEnterWorldPending = false;
    if (window.muTitleMusic) window.muTitleMusic.backToTitle();
  });

  // Reload-and-re-enter (hero/realm switch, Refresh while entering):
  // skip homepage/title. Refresh from the title returns to the title,
  // where enterTitle restarts the stream from cache.
  try {
    if (localStorage.getItem(PENDING_KEY)) {
      localStorage.removeItem(REFRESH_TITLE_KEY);
      setTimeout(function () { startEnterWorld(); }, 60);
    } else {
      // Bypass the homepage gate for now: straight to title/Play.
      // Homepage stays reachable via Back on the title screen.
      localStorage.removeItem(REFRESH_TITLE_KEY);
      setTimeout(function () { enterTitle(); }, 60);
    }
  } catch (e) {
    setTimeout(function () { enterTitle(); }, 60);
  }

  // ── In-game HUD menu drawer (D4/WoW/FFXIV blend) ─────────────────────────
  function closeDrawer() {
    var drawer = document.getElementById('muHudDrawer');
    var btn = document.getElementById('muHudMenuBtn');
    if (drawer) { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  window.muCloseDrawer = closeDrawer;
  bind('muHudMenuBtn', function () {
    var drawer = document.getElementById('muHudDrawer');
    var btn = document.getElementById('muHudMenuBtn');
    if (!drawer) return;
    var open = drawer.classList.toggle('open');
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var first = drawer.querySelector('.mu-drawer-grid button');
      if (first) first.focus({ preventScroll: true });
    }
  });
  bind('muDrawerClose', closeDrawer);
  document.querySelectorAll('#muHudDrawer [data-drawer]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      closeDrawer();
      var kind = btn.getAttribute('data-drawer');
      if (kind === 'character') { renderCharacter(); openScreen('muCharacterScreen'); }
      else if (kind === 'bestiary') {
        if (window.muOpenInfoModal) window.muOpenInfoModal();
        var tab = document.querySelector('.mu-tab-btn[data-tab="tabBestiary"]');
        if (tab) tab.click();
      } else if (kind === 'credits') {
        openScreen('muCreditsScreen');
      } else if (kind === 'fullscreen') {
        if (window.muToggleFullscreen) window.muToggleFullscreen();
      } else if (kind === 'save') {
        var saveBtn = document.getElementById('muBtnSave');
        if (saveBtn) saveBtn.click();
      } else if (kind === 'auto') {
        var autoBtn = document.getElementById('muBtnAutoAttack');
        if (autoBtn) autoBtn.click();
      } else if (kind === 'switch') {
        // Ask the client to return to character select (Esc menu path is
        // covered); the cover + hero picker take over when flag=4 lands.
        renderSelect(); openScreen('muSelectScreen');
        toast('Pick a hero, then Enter World — sign-in is automatic');
      } else if (kind === 'realm') {
        renderRealms(); openScreen('muRealmsScreen');
        toast('Pick a realm and world, then Enter World');
      }
    });
  });
  // Drawer screen buttons share the HUD wiring below; close drawer on open.
  document.querySelectorAll('#muHudDrawer [data-hud]').forEach(function (btn) {
    btn.addEventListener('click', closeDrawer);
  });

  // ── Bestiary: locked -> discovered (seen) -> unlocked (seen + slain) ──
  // Shell save persists state. The shell has no in-world kill-event feed
  // from the classic bundle yet, so encounters/kills are recorded through
  // window.muBestiaryRecord(slug, 'seen'|'killed') — the hook the bundle
  // phase will call — plus the detail panel buttons for playtest marking.
  var BESTIARY_KEY = 'lorencia_bestiary_v1';
  var bestiaryState = load(BESTIARY_KEY, { seen: {}, killed: {} });
  if (!bestiaryState.seen) bestiaryState.seen = {};
  if (!bestiaryState.killed) bestiaryState.killed = {};
  var bestiaryShown = 48;
  function bestiaryEntries() {
    var entries = MONSTER_ART.map(function (n) {
      return { name: n, kind: 'Creature', src: 'assets/aethervale/monsters/' + n + '.webp' };
    });
    BOSS_ART.forEach(function (n) {
      entries.push({ name: n, kind: 'Boss', src: 'assets/aethervale/bosses/' + n + '.webp' });
    });
    return entries;
  }
  function prettyName(slug) {
    return slug.replace(/^boss-/, '').split('-').map(function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }
  function bestiaryStatus(e) {
    if (bestiaryState.killed[e.name]) return 'unlocked';
    if (bestiaryState.seen[e.name]) return 'discovered';
    return 'locked';
  }
  window.muBestiaryRecord = function (slug, what) {
    if (!slug) return;
    if (what === 'killed') { bestiaryState.seen[slug] = 1; bestiaryState.killed[slug] = 1; }
    else bestiaryState.seen[slug] = 1;
    save(BESTIARY_KEY, bestiaryState);
    renderBestiary();
  };
  function bestiaryLore(e) {
    var seed = 0; for (var i = 0; i < e.name.length; i++) seed = (seed * 31 + e.name.charCodeAt(i)) >>> 0;
    var zones = ['the roots of the Great Aethertree', 'the drowned halls of the Fallen God',
      'the ash roads of the old crowns', 'the frost marches beyond the tree-light',
      'the grave-fields where the gods left their names'];
    var attacks = ['Sweeping claw arc', 'Rune-charged lunge', 'Ashen breath', 'Root-snare slam', 'Frost shriek'];
    var loot = ['Rarity tier materials', 'Fairy offerings', 'Tempering shards', 'Crown-ash relics'];
    return { zone: zones[seed % zones.length], attack: attacks[seed % attacks.length],
      loot: loot[seed % loot.length], power: 20 + (seed % 480) };
  }
  function showBestiaryDetail(e) {
    var box = document.getElementById('muBestiaryDetail'); if (!box) return;
    var st = bestiaryStatus(e), lore = bestiaryLore(e);
    box.hidden = false;
    if (st === 'locked') {
      box.innerHTML = '<div class="mu-bestiary-detail-main"><img class="mu-bestiary-silhouette" src="' + e.src +
        '" alt=""><div><h4>??? &mdash; Locked</h4><p>Not yet seen. Encounter this ' + e.kind.toLowerCase() +
        ' in the world to discover it; slay it to unlock its full entry.</p></div></div>';
    } else {
      box.innerHTML = '<div class="mu-bestiary-detail-main"><img src="' + e.src + '" alt="' + prettyName(e.name) +
        '"><div><h4>' + prettyName(e.name) + ' <span>' + e.kind + ' \u00b7 ' + st + '</span></h4>' +
        (st === 'unlocked'
          ? '<p>Haunts ' + lore.zone + '. Power ' + lore.power + '.</p><p><b>Attack:</b> ' + lore.attack +
            ' \u00b7 <b>Loot:</b> ' + lore.loot + '</p><p><i>When the Fallen God left his crown in the roots, this one stayed to guard the silence.</i></p>'
          : '<p>Discovered. Slay it to unlock stats, attacks, loot and lore.</p>') +
        '</div></div>';
    }
    var actions = document.createElement('div'); actions.className = 'mu-bestiary-actions';
    if (st === 'locked') {
      var seenBtn = document.createElement('button');
      seenBtn.type = 'button'; seenBtn.className = 'mu-toggle'; seenBtn.textContent = 'Mark seen (playtest)';
      seenBtn.addEventListener('click', function () { window.muBestiaryRecord(e.name, 'seen'); showBestiaryDetail(e); });
      actions.appendChild(seenBtn);
    }
    if (st !== 'unlocked') {
      var killBtn = document.createElement('button');
      killBtn.type = 'button'; killBtn.className = 'mu-toggle'; killBtn.textContent = 'Mark slain (playtest)';
      killBtn.addEventListener('click', function () { window.muBestiaryRecord(e.name, 'killed'); showBestiaryDetail(e); });
      actions.appendChild(killBtn);
    }
    box.appendChild(actions);
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function renderBestiary() {
    var grid = document.getElementById('muBestiaryGrid');
    if (!grid) return;
    var all = bestiaryEntries();
    var counts = { locked: 0, discovered: 0, unlocked: 0 };
    all.forEach(function (e) { counts[bestiaryStatus(e)]++; });
    var prog = document.getElementById('muBestiaryProgress');
    if (prog) prog.innerHTML = '<span>\u{1F512} Locked <b>' + counts.locked + '</b></span><span>\u{1F441} Discovered <b>' +
      counts.discovered + '</b></span><span>\u2694 Unlocked <b>' + counts.unlocked + '</b></span><span>of ' + all.length + '</span>' +
      '<span class="mu-bestiary-bar"><i style="width:' + Math.round(counts.unlocked / all.length * 100) + '%"></i></span>';
    var query = ((document.getElementById('muBestiarySearch') || {}).value || '').toLowerCase();
    var entries = all.filter(function (e) {
      if (!query) return true;
      // Locked entries stay spoiler-free: search only matches known names.
      return bestiaryStatus(e) !== 'locked' && prettyName(e.name).toLowerCase().indexOf(query) !== -1;
    });
    grid.innerHTML = '';
    if (!entries.length) grid.innerHTML = '<p class="mu-pick-note">No discovered creatures match your search.</p>';
    entries.slice(0, bestiaryShown).forEach(function (e) {
      var st = bestiaryStatus(e);
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'mu-bestiary-card mu-bestiary-' + st;
      card.setAttribute('aria-label', st === 'locked' ? 'Locked bestiary entry' : prettyName(e.name) + ', ' + st);
      card.innerHTML = '<img src="' + e.src + '" alt="" loading="lazy">' +
        (st === 'locked' ? '<span class="mu-bestiary-lock" aria-hidden="true">\u{1F512}</span>' : '') +
        '<span class="mu-bestiary-name">' + (st === 'locked' ? '???' : prettyName(e.name)) + '</span>' +
        '<span class="mu-bestiary-kind">' + (st === 'locked' ? 'Locked' : e.kind + ' \u00b7 ' + st) + '</span>';
      card.addEventListener('click', function () { showBestiaryDetail(e); });
      grid.appendChild(card);
    });
    var more = document.getElementById('muBestiaryMore');
    if (more) {
      more.hidden = entries.length <= bestiaryShown;
      more.textContent = 'Show more (' + Math.min(bestiaryShown, entries.length) + ' of ' + entries.length + ')';
    }
  }
  var bestiaryTab = document.querySelector('.mu-tab-btn[data-tab="tabBestiary"]');
  if (bestiaryTab) bestiaryTab.addEventListener('click', renderBestiary);
  var bestiarySearch = document.getElementById('muBestiarySearch');
  if (bestiarySearch) bestiarySearch.addEventListener('input', function () { bestiaryShown = 48; renderBestiary(); });
  bind('muBestiaryMore', function () { bestiaryShown += 48; renderBestiary(); });

  // ── Hi-res monster showcase (lazy 3D, never blocks entry) ─────────────
  var SHOWCASE = [
    { id: 'devil', name: 'Devil — Monster45', file: 'assets/models/Monster45-Devil.glb',
      poster: 'assets/aethervale/monsters/fire-demon.webp', size: '0.8 MB', clips: 7,
      note: 'Hi-resolution texture, 7 animations. Shell showcase model.' },
    { id: 'vaelthor', name: 'Vaelthor, the Fallen God — v5', file: 'assets/models/Vaelthor-v5.glb',
      poster: 'assets/models/vaelthor-v5.jpg', size: '15.1 MB', clips: 10,
      note: 'Final boss, Stephen-approved v5. 10 animations. Loads only when tapped (Wi-Fi recommended).' }
  ];
  var showcaseLoaded = {};
  function renderShowcase() {
    var box = document.getElementById('muMonsterShowcase'); if (!box || box.getAttribute('data-done')) return;
    box.setAttribute('data-done', '1');
    box.innerHTML = '<h4 class="mu-showcase-title">High-Resolution Monster Models</h4>' +
      '<p class="mu-pick-note">Showcase models in the shell bestiary &mdash; in-world monsters remain the classic bundle&rsquo;s this build. Models load lazily on tap and never block entering the world.</p>';
    SHOWCASE.forEach(function (m) {
      var card = document.createElement('div'); card.className = 'mu-showcase-card';
      card.innerHTML = '<div class="mu-showcase-stage" id="muShowStage-' + m.id + '">' +
        '<img src="' + m.poster + '" alt="' + m.name + '" loading="lazy"></div>' +
        '<div class="mu-showcase-info"><b>' + m.name + '</b><span>' + m.note + ' \u00b7 ' + m.size + '</span>' +
        '<span class="mu-showcase-status" id="muShowStatus-' + m.id + '">Poster shown \u2014 3D model not loaded yet.</span></div>';
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mu-toggle mu-showcase-btn';
      btn.textContent = 'Load 3D model (' + m.size + ')';
      btn.addEventListener('click', function () { loadShowcaseModel(m, btn); });
      card.appendChild(btn); box.appendChild(card);
    });
  }
  function loadShowcaseModel(m, btn) {
    var status = document.getElementById('muShowStatus-' + m.id);
    if (showcaseLoaded[m.id]) { if (status) status.textContent = 'Model already loaded above.'; return; }
    btn.disabled = true; btn.textContent = 'Loading model\u2026';
    if (status) status.textContent = 'Streaming ' + m.file.split('/').pop() + ' (' + m.size + ')\u2026';
    function start() {
      try {
        var stage = document.getElementById('muShowStage-' + m.id);
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(stage.clientWidth || 320, 300);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(42, (stage.clientWidth || 320) / 300, 0.1, 100);
        camera.position.set(0, 1.6, 6);
        scene.add(new THREE.AmbientLight(0xffe6c0, 0.9));
        var key = new THREE.DirectionalLight(0xffd9a0, 1.6); key.position.set(3, 5, 4); scene.add(key);
        var rim = new THREE.DirectionalLight(0x9fc4ff, 0.7); rim.position.set(-4, 2, -3); scene.add(rim);
        new THREE.GLTFLoader().load(m.file, function (gltf) {
          var model = gltf.scene;
          var box3 = new THREE.Box3().setFromObject(model);
          var size = box3.getSize(new THREE.Vector3()), center = box3.getCenter(new THREE.Vector3());
          var scale = 3.2 / Math.max(size.x, size.y, size.z, 0.001);
          model.scale.setScalar(scale);
          model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
          var pivot = new THREE.Group(); pivot.add(model); scene.add(pivot);
          stage.innerHTML = ''; stage.appendChild(renderer.domElement);
          var mixer = null;
          if (gltf.animations && gltf.animations.length) {
            mixer = new THREE.AnimationMixer(model);
            mixer.clipAction(gltf.animations[0]).play();
          }
          var drag = null, rotY = 0.4;
          renderer.domElement.style.touchAction = 'pan-y';
          renderer.domElement.addEventListener('pointerdown', function (e) { drag = e.clientX; });
          window.addEventListener('pointermove', function (e) {
            if (drag !== null) { rotY += (e.clientX - drag) * 0.01; drag = e.clientX; }
          }, { passive: true });
          window.addEventListener('pointerup', function () { drag = null; }, { passive: true });
          var clock = new THREE.Clock(), frames = 0;
          (function animate() {
            if (!document.body.contains(renderer.domElement)) return;
            requestAnimationFrame(animate);
            var dt = clock.getDelta();
            if (mixer) mixer.update(dt);
            if (drag === null) rotY += dt * 0.35;
            pivot.rotation.y = rotY;
            renderer.render(scene, camera);
            if (++frames === 3) {
              showcaseLoaded[m.id] = true;
              btn.textContent = '3D model loaded';
              if (status) status.textContent = 'Loaded: ' + (gltf.animations ? gltf.animations.length : 0) +
                ' animations \u00b7 drag to turn. Shell showcase only.';
            }
          })();
        }, function (ev) {
          if (ev && ev.total && status) status.textContent = 'Loading model\u2026 ' +
            Math.round(ev.loaded / ev.total * 100) + '%';
        }, function () {
          btn.disabled = false; btn.textContent = 'Retry 3D model';
          if (status) status.textContent = 'Model failed to load \u2014 poster kept. Check connection and retry.';
        });
      } catch (err) {
        btn.disabled = false; btn.textContent = 'Retry 3D model';
        if (status) status.textContent = '3D unavailable on this device \u2014 poster kept.';
      }
    }
    if (window.THREE && THREE.GLTFLoader) start();
    else {
      var script = document.createElement('script');
      script.src = 'assets/three.min.js?v=aether126';
      script.onload = start;
      script.onerror = function () {
        btn.disabled = false; btn.textContent = 'Retry 3D model';
        if (status) status.textContent = '3D engine failed to load \u2014 poster kept.';
      };
      document.head.appendChild(script);
    }
  }
  if (bestiaryTab) bestiaryTab.addEventListener('click', renderShowcase);


  // ── Animated movable heroes, character voices, title theme ─────────────
  // Nothing sounds before the first tap/keypress (autoplay policy + manners).
  var userGestured = false;
  window.addEventListener('pointerdown', function () {
    userGestured = true;
  }, true);
  // Title theme starts on the completed tap (pointerup/click/touchend),
  // not pointerdown: iOS/WKWebView rejects audio.play() issued on
  // pointerdown, which left the title silent. start() is idempotent,
  // so the several gesture events of one tap are harmless.
  ['pointerup', 'click', 'touchend', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () {
      userGestured = true;
      if (window.muTitleMusic) window.muTitleMusic.start();
    }, true);
  });

  function installHeroMotion(stageId, maxX, opts) {
    opts = opts || {};
    var stage = document.getElementById(stageId);
    if (!stage) return;
    stage.classList.add('mu-hero-move');
    var x = 0, par = 0, drag = null;
    function clamp(v) { return Math.max(-maxX, Math.min(maxX, v)); }
    function apply() {
      stage.style.setProperty('--hero-x', x + 'px');
      stage.style.setProperty('--hero-rot', (x / 14).toFixed(2) + 'deg');
      stage.style.setProperty('--hero-par', par.toFixed(1) + 'px');
    }
    function moveBy(dx) { x = clamp(x + dx); apply(); }
    [-1, 1].forEach(function (dir) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mu-hero-arrow ' + (dir < 0 ? 'mu-hero-arrow-left' : 'mu-hero-arrow-right');
      btn.textContent = dir < 0 ? '\u2039' : '\u203a';
      btn.setAttribute('aria-label', opts.arrowLabel
        ? (dir < 0 ? opts.arrowLabel[0] : opts.arrowLabel[1])
        : (dir < 0 ? 'Move character left' : 'Move character right'));
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (opts.onArrow) opts.onArrow(dir); else moveBy(dir * 28);
      });
      btn.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
      stage.appendChild(btn);
    });
    stage.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest && ev.target.closest('button')) return;
      drag = { id: ev.pointerId, startX: ev.clientX, base: x, moved: false };
      stage.classList.add('mu-hero-dragging');
      try { stage.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    stage.addEventListener('pointermove', function (ev) {
      if (drag && ev.pointerId === drag.id) {
        var dx = ev.clientX - drag.startX;
        if (Math.abs(dx) > 3) drag.moved = true;
        x = clamp(drag.base + dx);
        apply();
      } else if (ev.pointerType === 'mouse') {
        var r = stage.getBoundingClientRect();
        if (r.width) {
          par = ((ev.clientX - r.left) / r.width - 0.5) * 14;
          apply();
        }
      }
    });
    function endDrag(ev) {
      if (drag && ev.pointerId === drag.id) {
        var dx = ev.clientX - drag.startX;
        drag = null;
        stage.classList.remove('mu-hero-dragging');
        if (opts.onSwipe && Math.abs(dx) > 56) {
          // Swipe left = next character, swipe right = previous; hero
          // recentres for the newly shown character.
          x = 0; apply();
          opts.onSwipe(dx < 0 ? 1 : -1);
        }
      }
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('pointerleave', function () { par = 0; apply(); });
    stage.addEventListener('dblclick', function () { x = 0; par = 0; apply(); });
    stage.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); if (opts.onArrow) opts.onArrow(-1); else moveBy(-28); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); if (opts.onArrow) opts.onArrow(1); else moveBy(28); }
    });
    apply();
    return { moveBy: moveBy, getX: function () { return x; } };
  }
  window.muHeroMotion = {
    title: installHeroMotion('muTitleHeroStage', 110),
    create: installHeroMotion('muCreateHeroStage', 80),
    select: installHeroMotion('muSelectHeroStage', 80, {
      arrowLabel: ['Previous character', 'Next character'],
      onArrow: function (dir) { cycleCharacter(dir); },
      onSwipe: function (dir) { cycleCharacter(dir); }
    })
  };

  // Character voices: short original lines per race/class via speech
  // synthesis, pitch/rate varied by people and class. Muted by the
  // Character voices / Game sound Options; never before a user tap.
  var RACE_VOICE = {
    'Lorencian': { pitch: 0.9, rate: 0.95, line: 'Lorencia stands. So do I.' },
    'Noria Elf': { pitch: 1.25, rate: 1.0, line: 'The forest walks with me.' },
    'Devias Frostborn': { pitch: 0.75, rate: 0.88, line: 'Winter blood does not freeze.' },
    'Atlans Tideborn': { pitch: 1.05, rate: 0.92, line: 'The deep current carries me.' },
    'Tarkan Ashborn': { pitch: 0.8, rate: 1.02, line: 'Ashes remember the fire.' },
    'Icarus Skyborn': { pitch: 1.15, rate: 1.08, line: 'High wind, clear sky, open road.' },
    'Losttower Wraithborn': { pitch: 0.65, rate: 0.85, line: 'The graves whisper my name.' },
    'Aida Verdant': { pitch: 1.1, rate: 0.9, line: 'Old roots, new leaves.' },
    'Kanturu Gearborn': { pitch: 0.7, rate: 0.94, line: 'Ironbound, and unbroken.' }
  };
  var CLASS_VOICE = {
    'Dark Knight': 'My blade is sworn to the Tree.',
    'Blade Master': 'Two blades. No mercy.',
    'Dragon Knight': 'Let the dragon wake.',
    'Dark Wizard': 'The elements answer me.',
    'Soul Master': 'Soul-fire burns brightest in darkness.',
    'Grand Master': 'Knowledge is the oldest magic.',
    'Fairy Elf': 'My arrow finds its mark.',
    'Muse Elf': 'Hear the battle-song rise.',
    'High Elf': 'Grace, and then the storm.',
    'Magic Gladiator': 'Blade and spell, one will.',
    'Duel Master': 'Name the ground. I will be there.',
    'Dark Lord': 'Kneel, or be moved.',
    'Lord Emperor': 'The realm bends to its sovereign.',
    'Summoner': 'Spirits, attend me.',
    'Bloody Summoner': 'Blood calls to blood.',
    'Rage Fighter': 'Fists first. Questions later.',
    'Fist Master': 'Discipline is my weapon.',
    'Grow Lancer': 'My lance breaks every line.'
  };
  function heroVoice(kind) {
    try {
      if (!userGestured) return;
      if (typeof settings !== 'undefined' && settings &&
          (settings.voices === false || settings.sound === false)) return;
      if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
      var race = RACE_VOICE[hero.race] || RACE_VOICE.Lorencian;
      var text;
      if (kind === 'race') text = race.line;
      else if (kind === 'created') {
        text = 'I am ' + (hero.name || 'the hero') + ', ' + hero.race + ' ' + hero.cls + '. The Tree has called.';
      } else if (kind === 'enter') {
        text = 'Into Lorencia. ' + (CLASS_VOICE[hero.cls] || race.line);
      } else {
        text = CLASS_VOICE[hero.cls] || race.line;
      }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.pitch = race.pitch;
      u.rate = race.rate;
      u.volume = 0.9;
      var voices = window.speechSynthesis.getVoices().filter(function (v) {
        return /^en([-_]|$)/i.test(v.lang || '');
      });
      if (voices.length) {
        var h = 0, seed = hero.race + hero.cls;
        for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
        u.voice = voices[h % voices.length];
      }
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  window.muHeroVoice = heroVoice;

  // Title theme: original Norse/orchestral main theme as a real audio
  // file (assets/title_theme.mp3 — strings, choir, brass, horn theme,
  // harp, timpani, hall reverb, seamless 16-bar loop with an orchestral
  // build). Starts on first tap, crossfades out entering the world;
  // volume/mute in Options. Cached on device with the shell assets.
  var titleMusic = (function () {
    var audio = null, playing = false, starting = false, faded = false, fadeTimer = null;
    function volume() {
      if (typeof settings === 'undefined' || !settings) return 0.6;
      if (settings.music === false || settings.sound === false) return 0;
      return (settings.musicVolume == null ? 60 : settings.musicVolume) / 100;
    }
    function rampTo(target, seconds, done) {
      if (!audio) return;
      if (fadeTimer) clearInterval(fadeTimer);
      var from = audio.volume, t0 = Date.now();
      fadeTimer = setInterval(function () {
        var k = Math.min(1, (Date.now() - t0) / (seconds * 1000));
        audio.volume = Math.max(0, Math.min(1, from + (target - from) * k));
        if (k >= 1) {
          clearInterval(fadeTimer); fadeTimer = null;
          if (done) done();
        }
      }, 50);
    }
    function ensureAudio() {
      if (!audio) {
        audio = new Audio('assets/title_theme.mp3?v=aether120');
        audio.loop = true;
        audio.preload = 'auto';
        audio.addEventListener('playing', function () {
          playing = true; starting = false;
        });
        audio.addEventListener('pause', function () { playing = false; });
      }
      return audio;
    }
    // Warm the theme file shortly after load so the first tap plays
    // instantly instead of waiting on a 1 MB fetch.
    setTimeout(function () {
      try { if (!document.body.classList.contains('mu-in-world')) ensureAudio().load(); } catch (e) {}
    }, 2500);
    function start() {
      if (!userGestured || playing || starting || faded) return;
      if (document.body.classList.contains('mu-in-world')) return;
      if (volume() <= 0) return;
      try {
        ensureAudio();
        if (!audio.paused && !audio.ended) { playing = true; return; }
        starting = true;
        // Audible immediately, then ramp to full — starting from
        // volume 0 with a throttled interval timer read as silence.
        audio.volume = Math.max(0.15, volume() * 0.6);
        var p = audio.play();
        if (p && p.then) {
          p.then(function () { playing = true; starting = false; },
                 function () { playing = false; starting = false; });
        } else {
          playing = true; starting = false;
        }
        rampTo(volume(), 1.8);
      } catch (e) { playing = false; starting = false; }
    }
    function fadeOut(seconds) {
      faded = true;
      if (!audio || (!playing && !starting)) { playing = false; starting = false; return; }
      rampTo(0, seconds || 2.5, function () {
        if (audio) audio.pause();
        playing = false;
      });
    }
    function backToTitle() { faded = false; start(); }
    function applyVolume() {
      if (volume() <= 0) { fadeOut(0.4); faded = false; return; }
      if (playing && audio) rampTo(volume(), 0.3);
      else if (!faded) start();
    }
    var resumeOnVisible = false;
    document.addEventListener('visibilitychange', function () {
      if (!audio) return;
      if (document.visibilityState === 'hidden') {
        resumeOnVisible = !audio.paused && !faded;
        if (resumeOnVisible) audio.pause();
      } else if (document.visibilityState === 'visible' &&
                 resumeOnVisible && !faded) {
        resumeOnVisible = false;
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
      }
    });
    return { start: start, fadeOut: fadeOut, backToTitle: backToTitle,
             applyVolume: applyVolume,
             isPlaying: function () {
               return !!(audio && !audio.paused && !audio.ended);
             } };
  })();
  window.muTitleMusic = titleMusic;

  // ── Diagnostics & auto-fix Repair ───────────────────────────────────────
  function runRepair() {
    var report = document.getElementById('muRepairReport');
    var btn = document.getElementById('optRepair');
    var lines = [];
    function line(icon, text) {
      lines.push(icon + ' ' + text);
      if (report) {
        report.innerHTML = lines.map(function (l) {
          return '<li>' + escHtml(l) + '</li>';
        }).join('');
      }
    }
    if (btn) { btn.disabled = true; btn.textContent = 'Repairing…'; }
    line('🔧', 'Running diagnostics…');
    var chain = Promise.resolve();

    // Cache + hash verification (auto-clears corrupted entries)
    chain = chain.then(function () {
      if (!window.muPatch || !window.muPatch.verify) {
        line('⚠', 'Cache: patch layer unavailable in this browser.');
        return null;
      }
      return window.muPatch.verify().then(function (results) {
        results.forEach(function (r) {
          line(r.status === 'ok' ? '✓' : r.status === 'repaired' ? '🔧' : 'ℹ',
            'Cache · ' + r.label + ': ' + r.detail);
        });
        return window.muPatch.cacheShellAssets().then(function (n) {
          line('✓', 'Shell/loading assets cached on device: ' + n + '/' +
            window.muPatch.shellAssets.length + ' (unchanged files not re-downloaded)');
        });
      }).catch(function (err) {
        line('⚠', 'Cache check failed: ' + ((err && err.message) || err));
      });
    });

    // Manifest
    chain = chain.then(function () {
      var m = window.muPatch && window.muPatch.manifest;
      if (m) line('✓', 'Manifest: patch ' + m.patch + ' · ' + m.version +
        ' · build ' + m.build + ' · ' + m.files.length + ' pinned files');
      if (window.muPatch && window.muPatch.checkForUpdates) {
        return window.muPatch.checkForUpdates().then(function () {
          var u = window.muPatch.update;
          line(u && u.status === 'available' ? 'ℹ' : '✓',
            'Manifest check: ' + ((u && u.message) || 'up to date'));
        }).catch(function () { line('ℹ', 'Manifest check: patch server unreachable — built-in manifest in use.'); });
      }
      return null;
    });

    // Storage
    chain = chain.then(function () {
      if (!navigator.storage || !navigator.storage.estimate) {
        line('ℹ', 'Storage: estimate unavailable in this browser.');
        return null;
      }
      return navigator.storage.estimate().then(function (est) {
        var mb = function (n) { return Math.round((n || 0) / 1048576); };
        line('✓', 'Storage: ' + mb(est.usage) + ' MB used of ' + mb(est.quota) + ' MB quota');
        if (navigator.storage.persisted) {
          return navigator.storage.persisted().then(function (p) {
            if (p) { line('✓', 'Storage: persistent (browser will not evict the cache)'); return null; }
            return navigator.storage.persist().then(function (granted) {
              line(granted ? '🔧' : '⚠', granted
                ? 'Storage: persistent storage granted by repair'
                : 'Storage: persistence not granted — browser may evict cache under pressure');
            }).catch(function () {});
          });
        }
        return null;
      }).catch(function () { line('⚠', 'Storage: estimate failed.'); });
    });

    // WebGL
    chain = chain.then(function () {
      try {
        var canvas = document.getElementById('canvas');
        var gl = canvas && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
        if (!gl) { line('✗', 'WebGL: no context — the world cannot render. Try Refresh or another browser.'); return; }
        if (window.muWebglLost || gl.isContextLost()) {
          line('⚠', 'WebGL: context lost (black screen) — tap Refresh to resume from cache.');
          return;
        }
        var ext = gl.getExtension('WEBGL_debug_renderer_info');
        var renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown GPU';
        line('✓', 'WebGL: ' + (window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext ? 'WebGL2' : 'WebGL1') +
          ' · ' + renderer);
      } catch (e) { line('⚠', 'WebGL: check failed (' + e.message + ')'); }
    });

    // Audio + voices + theme file
    chain = chain.then(function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      line(AC ? '✓' : '⚠', 'Audio: ' + (AC ? 'WebAudio available' : 'WebAudio unavailable') +
        ' · voices ' + ('speechSynthesis' in window ? 'available' : 'unavailable') +
        ' · title music ' + (window.muTitleMusic && window.muTitleMusic.isPlaying() ? 'playing' : 'starts on first tap'));
      return fetch('assets/title_theme.mp3?v=aether120', { method: 'HEAD' })
        .then(function (res) {
          line(res.ok ? '✓' : '⚠', 'Title theme file: ' + (res.ok
            ? 'found (' + Math.round((parseInt(res.headers.get('content-length') || '0', 10)) / 1024) + ' KB, cached after first play)'
            : 'missing (' + res.status + ')'));
        }).catch(function () { line('ℹ', 'Title theme file: could not check (offline?) — cached copy will play.'); });
    });

    // Controller
    chain = chain.then(function () {
      var pads = [];
      try {
        pads = Array.prototype.slice.call(navigator.getGamepads ? navigator.getGamepads() : [])
          .filter(Boolean);
      } catch (e) {}
      line(pads.length ? '✓' : 'ℹ', pads.length
        ? 'Controller: ' + pads.map(function (p) { return p.id.slice(0, 48); }).join(', ')
        : 'Controller: none detected — pair a PS5 DualSense in Bluetooth, then press any button.');
    });

    // Save integrity (never deletes a valid save; clears only broken JSON)
    chain = chain.then(function () {
      var keys = ['lorencia_hero_v1', 'lorencia_shell_settings_v1',
        'lorencia_campaign_v1', 'lorencia_character_v1', 'lorencia_worlds_v1',
        'lorencia_professions_v1'];
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && /^mu_solo_realm_.*_vault$/.test(k)) keys.push(k);
        }
      } catch (e) {}
      var okCount = 0;
      keys.forEach(function (key) {
        var raw = null;
        try { raw = localStorage.getItem(key); } catch (e) {}
        if (raw == null) return;
        try { JSON.parse(raw); okCount++; }
        catch (e) {
          try { localStorage.removeItem(key); } catch (e2) {}
          line('🔧', 'Save integrity: ' + key + ' was corrupted JSON — cleared so defaults can load.');
        }
      });
      line('✓', 'Save integrity: ' + okCount + ' save/settings record(s) parse cleanly; hero ' +
        (hero.saved ? (hero.name || 'Unnamed') + ' the ' + hero.cls : 'not created yet') + '.');
      // Stale flags that can loop the loader
      try {
        if (window.muEngineReady && localStorage.getItem(PENDING_KEY)) {
          localStorage.removeItem(PENDING_KEY);
          line('🔧', 'Cleared a stale pending-enter flag (engine already running).');
        }
        sessionStorage.removeItem('mu_auto_resume');
      } catch (e) {}
      line('✓', 'Load state: engine ' + (window.muEngineReady ? 'ready' :
        window.muEngineFailed ? 'interrupted — tap Refresh beside the loading bar' :
        window.muBootStarted ? 'streaming (' + Math.round(((window.muPatch && window.muPatch.state.loaded) || 0) / 1048576) + ' MB so far)' :
        'not started — press Play') + '.');
    });

    return chain.then(function () {
      line('✅', 'Repair complete. Anything cleared above re-streams only itself on next Play/Refresh — finished files stay cached.');
      if (btn) { btn.disabled = false; btn.innerHTML = '&#128295; Repair'; }
      toast('Repair complete — see the report in Options');
    }).catch(function (err) {
      line('⚠', 'Repair stopped: ' + ((err && err.message) || err));
      if (btn) { btn.disabled = false; btn.innerHTML = '&#128295; Repair'; }
    });
  }
  window.muRunRepair = runRepair;
  bind('optRepair', runRepair);
  bind('muCoverRepair', function () {
    openScreen('muOptionsScreen');
    runRepair();
  });

  // ── Options / Settings ───────────────────────────────────────────────────
  var settings = load(SETTINGS_KEY, {
    touch: true, keyboard: true, touchOpacity: 100, touchSize: 100, sound: true, hud: true,
    voices: true, music: true, musicVolume: 60
  });

  function applySettings() {
    document.body.classList.toggle('mu-hide-touch', !settings.touch);
    document.body.classList.toggle('mu-hide-keyboard', !settings.keyboard);
    document.body.classList.toggle('mu-hide-hud', !settings.hud);
    document.documentElement.style.setProperty('--touch-opacity', String(settings.touchOpacity / 100));
    document.documentElement.style.setProperty('--touch-scale', String(settings.touchSize / 100));
    window.__muMuted = !settings.sound;
    if (window.muTitleMusic) window.muTitleMusic.applyVolume();
    if ((settings.voices === false || settings.sound === false) &&
        'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (window.muSyncEngineAudio) window.muSyncEngineAudio();
    else if (typeof Module !== 'undefined' && Module._mu_audible) {
      // Engine effects only in-world; title/loading stays theme-only.
      Module._mu_audible(settings.sound &&
        document.body.classList.contains('mu-in-world') ? 1 : 0);
    }
    if (!settings.keyboard) {
      var pad = document.getElementById('muKeys');
      var keyBtn = document.getElementById('muKeyBtn');
      if (pad) pad.classList.remove('on');
      if (keyBtn) keyBtn.classList.remove('on');
    }
  }

  function setToggle(id, on) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = on ? 'On' : 'Off';
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.classList.toggle('off', !on);
  }
  function renderSettings() {
    setToggle('optTouch', settings.touch);
    setToggle('optKeyboard', settings.keyboard);
    setToggle('optSound', settings.sound);
    setToggle('optVoices', settings.voices !== false);
    setToggle('optMusic', settings.music !== false);
    var mv = document.getElementById('optMusicVolume');
    if (mv && document.activeElement !== mv) mv.value = settings.musicVolume == null ? 60 : settings.musicVolume;
    setToggle('optHud', settings.hud);
    var op = document.getElementById('optTouchOpacity');
    var sz = document.getElementById('optTouchSize');
    if (op) op.value = settings.touchOpacity;
    if (sz) sz.value = settings.touchSize;
  }
  function updateSettings(patch) {
    Object.assign(settings, patch);
    save(SETTINGS_KEY, settings);
    applySettings();
    renderSettings();
  }

  bind('optTouch', function () { updateSettings({ touch: !settings.touch }); });
  bind('optKeyboard', function () { updateSettings({ keyboard: !settings.keyboard }); });
  bind('optHud', function () { updateSettings({ hud: !settings.hud }); });
  bind('optSound', function () {
    updateSettings({ sound: !settings.sound });
    toast(settings.sound ? 'Game sound on' : 'Game sound muted');
  });
  bind('optVoices', function () {
    updateSettings({ voices: settings.voices === false });
    toast(settings.voices ? 'Character voices on' : 'Character voices muted');
    if (settings.voices) heroVoice('select');
  });
  bind('optMusic', function () {
    updateSettings({ music: settings.music === false });
    toast(settings.music ? 'Title music on' : 'Title music muted');
  });
  var musicVol = document.getElementById('optMusicVolume');
  if (musicVol) musicVol.addEventListener('input', function () {
    updateSettings({ musicVolume: parseInt(musicVol.value, 10) || 0 });
  });
  bind('optFullscreen', function () { if (window.muToggleFullscreen) window.muToggleFullscreen(); });
  bind('optExport', function () { if (window.soloExportSave) window.soloExportSave(); });
  var clearCacheArmed = false;
  bind('optClearCache', function () {
    var btn = document.getElementById('optClearCache');
    if (!clearCacheArmed) {
      clearCacheArmed = true;
      if (btn) btn.textContent = 'Tap again to clear game files';
      setTimeout(function () {
        clearCacheArmed = false;
        if (btn) btn.textContent = 'Clear cache';
      }, 4000);
      return;
    }
    clearCacheArmed = false;
    if (btn) btn.textContent = 'Clear cache';
    if (window.muPatch) {
      window.muPatch.clear().then(function () {
        toast('Cached game files cleared — saves untouched');
      });
    }
  });
  bind('optImport', function () {
    var input = document.getElementById('muSaveFileInput');
    if (input) { input.value = ''; input.click(); }
  });

  var resetArmed = false;
  bind('optReset', function () {
    var btn = document.getElementById('optReset');
    if (!resetArmed) {
      resetArmed = true;
      if (btn) btn.textContent = 'Tap again to reset all saves';
      setTimeout(function () {
        resetArmed = false;
        if (btn) btn.textContent = 'Reset…';
      }, 4000);
      return;
    }
    for (var realm = 0; realm < 6; realm++) {
      try { localStorage.removeItem('mu_solo_realm_' + realm + '_vault'); } catch (e) {}
    }
    toast('Saves reset — reloading');
    setTimeout(function () { window.location.reload(); }, 600);
  });

  ['optTouchOpacity', 'optTouchSize'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', function () {
      var patch = {};
      patch[id === 'optTouchOpacity' ? 'touchOpacity' : 'touchSize'] = parseInt(el.value, 10) || 100;
      Object.assign(settings, patch);
      save(SETTINGS_KEY, settings);
      applySettings();
    });
  });

  // Controller status inside Options mirrors the title/top-bar indicator.
  function padStatus() {
    var el = document.getElementById('optPadStatus');
    if (!el) return;
    var badge = document.getElementById('muPadBadgeText');
    var connected = badge && !document.getElementById('muPadBadge').hidden;
    el.textContent = connected
      ? badge.textContent + ' connected.'
      : 'No controller detected — pair a DualSense in Bluetooth, then press any button.';
  }
  window.addEventListener('gamepadconnected', padStatus);
  window.addEventListener('gamepaddisconnected', padStatus);
  setInterval(padStatus, 3000);
  padStatus();

  // ── Image buttons: detailed existing classic art inside HUD/menu
  //    medallions (original images/names kept), labels stay readable. ──
  var BTN_ART = {
    character: 'assets/aethervale/classes/einherjar.webp',
    switch: 'assets/aethervale/races/aethborn.webp',
    realm: 'assets/aethervale/items/allied_hearthstone.webp',
    campaign: 'assets/aethervale/items/ancient_crypt_door.webp',
    finder: 'assets/aethervale/bosses/boss-frost-queen.webp',
    equipment: 'assets/aethervale/items/bastion_kite_shield.webp',
    inventory: 'assets/aethervale/items/allied_vanguard_duffel.webp',
    professions: 'assets/aethervale/items/arcanite_mining_pick.webp',
    bestiary: 'assets/aethervale/bosses/boss-gravewyrm.webp',
    interface: 'assets/aethervale/items/automaton_cog_ring.webp',
    options: 'assets/aethervale/items/arcane_shard.webp',
    credits: 'assets/aethervale/items/amberfall_sap_bucket.webp',
    fullscreen: 'assets/aethervale/items/ashenbark_treads.webp',
    save: 'assets/aethervale/items/allied_hearthstone.webp',
    auto: 'assets/aethervale/items/anvilguard_blade.webp'
  };
  function btnArtKey(btn) {
    var d = btn.getAttribute('data-drawer'), hud = btn.getAttribute('data-hud'),
        tab = btn.getAttribute('data-char-tab');
    if (tab) return tab;
    if (hud === 'muInstancesScreen') return 'finder';
    if (hud === 'muCampaignScreen') return 'campaign';
    if (hud === 'muProfessionsScreen') return 'professions';
    if (hud === 'muInterfaceScreen') return 'interface';
    if (hud === 'muOptionsScreen') return 'options';
    return d;
  }
  document.querySelectorAll('#muHudDrawer .mu-drawer-grid button, .mu-menu-icons button').forEach(function (btn) {
    var src = BTN_ART[btnArtKey(btn)]; if (!src) return;
    var slot = btn.querySelector('.mu-drawer-icon') || btn.querySelector('span');
    if (!slot || slot.querySelector('img')) return;
    slot.classList.add('mu-btn-img');
    slot.innerHTML = '<img src="' + src + '" alt="" loading="lazy">';
  });
  document.querySelectorAll('#muHudDrawer [data-char-tab]').forEach(function (btn) {
    btn.addEventListener('click', closeDrawer);
  });

  // ── Hand cursor connected to the actual mouse ─────────────────────────
  // Fine pointers only: tracks pointermove 1:1 (transform, no lag/offset
  // beyond the fingertip anchor), system cursor hidden while active,
  // text fields keep the I-beam, touch never leaves a frozen hand.
  (function handCursor() {
    var el = document.getElementById('muHandCursor');
    if (!el || !window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    var raf = 0, x = -100, y = -100;
    function paint() {
      raf = 0;
      el.style.transform = 'translate(' + (x - 8) + 'px,' + (y - 3) + 'px)';
    }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        document.body.classList.remove('mu-hand-cursor'); return;
      }
      x = e.clientX; y = e.clientY;
      document.body.classList.add('mu-hand-cursor');
      var t = e.target;
      var text = t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]');
      document.body.classList.toggle('mu-cursor-text', !!text);
      var hot = t && t.closest && t.closest('button, a, [role="button"], .mu-slot-card, .mu-arc-pick, canvas');
      el.classList.toggle('mu-cursor-hover', !!hot && !text);
      if (!raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') el.classList.add('mu-cursor-down');
    }, { passive: true });
    window.addEventListener('pointerup', function () { el.classList.remove('mu-cursor-down'); }, { passive: true });
    document.addEventListener('mouseleave', function () {
      document.body.classList.remove('mu-hand-cursor');
    });
    window.addEventListener('blur', function () {
      document.body.classList.remove('mu-hand-cursor');
      el.classList.remove('mu-cursor-down');
    });
    window.addEventListener('touchstart', function () {
      document.body.classList.remove('mu-hand-cursor');
    }, { passive: true });
  })();


  applySettings();
  renderSettings();
})();
