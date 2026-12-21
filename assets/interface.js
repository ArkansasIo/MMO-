/**
 * Solo Classic - Aetherfall: Ring of the Fallen God — Interface panels (WoW-style UI components,
 * original Aether expression: gold/navy carved frames, rune trim).
 *
 * Audit of what already existed in the shell: player unit frame, party
 * frames, HP/MP orbs, Battle Power, hotbar, minimap, quest tracker,
 * chat frame, menu drawer, character sheet, campaign journal, instances
 * roster, professions, guide/bestiary, options, save export/import.
 * This module adds the missing components: target/focus/raid/boss
 * frames, buffs/debuffs, cast bars, action-bar paging, bags, spellbook,
 * talents, world map + minimap tracking, chat channels, guild/friends,
 * group finder, PvP queue, achievements, collections (mounts/pets),
 * calendar, mail, auction house, bank, vendor, loot window, combat
 * text (damage/heal numbers), nameplates, encounter journal, keybinds,
 * macros and edit-mode layout.
 *
 * Honesty labels: LIVE = connected to the game or the saved shell
 * profile; SHELL = saved on this device; SIMULATED = shell preview of a
 * system that lands with the server phase. Every button does something.
 */
(function () {
  'use strict';

  var KEY = 'lorencia_interface_v1';
  var state = {
    cat: 'frames',
    showTarget: true, showFocus: false, showRaid: false, showBoss: false,
    showNameplates: false, showBuffs: true, combatText: true,
    targetIdx: 0, targetHp: 82,
    barPage: 1, bar2: true, bar3: false,
    gold: 12500, bankGold: 40000,
    talents: {}, talentPoints: 5,
    tracking: { quests: true, vendors: true, trainers: false, mail: true, repair: false },
    channel: 'World', friends: ['Aeliana', 'Corvin'], guildNote: '',
    lfgRole: 'Damage', lfgQueued: false, pvpQueued: false,
    achievements: {}, favorites: {}, rsvp: {},
    mailRead: {}, mailClaimed: {}, bids: {}, vendorBought: {},
    loot: null, macros: [], keybinds: {},
    layout: 'classic', hudScale: 100, trackerOn: true
  };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) state = Object.assign(state, JSON.parse(raw));
  } catch (e) {}
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function toast(msg) { if (window.muShowToast) window.muShowToast(msg); }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function hero() {
    try { return JSON.parse(localStorage.getItem('lorencia_hero_v1') || '{}'); }
    catch (e) { return {}; }
  }

  var TARGETS = [
    ['Forest Wolf', 'Beast · Lv 12', 'assets/aethervale/monsters/forest-wolf.webp'],
    ['Tide Thrall', 'Undead · Lv 34', 'assets/aethervale/monsters/tide-thrall.webp'],
    ['Emberkin', 'Elemental · Lv 58', 'assets/aethervale/monsters/emberkin.webp'],
    ['Frost Queen', 'Boss · Lv 120', 'assets/aethervale/bosses/boss-frost-queen.webp']
  ];
  var BUFFS = [['Golden Tree Blessing', '29m', 'buff'], ['Fairy Bond', '∞', 'buff'],
    ['Well Fed', '12m', 'buff'], ['Chilled', '8s', 'debuff'], ['Ember Brand', '14s', 'debuff']];
  var SPELLS = [
    ['Golden Slash', 'Melee strike, 140% weapon damage', 'assets/aethervale/items/anvilguard_blade.webp'],
    ['Rootbind', 'Roots the target for 6s', 'assets/aethervale/items/arcane_shard.webp'],
    ['Dawn Mend', 'Heals an ally over 9s', 'assets/aethervale/items/heartspring_amulet.webp'],
    ['Ember Nova', 'Fire damage around you', 'assets/aethervale/items/arcane_essence.webp'],
    ['Grave Chill', 'Frost damage + slow', 'assets/aethervale/items/abyssal_loop.webp'],
    ['Treeward', 'Shield absorbing damage', 'assets/aethervale/items/bastion_kite_shield.webp']
  ];
  var TALENTS = ['Blade of the Tree', 'Ironbark Skin', 'Swift Roots', 'Ember Heart',
    'Dawncaller', 'Gravewalker', 'Storm Step', 'Golden Aegis'];
  var ZONES = ['Lorencia', 'Noria', 'Devias', 'Atlans', 'Tarkan', 'Icarus',
    'Lost Tower', 'Aida', 'Kanturu', 'Blood Castle', 'Devil Square', 'Chaos Castle'];
  var CHANNELS = ['Say', 'Party', 'Guild', 'World', 'Trade', 'LookingForGroup'];
  var GUILD = [['Aeliana', 'Guild Master · Lv 240', true], ['Corvin', 'Officer · Lv 198', true],
    ['Maren', 'Raider · Lv 176', false], ['Sigrun', 'Raider · Lv 164', true],
    ['Tomas', 'Member · Lv 92', false]];
  var ACHIEVEMENTS = [
    ['First Light', 'Complete campaign chapter 1', 10],
    ['Treewarden', 'Reach Rank III', 25],
    ['Instance Runner', 'Clear 10 instances', 25],
    ['Golden Hoard', 'Hold 100,000 Zen', 50],
    ['Nine Peoples', 'Create heroes of 3 races', 25]
  ];
  var MOUNTS = [['Golden Tree Stag', 'assets/aethervale/monsters/gilded-stag.webp'],
    ['Frostveil Wolf', 'assets/aethervale/monsters/snowdrift-wolf.webp'],
    ['Ember Drake', 'assets/aethervale/monsters/emberwing-drake.webp']];
  var PETS = [['Pebble Sprite', 'assets/aethervale/monsters/fen-sprite.webp'],
    ['Gloam Fox', 'assets/aethervale/monsters/gloam-fox.webp'],
    ['Duskwisp', 'assets/aethervale/monsters/duskwisp.webp']];
  var EVENTS = [['Golden Tree Festival', 'Sat · all day'], ['Blood Castle Siege', 'Sun · 20:00'],
    ['Devil Square Night', 'Wed · 21:00'], ['Guild Raid: Frost Queen', 'Fri · 19:30']];
  var MAIL = [
    ['Auction House', 'Sale complete: Gravebreaker', 4200],
    ['Alchemist Amy', 'Your potions are ready', 0],
    ['Realm Post', 'Welcome to Lorencia', 500]
  ];
  var AUCTION = [
    ['Sword of the Golden Tree', 'assets/aethervale/items/highwatch_greatsword.webp', 18500],
    ['Ashveil Helm', 'assets/aethervale/items/ashveil_helmet.webp', 3200],
    ['Arcane Essence ×20', 'assets/aethervale/items/arcane_essence.webp', 950],
    ['Bastion Kite Shield', 'assets/aethervale/items/bastion_kite_shield.webp', 6100]
  ];
  var VENDOR = [
    ['Healing Potion ×10', 'assets/aethervale/items/anglers_feast_platter.webp', 300],
    ['Mana Potion ×10', 'assets/aethervale/items/arcane_dust.webp', 300],
    ['Eastbrook Arming Sword', 'assets/aethervale/items/eastbrook_arming_sword.webp', 2400],
    ['Bogwalker Robe', 'assets/aethervale/items/bogwalker_robe.webp', 1800]
  ];
  var BAGS = ['allied_vanguard_duffel', 'arcane_shard', 'amber_hide', 'ashwood_log',
    'arcanite_bar', 'allied_hearthstone', 'amberfall_sap_bucket', 'arcane_dust'];
  var BOSSES = [
    ['Frost Queen', 'boss-frost-queen', 'Frost Nova · Summon Thralls · Enrage at 20%'],
    ['Gravewyrm', 'boss-gravewyrm', 'Grave Breath · Bone Spikes · Burrow'],
    ['Storm Lord', 'boss-storm-lord', 'Chain Lightning · Tempest · Gale Push'],
    ['Void Lord', 'boss-void-lord', 'Void Rift · Shadow Clones · Collapse']
  ];
  var KEYBINDS = [['Move forward', 'W'], ['Target nearest', 'Tab'], ['Inventory', 'I'],
    ['Character', 'C'], ['Spellbook', 'P'], ['Quest log', 'L'], ['World map', 'M'],
    ['Group finder', 'Ctrl+I'], ['Interact', 'F'], ['Auto-attack', 'T']];

  // ── HUD frames (target/focus/boss/raid/buffs/nameplates/cast) ─────────
  function frameHtml(name, sub, img, hp, cls) {
    return '<img src="' + img + '" alt="" loading="lazy"><span class="mu-frame-id">' +
      '<b>' + esc(name) + '</b><small>' + esc(sub) + ' · simulated</small>' +
      '<span class="mu-frame-bar ' + cls + '"><i style="width:' + hp + '%"></i>' +
      '<em>' + hp + '%</em></span></span>';
  }
  function renderFrames() {
    var t = TARGETS[state.targetIdx % TARGETS.length];
    var el = document.getElementById('muTargetFrame');
    if (el) {
      el.hidden = !state.showTarget;
      el.innerHTML = frameHtml(t[0], t[1], t[2], state.targetHp, 'hostile');
    }
    el = document.getElementById('muFocusFrame');
    if (el) {
      el.hidden = !state.showFocus;
      el.innerHTML = frameHtml('Aeliana', 'Focus · Healer · Lv 240',
        'assets/aethervale/classes/valkyrie.webp', 94, 'friendly');
    }
    el = document.getElementById('muBossFrame');
    if (el) {
      el.hidden = !state.showBoss;
      el.innerHTML = '<b>Frost Queen</b><span class="mu-frame-bar boss">' +
        '<i style="width:63%"></i><em>63% · simulated boss frame</em></span>';
    }
    el = document.getElementById('muRaidFrames');
    if (el) {
      el.hidden = !state.showRaid;
      el.innerHTML = GUILD.concat([['You', 'Lv ' + (hero().level || 1), true]]).map(function (m) {
        return '<span class="mu-raid-cell' + (m[2] ? '' : ' offline') + '"><b>' +
          esc(m[0]) + '</b><i style="width:' + (m[2] ? 78 : 0) + '%"></i></span>';
      }).join('');
    }
    el = document.getElementById('muBuffRow');
    if (el) {
      el.hidden = !state.showBuffs;
      el.innerHTML = BUFFS.map(function (b) {
        return '<span class="mu-buff ' + b[2] + '" title="' + esc(b[0]) + '">' +
          esc(b[0].split(' ').map(function (w) { return w[0]; }).join('')) +
          '<small>' + b[1] + '</small></span>';
      }).join('');
    }
    el = document.getElementById('muNameplates');
    if (el) {
      el.hidden = !state.showNameplates;
      el.innerHTML = TARGETS.slice(0, 3).map(function (n, i) {
        return '<span class="mu-nameplate" style="left:' + (18 + i * 28) + '%;top:' +
          (30 + i * 9) + '%"><b>' + esc(n[0]) + '</b><i style="width:' +
          (88 - i * 17) + '%"></i></span>';
      }).join('');
    }
    document.body.classList.toggle('mu-layout-compact', state.layout === 'compact');
    document.body.classList.toggle('mu-layout-minimal', state.layout === 'minimal');
    document.documentElement.style.setProperty('--mu-hud-scale', state.hudScale / 100);
    var tracker = document.getElementById('muQuestTracker');
    if (tracker) tracker.style.display = state.trackerOn ? '' : 'none';
  }

  var castTimer = null;
  function simulateCast(name) {
    var bar = document.getElementById('muCastBar');
    var fill = document.getElementById('muCastFill');
    var label = document.getElementById('muCastName');
    if (!bar || !fill) return;
    bar.hidden = false;
    if (label) label.textContent = name + ' · simulated cast';
    var start = Date.now();
    clearInterval(castTimer);
    castTimer = setInterval(function () {
      var pct = Math.min(100, (Date.now() - start) / 18);
      fill.style.width = pct + '%';
      if (pct >= 100) {
        clearInterval(castTimer);
        setTimeout(function () { bar.hidden = true; }, 350);
        combatNumber('-' + (900 + Math.floor(Math.random() * 1400)), 'damage');
        state.targetHp = Math.max(4, state.targetHp - 9);
        if (state.targetHp <= 4) {
          toast(TARGETS[state.targetIdx % TARGETS.length][0] + ' defeated (simulated) — loot window ready');
          state.loot = 'unrolled';
          state.targetHp = 82;
          state.targetIdx = (state.targetIdx + 1) % TARGETS.length;
        }
        save(); renderFrames();
        if (state.cat === 'frames' || state.cat === 'bars') renderPanel();
      }
    }, 30);
  }
  function combatNumber(text, kind) {
    if (!state.combatText) return;
    var layer = document.getElementById('muCombatText');
    if (!layer) return;
    var s = document.createElement('span');
    s.className = 'mu-combat-num ' + kind;
    s.textContent = text;
    s.style.left = (42 + Math.random() * 18) + '%';
    s.style.top = (34 + Math.random() * 14) + '%';
    layer.appendChild(s);
    setTimeout(function () { s.remove(); }, 1600);
  }

  // ── Panel building blocks ───────────────────────────────────────────────
  function badge(kind) {
    return '<span class="mu-ui-badge ' + kind + '">' + kind.toUpperCase() + '</span>';
  }
  function section(title, kind, body) {
    return '<section class="mu-ui-section"><h3>' + title + ' ' + badge(kind) +
      '</h3>' + body + '</section>';
  }
  function toggleRow(label, key) {
    return '<div class="mu-ui-row"><span>' + label + '</span>' +
      '<button type="button" class="mu-toggle" data-act="toggle" data-arg="' + key +
      '" aria-pressed="' + !!state[key] + '">' + (state[key] ? 'On' : 'Off') +
      '</button></div>';
  }
  function btn(act, label, arg) {
    return '<button type="button" class="mu-toggle" data-act="' + act + '"' +
      (arg !== undefined ? ' data-arg="' + esc(arg) + '"' : '') + '>' + label + '</button>';
  }
  function itemRow(img, name, meta, actionHtml) {
    return '<div class="mu-ui-row mu-ui-item"><img src="' + img + '" alt="" loading="lazy">' +
      '<span class="mu-ui-grow"><b>' + esc(name) + '</b><small>' + esc(meta) +
      '</small></span>' + (actionHtml || '') + '</div>';
  }
  function zen(n) { return n.toLocaleString() + ' Zen'; }

  var CATS = [
    ['frames', 'Frames'], ['bars', 'Bars & Bags'], ['hero', 'Hero'],
    ['quests', 'Quests & Map'], ['social', 'Social'], ['world', 'World'],
    ['encounter', 'Encounter'], ['system', 'System']
  ];

  function panelFrames() {
    var t = TARGETS[state.targetIdx % TARGETS.length];
    return section('Unit frames', 'simulated',
      '<p class="mu-ui-note">Player frame and party frames are live in the HUD (party companions simulated). Target, focus, raid and boss frames below are shell previews until the server feeds them.</p>' +
      toggleRow('Target frame', 'showTarget') +
      toggleRow('Focus frame', 'showFocus') +
      toggleRow('Raid frames (group of 6)', 'showRaid') +
      toggleRow('Boss frame', 'showBoss') +
      toggleRow('Nameplates', 'showNameplates') +
      '<div class="mu-ui-row"><span>Target: <b>' + esc(t[0]) + '</b> · ' + state.targetHp + '%</span>' +
      btn('next-target', 'Next target') + btn('set-focus', 'Set focus') + '</div>') +
      section('Buffs & debuffs', 'simulated',
        toggleRow('Buff/debuff row', 'showBuffs') +
        '<p class="mu-ui-note">' + BUFFS.map(function (b) {
          return esc(b[0]) + ' (' + b[1] + ')';
        }).join(' · ') + '</p>') +
      section('Cast bar', 'simulated',
        '<div class="mu-ui-row"><span>Cast a spell to see the cast bar + combat text</span>' +
        btn('cast', 'Cast Golden Slash', 'Golden Slash') + '</div>' +
        toggleRow('Damage / heal numbers', 'combatText') +
        '<div class="mu-ui-row"><span>Preview numbers</span>' +
        btn('combat-preview', 'Show numbers') + '</div>');
  }

  function panelBars() {
    var page = state.barPage;
    var slots = '';
    for (var i = 1; i <= 12; i++) {
      slots += '<button type="button" class="mu-ui-slot" data-act="slot" data-arg="' +
        i + '" aria-label="Action bar ' + page + ' slot ' + i + '">' +
        '<img src="assets/aethervale/items/' + BAGS[(i + page) % BAGS.length] +
        '.webp" alt="" loading="lazy"><small>' + i + '</small></button>';
    }
    var loot = state.loot === 'unrolled'
      ? '<p class="mu-ui-note">Loot ready from your simulated kill.</p>' +
        btn('loot-roll', 'Roll for loot')
      : state.loot
        ? '<p class="mu-ui-note">You won: <b>' + esc(state.loot) + '</b> (simulated).</p>' +
          btn('loot-again', 'Simulate another drop')
        : '<p class="mu-ui-note">Defeat a target (Frames → Cast) or simulate a drop.</p>' +
          btn('loot-again', 'Simulate a drop');
    return section('Action bars & paging', 'shell',
      '<div class="mu-ui-row"><span>Bar page ' + page + ' of 6</span>' +
      btn('bar-prev', '‹ Prev') + btn('bar-next', 'Next ›') + '</div>' +
      '<div class="mu-ui-slots">' + slots + '</div>' +
      toggleRow('Second action bar', 'bar2') +
      toggleRow('Third action bar', 'bar3') +
      '<p class="mu-ui-note">The live hotbar (skills 1–5, potions Q/W/E, Cast, Loot, Auto) stays on the HUD; paging here is the shell layout preview.</p>') +
      section('Bags', 'shell',
        '<div class="mu-ui-slots">' + BAGS.map(function (b, i) {
          return '<button type="button" class="mu-ui-slot" data-act="bag" data-arg="' +
            i + '" aria-label="Bag item ' + esc(b.replace(/_/g, ' ')) + '">' +
            '<img src="assets/aethervale/items/' + b + '.webp" alt="" loading="lazy"></button>';
        }).join('') + '</div>' +
        '<p class="mu-ui-note">Aethervale item art; tap an item for its shell tooltip. Full inventory grid lives on the Character sheet.</p>' +
        btn('open-character', 'Open character & inventory')) +
      section('Loot window', 'simulated', loot);
  }

  function panelHero() {
    var h = hero();
    var spent = Object.keys(state.talents).reduce(function (n, k) {
      return n + state.talents[k];
    }, 0);
    return section('Character', 'live',
      '<p class="mu-ui-note">' + esc(h.name || 'Unnamed Hero') + ' · ' +
      esc(h.race || 'Lorencian') + ' ' + esc(h.cls || 'Dark Knight') + ' · Lv ' +
      (h.level || 1) + ' — shell profile, equipment and inventory.</p>' +
      btn('open-character', 'Open character sheet')) +
      section('Spellbook', 'simulated',
        SPELLS.map(function (s) {
          return itemRow(s[2], s[0], s[1], btn('cast', 'Cast', s[0]));
        }).join('')) +
      section('Talents', 'shell',
        '<p class="mu-ui-note">Points: ' + Math.max(0, state.talentPoints - spent) +
        ' unspent of ' + state.talentPoints + ' (shell preview tree).</p>' +
        TALENTS.map(function (t) {
          var rank = state.talents[t] || 0;
          return '<div class="mu-ui-row"><span>' + t + ' · rank ' + rank + '/3</span>' +
            btn('talent', rank >= 3 ? 'Max' : 'Learn', t) + '</div>';
        }).join('') +
        '<div class="mu-ui-row"><span>Reset talents</span>' +
        btn('talent-reset', 'Reset') + '</div>');
  }

  function panelQuests() {
    return section('Quest log & tracker', 'live',
      '<p class="mu-ui-note">Campaign journal (12 acts, 50 chapters) and the HUD quest tracker are live shell systems.</p>' +
      toggleRow('Quest tracker on HUD', 'trackerOn') +
      '<div class="mu-ui-row">' + btn('open-campaign', 'Open quest log') +
      btn('open-instances', 'Instance finder list') + '</div>') +
      section('World map', 'shell',
        '<div class="mu-ui-zones">' + ZONES.map(function (z) {
          return '<button type="button" class="mu-toggle" data-act="zone" data-arg="' +
            esc(z) + '">' + esc(z) + '</button>';
        }).join('') + '</div>' +
        '<p class="mu-ui-note">Tap a zone to mark it on your shell map. In-world travel stays with the classic engine maps.</p>') +
      section('Minimap tracking', 'shell',
        Object.keys(state.tracking).map(function (k) {
          return '<div class="mu-ui-row"><span>Track ' + k + '</span>' +
            '<button type="button" class="mu-toggle" data-act="track" data-arg="' + k +
            '" aria-pressed="' + !!state.tracking[k] + '">' +
            (state.tracking[k] ? 'On' : 'Off') + '</button></div>';
        }).join(''));
  }

  function panelSocial() {
    return section('Chat channels', 'shell',
      '<div class="mu-ui-zones">' + CHANNELS.map(function (c) {
        return '<button type="button" class="mu-toggle' +
          (state.channel === c ? ' mu-ui-active' : '') + '" data-act="channel" data-arg="' +
          c + '">' + c + '</button>';
      }).join('') + '</div>' +
      '<div class="mu-ui-row"><input id="muUiChat" class="mu-text-input" maxlength="60" ' +
      'placeholder="Message #' + esc(state.channel) + '" aria-label="Channel message">' +
      btn('chat-send', 'Send') + '</div>' +
      '<p class="mu-ui-note">Messages post to the HUD chat frame on this device; realm-wide channels land with the server phase.</p>') +
      section('Guild — Wardens of the Golden Tree', 'simulated',
        GUILD.map(function (m) {
          return '<div class="mu-ui-row"><span><b>' + esc(m[0]) + '</b> <small>' +
            esc(m[1]) + ' · ' + (m[2] ? 'online' : 'offline') + '</small></span>' +
            btn('whisper', 'Whisper', m[0]) + '</div>';
        }).join('')) +
      section('Friends', 'shell',
        state.friends.map(function (f) {
          return '<div class="mu-ui-row"><span>' + esc(f) + '</span>' +
            btn('friend-remove', 'Remove', f) + '</div>';
        }).join('') +
        '<div class="mu-ui-row"><input id="muUiFriend" class="mu-text-input" maxlength="24" ' +
        'placeholder="Friend name" aria-label="Friend name">' +
        btn('friend-add', 'Add friend') + '</div>') +
      section('Group finder (LFG)', 'simulated',
        '<div class="mu-ui-zones">' + ['Tank', 'Healer', 'Damage'].map(function (r) {
          return '<button type="button" class="mu-toggle' +
            (state.lfgRole === r ? ' mu-ui-active' : '') + '" data-act="lfg-role" data-arg="' +
            r + '">' + r + '</button>';
        }).join('') + '</div>' +
        '<div class="mu-ui-row"><span>' + (state.lfgQueued
          ? 'Queued as ' + state.lfgRole + ' — simulated queue, NPC heroes fill the group today.'
          : 'Queue for dungeons, raids, trials and towers.') + '</span>' +
        btn('lfg-queue', state.lfgQueued ? 'Leave queue' : 'Join queue') + '</div>' +
        btn('open-instances', 'Browse 90 instances')) +
      section('PvP', 'simulated',
        '<div class="mu-ui-row"><span>' + (state.pvpQueued
          ? 'Queued for Arena — simulated until the server phase.'
          : 'Arena and battlegrounds arrive with the server phase.') + '</span>' +
        btn('pvp-queue', state.pvpQueued ? 'Leave queue' : 'Queue for Arena') + '</div>');
  }

  function panelWorld() {
    var achPoints = ACHIEVEMENTS.reduce(function (n, a) {
      return n + (state.achievements[a[0]] ? a[2] : 0);
    }, 0);
    return section('Professions', 'live',
      '<p class="mu-ui-note">18 professions with skill 1–720 in the shell journal.</p>' +
      btn('open-professions', 'Open professions')) +
      section('Achievements · ' + achPoints + ' pts', 'shell',
        ACHIEVEMENTS.map(function (a) {
          var done = !!state.achievements[a[0]];
          return '<div class="mu-ui-row"><span><b>' + a[0] + '</b> <small>' + a[1] +
            ' · ' + a[2] + ' pts</small></span>' +
            btn('achievement', done ? 'Earned ✓' : 'Claim', a[0]) + '</div>';
        }).join('')) +
      section('Collections — mounts & pets', 'shell',
        '<h4 class="mu-ui-sub">Mounts</h4>' + MOUNTS.map(function (m) {
          return itemRow(m[1], m[0], state.favorites[m[0]] ? 'Favorite mount' : 'Mount',
            btn('favorite', state.favorites[m[0]] ? '★ Favorite' : '☆ Favorite', m[0]));
        }).join('') +
        '<h4 class="mu-ui-sub">Pets</h4>' + PETS.map(function (m) {
          return itemRow(m[1], m[0], state.favorites[m[0]] ? 'Favorite pet' : 'Pet',
            btn('favorite', state.favorites[m[0]] ? '★ Favorite' : '☆ Favorite', m[0]));
        }).join('')) +
      section('Calendar', 'shell',
        EVENTS.map(function (e) {
          return '<div class="mu-ui-row"><span><b>' + e[0] + '</b> <small>' + e[1] +
            '</small></span>' + btn('rsvp', state.rsvp[e[0]] ? 'Going ✓' : 'RSVP', e[0]) +
            '</div>';
        }).join('')) +
      section('Mail', 'simulated',
        MAIL.map(function (m, i) {
          var read = state.mailRead[i], claimed = state.mailClaimed[i];
          return '<div class="mu-ui-row"><span><b>' + esc(m[0]) + '</b> <small>' +
            esc(m[1]) + (m[2] ? ' · ' + zen(m[2]) : '') + (read ? ' · read' : ' · unread') +
            '</small></span>' +
            (m[2] && !claimed ? btn('mail-claim', 'Claim ' + zen(m[2]), i)
              : btn('mail-read', read ? 'Read ✓' : 'Read', i)) + '</div>';
        }).join('')) +
      section('Auction house', 'simulated',
        '<p class="mu-ui-note">Your Zen: <b>' + zen(state.gold) + '</b> (shell purse).</p>' +
        AUCTION.map(function (a, i) {
          var bid = state.bids[i];
          return itemRow(a[1], a[0], 'Current bid ' + zen(bid || a[2]) +
            (bid ? ' · you lead' : ''),
            btn('auction-bid', 'Bid ' + zen((bid || a[2]) + 250), i));
        }).join('')) +
      section('Bank', 'shell',
        '<p class="mu-ui-note">Purse ' + zen(state.gold) + ' · Bank ' + zen(state.bankGold) + '</p>' +
        '<div class="mu-ui-row">' + btn('bank-deposit', 'Deposit 1,000') +
        btn('bank-withdraw', 'Withdraw 1,000') + '</div>') +
      section('Vendor — Master Smith Corvin', 'simulated',
        VENDOR.map(function (v, i) {
          return itemRow(v[1], v[0], zen(v[2]) +
            (state.vendorBought[i] ? ' · bought ×' + state.vendorBought[i] : ''),
            btn('vendor-buy', 'Buy', i));
        }).join('') +
        '<div class="mu-ui-row"><span>Sell junk from bags</span>' +
        btn('vendor-sell', 'Sell junk (+450 Zen)') + '</div>');
  }

  function panelEncounter() {
    return section('Encounter journal', 'shell',
      BOSSES.map(function (b) {
        return itemRow('assets/aethervale/bosses/' + b[1] + '.webp', b[0], b[2],
          btn('boss-frame', 'Show boss frame', b[0]));
      }).join('') +
      '<p class="mu-ui-note">Aethervale boss presentation art; abilities are shell journal notes until encounters are live in-world.</p>' +
      '<div class="mu-ui-row">' + btn('open-instances', 'Instances roster') +
      btn('open-bestiary', 'Guide & Bestiary') + '</div>') +
      section('Combat text', 'simulated',
        toggleRow('Damage / heal numbers', 'combatText') +
        '<div class="mu-ui-row"><span>Preview a hit and a heal</span>' +
        btn('combat-preview', 'Show numbers') + '</div>');
  }

  function panelSystem() {
    return section('Options', 'live',
      '<p class="mu-ui-note">Sound, music, controller, patcher, cache, repair and saves.</p>' +
      btn('open-options', 'Open options')) +
      section('Keybinds', 'shell',
        KEYBINDS.map(function (k) {
          var bound = state.keybinds[k[0]] || k[1];
          return '<div class="mu-ui-row"><span>' + k[0] + '</span>' +
            btn('keybind', bound, k[0]) + '</div>';
        }).join('') +
        '<p class="mu-ui-note">Tap a binding, then press a key. Shell bindings; engine keys stay classic.</p>') +
      section('Macros', 'shell',
        (state.macros.length ? state.macros.map(function (m, i) {
          return '<div class="mu-ui-row"><span><b>' + esc(m.name) + '</b> <small>' +
            esc(m.body) + '</small></span>' + btn('macro-run', 'Run', i) +
            btn('macro-delete', 'Delete', i) + '</div>';
        }).join('') : '<p class="mu-ui-note">No macros yet. Example: /cast Golden Slash</p>') +
        '<div class="mu-ui-row"><input id="muUiMacroName" class="mu-text-input" maxlength="24" placeholder="Macro name" aria-label="Macro name">' +
        '<input id="muUiMacroBody" class="mu-text-input" maxlength="80" placeholder="/cast Golden Slash" aria-label="Macro body">' +
        btn('macro-create', 'Create') + '</div>') +
      section('Edit mode — HUD layout', 'shell',
        '<div class="mu-ui-zones">' + ['classic', 'compact', 'minimal'].map(function (l) {
          return '<button type="button" class="mu-toggle' +
            (state.layout === l ? ' mu-ui-active' : '') + '" data-act="layout" data-arg="' +
            l + '">' + l[0].toUpperCase() + l.slice(1) + '</button>';
        }).join('') + '</div>' +
        '<div class="mu-ui-row"><span>HUD scale ' + state.hudScale + '%</span>' +
        '<input type="range" id="muUiHudScale" min="80" max="120" step="5" value="' +
        state.hudScale + '" aria-label="HUD scale"></div>' +
        toggleRow('Target frame', 'showTarget') +
        toggleRow('Focus frame', 'showFocus') +
        toggleRow('Raid frames', 'showRaid') +
        toggleRow('Nameplates', 'showNameplates') +
        toggleRow('Quest tracker', 'trackerOn') +
        '<p class="mu-ui-note">Layout applies to the in-world HUD immediately and is saved on this device.</p>');
  }

  var PANELS = {
    frames: panelFrames, bars: panelBars, hero: panelHero,
    quests: panelQuests, social: panelSocial, world: panelWorld,
    encounter: panelEncounter, system: panelSystem
  };

  function renderPanel() {
    var nav = document.getElementById('muInterfaceNav');
    var panel = document.getElementById('muInterfacePanel');
    if (!nav || !panel) return;
    nav.innerHTML = CATS.map(function (c) {
      return '<button type="button" class="mu-toggle' +
        (state.cat === c[0] ? ' mu-ui-active' : '') + '" data-act="cat" data-arg="' +
        c[0] + '" aria-pressed="' + (state.cat === c[0]) + '">' + c[1] + '</button>';
    }).join('');
    panel.innerHTML = (PANELS[state.cat] || panelFrames)();
    var scale = document.getElementById('muUiHudScale');
    if (scale) scale.addEventListener('input', function () {
      state.hudScale = parseInt(scale.value, 10) || 100;
      save(); renderFrames();
    });
  }

  function openOther(id) {
    // Close the interface first: screens share one z-index, so opening
    // another panel underneath would hide it.
    var scr = document.getElementById('muInterfaceScreen');
    if (scr) { scr.classList.remove('open'); scr.setAttribute('aria-hidden', 'true'); }
    if (id === 'muCharacterScreen' && window.muRenderCharacter) {
      window.muRenderCharacter();
    }
    if (window.muOpenScreen) window.muOpenScreen(id);
  }

  var rebinding = null;
  document.addEventListener('keydown', function (e) {
    if (!rebinding) return;
    e.preventDefault();
    state.keybinds[rebinding] = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    toast(rebinding + ' bound to ' + state.keybinds[rebinding] + ' (shell)');
    rebinding = null;
    save(); renderPanel();
  });

  function onAction(act, arg, el) {
    switch (act) {
      case 'cat': state.cat = arg; break;
      case 'toggle': state[arg] = !state[arg]; renderFrames(); break;
      case 'next-target':
        state.targetIdx = (state.targetIdx + 1) % TARGETS.length;
        state.targetHp = 82; renderFrames();
        toast('Target: ' + TARGETS[state.targetIdx][0] + ' (simulated)');
        break;
      case 'set-focus': state.showFocus = true; renderFrames();
        toast('Focus set (simulated frame)'); break;
      case 'cast': simulateCast(arg || 'Golden Slash');
        toast('Casting ' + (arg || 'Golden Slash') + ' (simulated)'); return;
      case 'combat-preview':
        combatNumber('-1,248', 'damage');
        setTimeout(function () { combatNumber('+860', 'heal'); }, 250);
        toast('Combat text preview' + (state.combatText ? '' : ' — enable damage numbers first'));
        return;
      case 'bar-prev': state.barPage = state.barPage <= 1 ? 6 : state.barPage - 1; break;
      case 'bar-next': state.barPage = state.barPage >= 6 ? 1 : state.barPage + 1; break;
      case 'slot': toast('Bar ' + state.barPage + ' slot ' + arg + ' (shell layout)'); return;
      case 'bag': toast(BAGS[arg].replace(/_/g, ' ') + ' — shell bag item'); return;
      case 'loot-roll': {
        var drops = ['Sword of the Golden Tree', 'Ashveil Helm', 'Arcane Essence ×5',
          'Bastion Kite Shield'];
        state.loot = drops[Math.floor(Math.random() * drops.length)];
        toast('Loot won: ' + state.loot + ' (simulated)');
        break;
      }
      case 'loot-again': state.loot = 'unrolled'; break;
      case 'open-character': openOther('muCharacterScreen'); return;
      case 'open-campaign': openOther('muCampaignScreen'); return;
      case 'open-instances': openOther('muInstancesScreen'); return;
      case 'open-professions': openOther('muProfessionsScreen'); return;
      case 'open-options': openOther('muOptionsScreen'); return;
      case 'open-bestiary': {
        var scr2 = document.getElementById('muInterfaceScreen');
        if (scr2) { scr2.classList.remove('open'); scr2.setAttribute('aria-hidden', 'true'); }
        if (window.muOpenInfoModal) window.muOpenInfoModal();
        var tab = document.querySelector('.mu-tab-btn[data-tab="tabBestiary"]');
        if (tab) tab.click();
        return;
      }
      case 'talent': {
        var spent = Object.keys(state.talents).reduce(function (n, k) {
          return n + state.talents[k];
        }, 0);
        if ((state.talents[arg] || 0) >= 3) { toast(arg + ' is at max rank'); return; }
        if (spent >= state.talentPoints) { toast('No talent points left — reset to respec'); return; }
        state.talents[arg] = (state.talents[arg] || 0) + 1;
        toast(arg + ' rank ' + state.talents[arg] + ' (shell)');
        break;
      }
      case 'talent-reset': state.talents = {}; toast('Talents reset (shell)'); break;
      case 'zone': toast(arg + ' marked on your shell map'); return;
      case 'track': state.tracking[arg] = !state.tracking[arg]; break;
      case 'channel': state.channel = arg; break;
      case 'chat-send': {
        var input = document.getElementById('muUiChat');
        var text = input ? input.value.trim().slice(0, 60) : '';
        if (!text) { toast('Type a message first'); return; }
        var log = document.getElementById('muChatLog');
        if (log) {
          var p = document.createElement('p');
          var b = document.createElement('b');
          b.textContent = '[' + state.channel + '] ' + (hero().name || 'You');
          p.appendChild(b);
          p.appendChild(document.createTextNode(' ' + text));
          log.appendChild(p);
          while (log.children.length > 30) log.removeChild(log.firstChild);
        }
        toast('Posted to #' + state.channel + ' (this device)');
        break;
      }
      case 'whisper': toast('Whisper to ' + arg + ' opens with the server phase (simulated)'); return;
      case 'friend-add': {
        var fi = document.getElementById('muUiFriend');
        var name = fi ? fi.value.trim().slice(0, 24) : '';
        if (!name) { toast('Type a friend name first'); return; }
        if (state.friends.indexOf(name) === -1) state.friends.push(name);
        toast(name + ' added to friends (shell)');
        break;
      }
      case 'friend-remove':
        state.friends = state.friends.filter(function (f) { return f !== arg; });
        toast(arg + ' removed from friends');
        break;
      case 'lfg-role': state.lfgRole = arg; break;
      case 'lfg-queue':
        state.lfgQueued = !state.lfgQueued;
        toast(state.lfgQueued ? 'Queued as ' + state.lfgRole + ' (simulated)'
          : 'Left the group finder queue');
        break;
      case 'pvp-queue':
        state.pvpQueued = !state.pvpQueued;
        toast(state.pvpQueued ? 'Queued for Arena (simulated)' : 'Left the PvP queue');
        break;
      case 'achievement':
        if (state.achievements[arg]) { toast(arg + ' already earned'); return; }
        state.achievements[arg] = true;
        toast('Achievement earned: ' + arg);
        break;
      case 'favorite':
        state.favorites[arg] = !state.favorites[arg];
        toast(arg + (state.favorites[arg] ? ' favorited' : ' unfavorited'));
        break;
      case 'rsvp':
        state.rsvp[arg] = !state.rsvp[arg];
        toast(arg + (state.rsvp[arg] ? ' — you are going' : ' — RSVP removed'));
        break;
      case 'mail-read': state.mailRead[arg] = true; toast('Mail read (simulated)'); break;
      case 'mail-claim':
        state.mailRead[arg] = true; state.mailClaimed[arg] = true;
        state.gold += MAIL[arg][2];
        toast('Claimed ' + zen(MAIL[arg][2]) + ' (simulated mail)');
        break;
      case 'auction-bid': {
        var cur = state.bids[arg] || AUCTION[arg][2];
        var next = cur + 250;
        if (state.gold < next) { toast('Not enough Zen in your shell purse'); return; }
        state.bids[arg] = next;
        toast('Bid ' + zen(next) + ' on ' + AUCTION[arg][0] + ' (simulated)');
        break;
      }
      case 'bank-deposit':
        if (state.gold < 1000) { toast('Not enough Zen to deposit'); return; }
        state.gold -= 1000; state.bankGold += 1000; toast('Deposited 1,000 Zen (shell bank)');
        break;
      case 'bank-withdraw':
        if (state.bankGold < 1000) { toast('Bank balance too low'); return; }
        state.bankGold -= 1000; state.gold += 1000; toast('Withdrew 1,000 Zen (shell bank)');
        break;
      case 'vendor-buy': {
        var price = VENDOR[arg][2];
        if (state.gold < price) { toast('Not enough Zen'); return; }
        state.gold -= price;
        state.vendorBought[arg] = (state.vendorBought[arg] || 0) + 1;
        toast('Bought ' + VENDOR[arg][0] + ' for ' + zen(price) + ' (simulated vendor)');
        break;
      }
      case 'vendor-sell': state.gold += 450; toast('Sold junk for 450 Zen (simulated)'); break;
      case 'boss-frame':
        state.showBoss = true; renderFrames();
        toast(arg + ' boss frame shown on HUD (simulated)');
        break;
      case 'keybind':
        rebinding = arg;
        if (el) el.textContent = 'Press a key…';
        toast('Press a key to bind ' + arg);
        return;
      case 'macro-create': {
        var mn = document.getElementById('muUiMacroName');
        var mb = document.getElementById('muUiMacroBody');
        var mname = mn ? mn.value.trim().slice(0, 24) : '';
        var mbody = mb ? mb.value.trim().slice(0, 80) : '';
        if (!mname || !mbody) { toast('Give the macro a name and a body'); return; }
        state.macros.push({ name: mname, body: mbody });
        toast('Macro "' + mname + '" created (shell)');
        break;
      }
      case 'macro-run': {
        var macro = state.macros[arg];
        if (!macro) return;
        var m = /\/cast\s+(.+)/i.exec(macro.body);
        if (m) simulateCast(m[1].trim());
        toast('Macro "' + macro.name + '": ' + macro.body);
        return;
      }
      case 'macro-delete':
        state.macros.splice(arg, 1);
        toast('Macro deleted');
        break;
      case 'layout':
        state.layout = arg; renderFrames();
        toast('HUD layout: ' + arg + ' (saved on this device)');
        break;
      default: return;
    }
    save();
    renderPanel();
  }

  var screen = document.getElementById('muInterfaceScreen');
  if (screen) {
    screen.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      onAction(el.getAttribute('data-act'), el.getAttribute('data-arg'), el);
    });
  }
  var selBtn = document.getElementById('muSelInterface');
  if (selBtn) selBtn.addEventListener('click', function () {
    renderPanel();
    openOther('muInterfaceScreen');
  });
  // Drawer / menu-icon buttons use data-hud (bound by shell_screens);
  // refresh the panel each time it opens.
  document.querySelectorAll('[data-hud="muInterfaceScreen"]').forEach(function (b) {
    b.addEventListener('click', renderPanel);
  });

  // Cast bar + combat text live on <body> so panel previews are visible
  // before entering the world (the HUD itself only shows in-world).
  ['muCastBar', 'muCombatText'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && el.parentNode !== document.body) document.body.appendChild(el);
  });
  renderFrames();
  renderPanel();
  window.muInterface = { renderPanel: renderPanel, renderFrames: renderFrames,
    simulateCast: simulateCast };
})();
