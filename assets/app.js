/**
 * ============================================================================
 * Solo Classic - Aetherfall: Ring of the Fallen God - Web Application Controller & Client Bridge
 * ============================================================================
 */

const BUILD_VERSION = window.BUILD_VERSION = 'aether118';

// ── 1. Virtual Touch Controls & On-Screen Keyboard ──────────────────────────

window.muInstallKeys = function () {
  var btn = document.getElementById('muKeyBtn');
  var pad = document.getElementById('muKeys');
  if (!btn || !pad || btn._mu) return;
  btn._mu = 1;
  var held = {};

  function send(down, vk, ch) {
    if (typeof Module !== 'undefined' && Module._mu_key)
      Module._mu_key(down ? 1 : 0, vk | 0, down ? (ch | 0) : 0);
  }

  function stop(ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }

  btn.addEventListener('pointerdown', function (ev) {
    stop(ev);
    var open = pad.classList.toggle('on');
    btn.classList.toggle('on', open);
  });

  pad.addEventListener('pointerdown', function (ev) {
    var key = ev.target.closest('button');
    if (!key) return;
    stop(ev);
    if (key.getAttribute('data-lock')) {
      var vk = key.getAttribute('data-lock') | 0;
      var on = !key.classList.contains('lit');
      key.classList.toggle('lit', on);
      send(on, vk, 0);
      return;
    }
    var vk = key.getAttribute('data-vk') | 0;
    var ch = key.getAttribute('data-ch');
    ch = ch == null ? 0 : (ch | 0);
    if (ch >= 97 && ch <= 122 && pad.querySelector('[data-lock="16"].lit')) ch -= 32;
    send(1, vk, ch);
    var rep = 0;
    if (ch) {
      rep = setTimeout(function tick() {
        var h = held[ev.pointerId];
        if (!h) return;
        send(1, vk, ch);
        h.timer = setTimeout(tick, 45);
      }, 420);
    }
    held[ev.pointerId] = { vk: vk, timer: rep };
    key.setPointerCapture(ev.pointerId);
  });

  function release(ev) {
    var h = held[ev.pointerId];
    if (!h) return;
    clearTimeout(h.timer);
    send(0, h.vk, 0);
    delete held[ev.pointerId];
  }

  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);

  window.addEventListener('blur', function () {
    Object.keys(held).forEach(function (id) {
      clearTimeout(held[id].timer);
      send(0, held[id].vk, 0);
    });
    held = {};
  });
};

window.muInstallTouch = function () {
  var stick = document.getElementById('muStick');
  var knob = document.getElementById('muStickKnob');
  var rbtn = document.getElementById('muRBtn');
  if (!stick || stick._mu) return;
  stick._mu = 1;
  var radius = 40;
  var lastX = 0, lastY = 0, timer = 0, pid = -1;

  function stickSend() {
    if (typeof Module !== 'undefined' && Module._mu_stick)
      Module._mu_stick(lastX | 0, lastY | 0);
  }

  function place(ev) {
    var box = stick.getBoundingClientRect();
    var dx = ev.clientX - (box.left + box.width / 2);
    var dy = ev.clientY - (box.top + box.height / 2);
    var len = Math.sqrt(dx * dx + dy * dy);
    var kx = 0, ky = 0;
    lastX = 0;
    lastY = 0;
    if (len > 8) {
      var clamped = Math.min(len, radius);
      var s = clamped / len;
      kx = dx * s;
      ky = dy * s;
      lastX = Math.round((dx / len) * (clamped / radius) * 100);
      lastY = Math.round((dy / len) * (clamped / radius) * 100);
    }
    knob.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
    stickSend();
  }

  function arm() {
    if (timer) return;
    timer = setInterval(stickSend, 40);
  }

  function disarm() {
    lastX = 0;
    lastY = 0;
    knob.style.transform = '';
    stickSend();
    if (timer) { clearInterval(timer); timer = 0; }
    pid = -1;
  }

  stick.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    pid = ev.pointerId;
    place(ev);
    arm();
    try { stick.setPointerCapture(ev.pointerId); } catch (e) { }
  });

  stick.addEventListener('pointermove', function (ev) {
    if (ev.pointerId !== pid) return;
    ev.preventDefault();
    place(ev);
  });

  stick.addEventListener('pointerup', function (ev) {
    if (ev.pointerId !== pid) return;
    ev.preventDefault();
    disarm();
  });

  stick.addEventListener('pointercancel', disarm);

  if (rbtn && !rbtn._mu) {
    rbtn._mu = 1;
    var rpid = -1;

    function rsend(down) {
      if (typeof Module !== 'undefined' && Module._mu_rbutton)
        Module._mu_rbutton(down ? 1 : 0);
    }

    rbtn.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      rpid = ev.pointerId;
      rbtn.classList.add('on');
      rsend(1);
      try { rbtn.setPointerCapture(ev.pointerId); } catch (e) { }
    });

    function rlift(ev) {
      if (ev && ev.pointerId !== rpid) return;
      rbtn.classList.remove('on');
      rsend(0);
      rpid = -1;
    }

    rbtn.addEventListener('pointerup', rlift);
    rbtn.addEventListener('pointercancel', rlift);
  }

  window.addEventListener('blur', function () {
    disarm();
    if (rbtn) {
      rbtn.classList.remove('on');
      if (typeof Module !== 'undefined' && Module._mu_rbutton) Module._mu_rbutton(0);
    }
  });
};

// ── 2. PS5 DualSense / Gamepad Support ────────────────────────────────────
// Standard mapping (DualSense over Bluetooth on iPhone included): left
// stick walks, right stick moves the cursor, R2/R1 holds the right button,
// Cross holds the left button, Circle/Create are Esc, Options is Enter,
// Square/Triangle/L2 are Q/W/E potions, L1 picks up, L3/R3 minimap/warp.
// On the title screen and in the guide, D-pad + Cross/Circle drive menus.

window.muInstallPad = function () {
  if (window._muPad) return;
  window._muPad = 1;
  var cursor = { x: 320, y: 240 };
  var latched = {};
  var stickOn = 0, rDown = 0, lDown = 0, seen = 0;
  var navPrev = {}, padName = '';

  function call(name, args) {
    var fn = (typeof Module !== 'undefined') ? Module[name] : null;
    if (fn) fn.apply(null, args);
  }

  function setKey(name, down, vk, ch) {
    if (down && !latched[name]) { latched[name] = vk; call('_mu_key', [1, vk, ch || 0]); }
    if (!down && latched[name]) { var vk0 = latched[name]; latched[name] = 0; call('_mu_key', [0, vk0, 0]); }
  }

  function releaseAll() {
    if (stickOn) { stickOn = 0; call('_mu_stick', [0, 0]); }
    if (rDown) { rDown = 0; call('_mu_rbutton', [0]); }
    if (lDown) { lDown = 0; call('_mu_lbutton', [0]); }
    Object.keys(latched).forEach(function (name) { setKey(name, 0, 0, 0); });
  }

  function pressed(pad, i) {
    var b = pad.buttons && pad.buttons[i];
    return !!(b && (b.pressed || b.value > 0.45));
  }

  function axis(pad, i) {
    var v = (pad.axes && pad.axes[i]) || 0;
    return Math.abs(v) < 0.18 ? 0 : v;
  }

  // Friendly name: DualSense reports as "Wireless Controller" / vendor 054c.
  function friendlyName(pad) {
    var id = (pad && pad.id) || '';
    if (/dualsense|wireless controller|054c|0ce6|playstation/i.test(id)) return 'DualSense';
    return id.replace(/\s*\(.*\)\s*$/, '').slice(0, 28) || 'Controller';
  }

  function showPad(pad) {
    var name = pad ? friendlyName(pad) : '';
    if (name === padName) return;
    padName = name;
    var badge = document.getElementById('muPadBadge');
    var badgeText = document.getElementById('muPadBadgeText');
    var title = document.getElementById('muPadTitle');
    var titleText = document.getElementById('muPadTitleText');
    if (badge) badge.hidden = !pad;
    if (badgeText && pad) badgeText.textContent = name;
    if (title) title.classList.toggle('connected', !!pad);
    if (titleText) titleText.textContent = pad
      ? name + ' connected'
      : 'PS5 ready — press any button';
    if (pad && window.muShowToast) window.muShowToast(name + ' connected');
  }

  window.addEventListener('gamepadconnected', function (e) { showPad(e.gamepad); });
  window.addEventListener('gamepaddisconnected', function () { showPad(null); releaseAll(); });

  // Shell menus (title screen / guide) take the pad instead of the game:
  // D-pad or left stick moves focus, Cross activates, Circle closes.
  function menuItems() {
    var screen = document.querySelector('.mu-screen.open');
    if (screen) {
      return Array.prototype.slice.call(screen.querySelectorAll('button:not([disabled])')).filter(function (el) { return el.getClientRects().length; });
    }
    var home = document.getElementById('muHomeScreen');
    if (home && !home.classList.contains('hidden')) {
      return Array.prototype.slice.call(home.querySelectorAll('button:not([disabled]), a[href^="#"]')).filter(function (el) { return el.getClientRects().length; });
    }
    var drawer = document.getElementById('muHudDrawer');
    if (drawer && drawer.classList.contains('open')) {
      return Array.prototype.slice.call(drawer.querySelectorAll('button:not([disabled])'));
    }
    var modal = document.getElementById('muInfoModal');
    if (modal && modal.classList.contains('open')) {
      return Array.prototype.slice.call(modal.querySelectorAll('.mu-tab-btn, .mu-modal-close, #muModalCloseFooter'));
    }
    var pre = document.getElementById('muPreloader');
    if (pre && pre.style.display !== 'none' && !pre.classList.contains('fade-out')) {
      return Array.prototype.slice.call(pre.querySelectorAll('.mu-title-back, .mu-menu-plate, .mu-first-load a')).filter(function (el) { return el.getClientRects().length; });
    }
    return null;
  }

  function edge(name, down) {
    var was = !!navPrev[name];
    navPrev[name] = down ? 1 : 0;
    return down && !was;
  }

  function readMenu(pad, items) {
    releaseAll();
    var lx = axis(pad, 0), ly = axis(pad, 1);
    var next = edge('navNext', pressed(pad, 13) || pressed(pad, 15) || ly > 0.55 || lx > 0.55);
    var prev = edge('navPrev', pressed(pad, 12) || pressed(pad, 14) || ly < -0.55 || lx < -0.55);
    var confirm = edge('navCross', pressed(pad, 0));
    var back = edge('navCircle', pressed(pad, 1));
    if (!items.length) return;
    var idx = items.indexOf(document.activeElement);
    if (next || prev || confirm) {
      if (idx < 0) idx = 0;
      else if (next) idx = (idx + 1) % items.length;
      else if (prev) idx = (idx - 1 + items.length) % items.length;
      items[idx].focus({ preventScroll: true });
      if (confirm) items[idx].click();
    }
    if (back) {
      if (window.muCloseTopScreen && window.muCloseTopScreen()) return;
      var modal = document.getElementById('muInfoModal');
      if (modal && modal.classList.contains('open') && window.muCloseInfoModal) window.muCloseInfoModal();
    }
  }

  window.muReadPad = function (pad) {
    if (!pad || !pad.connected) { if (seen) { releaseAll(); showPad(null); } seen = 0; return; }
    seen = 1;
    showPad(pad);
    var items = menuItems();
    if (items) { readMenu(pad, items); return; }
    navPrev = {};
    var lx = axis(pad, 0), ly = axis(pad, 1);
    if (lx || ly) { stickOn = 1; call('_mu_stick', [Math.round(lx * 100), Math.round(ly * 100)]); }
    else if (stickOn) { stickOn = 0; call('_mu_stick', [0, 0]); }
    var rx = axis(pad, 2), ry = axis(pad, 3);
    if (!stickOn && (rx || ry)) {
      cursor.x = Math.max(0, Math.min(639, cursor.x + rx * 14));
      cursor.y = Math.max(0, Math.min(479, cursor.y + ry * 14));
      call('_mu_cursor', [cursor.x | 0, cursor.y | 0]);
    }
    // DualSense standard mapping: R2/R1 cast, Cross holds left button.
    var attack = pressed(pad, 7) || pressed(pad, 5);
    if (attack !== !!rDown) { rDown = attack ? 1 : 0; call('_mu_rbutton', [rDown]); }
    var south = pressed(pad, 0);
    if (!stickOn && south !== !!lDown) { lDown = south ? 1 : 0; call('_mu_lbutton', [lDown]); }
    if (stickOn && lDown) { lDown = 0; call('_mu_lbutton', [0]); }
    setKey('up', pressed(pad, 12), 38, 0);
    setKey('down', pressed(pad, 13), 40, 0);
    setKey('left', pressed(pad, 14), 37, 0);
    setKey('right', pressed(pad, 15), 39, 0);
    setKey('b', pressed(pad, 1), 27, 0);          // Circle = Esc
    setKey('back', pressed(pad, 8), 27, 0);       // Create = Esc
    setKey('start', pressed(pad, 9), 13, 13);     // Options = Enter
    // Verified client hotkeys (see guide): Q/W/E potions, Space pickup,
    // Tab minimap, M warp menu.
    setKey('square', pressed(pad, 2), 81, 113);   // Square = Q health potion
    setKey('triangle', pressed(pad, 3), 87, 119); // Triangle = W mana potion
    setKey('l2', pressed(pad, 6), 69, 101);       // L2 = E stamina potion
    setKey('l1', pressed(pad, 4), 32, 32);        // L1 = Space pick up
    setKey('l3', pressed(pad, 10), 9, 0);         // L3 = Tab minimap
    setKey('r3', pressed(pad, 11), 77, 109);      // R3 = M warp menu
  };

  function tick() {
    var pad = null;
    var list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].connected) { pad = list[i]; break; }
    }
    window.muReadPad(pad);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
};

// ── 3. WebAudio Management ──────────────────────────────────────────────────

window.muInstallAudio = function () {
  if (window._muAudio) return;
  window._muAudio = 1;
  var canvas = document.getElementById('canvas');

  function sync() {
    // Engine sound effects are audible ONLY in the world. On the title /
    // loading screens the classic bundle's login sounds used to leak
    // through (e.g. a burst of effects when tapping Refresh) over the
    // title theme; the title theme is the only sound there.
    var inWorld = document.body.classList.contains('mu-in-world');
    var on = inWorld && document.visibilityState === 'visible' &&
      document.hasFocus() && !window.__muMuted;
    if (typeof Module !== 'undefined' && Module._mu_audible)
      Module._mu_audible(on ? 1 : 0);
    if (document.visibilityState === 'hidden' && window.soloBridge && window.soloBridge.saveNow) {
      window.soloBridge.saveNow();
    }
  }

  window.muSyncEngineAudio = sync;
  function resume() {
    // Taps on shell screens (Refresh, Enter World, menus) must not wake
    // the engine's audio device — only in-world taps do.
    if (!document.body.classList.contains('mu-in-world')) { sync(); return; }
    if (canvas) canvas.focus({ preventScroll: true });
    sync();
    var list = window.miniaudio && window.miniaudio.devices;
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      var device = list[i];
      if (device && device.webaudio && device.webaudio.resume)
        device.webaudio.resume();
    }
  }

  document.addEventListener('mousedown', function (ev) {
    var t = ev.target && ev.target.closest && ev.target.closest('#muKeys, #muStick, #muKeyBtn, #muRBtn');
    if (!t) return;
    ev.preventDefault();
    if (canvas) canvas.focus({ preventScroll: true });
  }, true);

  document.addEventListener('pointerdown', resume, true);
  window.addEventListener('blur', sync);
  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
};

// ── 4. Zero-Network In-Memory Bridge to GameServer Web Worker ───────────────

(function () {
  var worker = null;
  var workerReady = false;
  var currentRealm = 0;
  var pendingConnectRealm = null;
  var incomingQueue = [];
  var quitSaveWaiters = [];
  var isDesktopApp = !!(typeof window !== 'undefined' && window.muDesktop && window.muDesktop.isDesktop);

  function getSaveKey(realm) {
    return 'mu_solo_realm_' + (realm !== undefined ? realm : currentRealm) + '_vault';
  }

  function loadSavedContainer(realm) {
    try {
      const raw = localStorage.getItem(getSaveKey(realm));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      console.error('[SoloBridge] Failed to load save container:', e);
    }
    return null;
  }

  async function loadSavedContainerAsync(realm) {
    if (isDesktopApp && window.muDesktop.loadRealmSave) {
      try {
        const diskSave = await window.muDesktop.loadRealmSave(realm);
        if (diskSave && typeof diskSave === 'object') {
          return diskSave;
        }
      } catch (e) {
        console.error('[SoloBridge] Failed to load desktop save:', e);
      }
      // Migrate legacy localStorage save if present
      const legacy = loadSavedContainer(realm);
      if (legacy && window.muDesktop.saveRealmSave) {
        try {
          await window.muDesktop.saveRealmSave(realm, legacy);
        } catch (_migErr) {}
      }
      return legacy;
    }
    return loadSavedContainer(realm);
  }

  async function persistSaveContainer(realm, container) {
    if (!container || typeof container !== 'object') return;
    if (isDesktopApp && window.muDesktop.saveRealmSave) {
      const res = await window.muDesktop.saveRealmSave(realm, container);
      if (!res || !res.ok) {
        throw new Error((res && res.error) || 'Desktop disk write failed');
      }
      return;
    }
    localStorage.setItem(getSaveKey(realm), JSON.stringify(container));
  }

  function deliverPacketToClient(bytes) {
    // Shell automation/HUD reads plain server packets (char list, vitals,
    // chat) before they enter the client. Copy: bytes may be reused.
    if (window.muOnPacket) { try { window.muOnPacket(new Uint8Array(bytes)); } catch (e) {} }
    var heap = null;
    try {
      heap = (typeof window !== 'undefined' && window.HEAPU8) || (typeof Module !== 'undefined' && Module.HEAPU8);
    } catch (e) { }
    if (typeof Module !== 'undefined' && Module._mu_net_push_packet && Module._mu_net_get_push_buffer && heap) {
      const ptr = Module._mu_net_get_push_buffer();
      heap.set(bytes, ptr);
      Module._mu_net_push_packet(bytes.length);
    } else {
      incomingQueue.push(bytes);
    }
  }

  function initServerWorker(difficulty) {
    if (difficulty === undefined) difficulty = 0;
    if (worker) return;
    currentRealm = difficulty;
    console.log('[SoloBridge] Initializing Server Web Worker for difficulty realm:', difficulty);
    const tracePackets = new URLSearchParams(window.location.search).get('debugPackets') === '1';
    worker = new Worker(`assets/server_worker.js?v=patch2${tracePackets ? '&debugPackets=1' : ''}`);

    worker.onmessage = function (e) {
      const msg = e.data;
      if (!msg) return;

      if (msg.type === 'LOG') {
        console.log(`%c[SoloServer] ${msg.message}`, `color: ${msg.color || '#60a5fa'}`);
      } else if (msg.type === 'SERVER_READY') {
        console.log('[SoloBridge] Solo GameServer is READY! Monsters:', msg.monsters, 'Realm:', msg.difficulty);
        workerReady = true;
        if (window.muUpdateRealmBadge) {
          window.muUpdateRealmBadge(msg.difficulty !== undefined ? msg.difficulty : currentRealm);
        }
        if (pendingConnectRealm !== null) {
          const r = pendingConnectRealm;
          pendingConnectRealm = null;
          window.soloBridge.connect(r);
        }
      } else if (msg.type === 'PACKET_FROM_SERVER') {
        deliverPacketToClient(msg.data instanceof Uint8Array ? msg.data : new Uint8Array(msg.data));
      } else if (msg.type === 'AUTO_SAVE_DATA') {
        if (msg.saves) {
          persistSaveContainer(currentRealm, msg.saves).then(function () {
            console.log(`[SoloBridge] Auto-saved vault for realm ${currentRealm}`);
            if (msg.manual && window.muShowToast) {
              window.muShowToast("Game saved successfully!");
            }
          }).catch(function (err) {
            console.error('[SoloBridge] Failed to save vault:', err);
            if (window.muShowToast) window.muShowToast("Failed to save: " + err.message);
          });
        }
      } else if (msg.type === 'SAVE_NOW_COMPLETE') {
        var saveTargetRealm = msg.realm !== undefined ? msg.realm : currentRealm;
        var persistDone = msg.saves
          ? persistSaveContainer(saveTargetRealm, msg.saves).catch(function (err) {
              console.error('[SoloBridge] Failed to save vault on SAVE_NOW:', err);
            })
          : Promise.resolve();
        persistDone.then(function () {
          if (quitSaveWaiters.length > 0) {
            var waiters = quitSaveWaiters.splice(0, quitSaveWaiters.length);
            waiters.forEach(function (resolve) { resolve(true); });
          }
          if (!msg.forQuit && window.muShowToast) {
            window.muShowToast(msg.success ? "Game & inventory saved successfully!" : "Game saved.");
          }
        });
      } else if (msg.type === 'SAVES_EXPORTED') {
        var exportRealm = msg.realm !== undefined ? msg.realm : currentRealm;
        if (msg.saves) {
          persistSaveContainer(exportRealm, msg.saves).catch(function () {});
        }
        if (msg.reason === 'download' && msg.saves) {
          if (isDesktopApp && window.muDesktop.exportSaveDialog) {
            window.muDesktop.exportSaveDialog(exportRealm, msg.saves).then(function (res) {
              if (res && res.saved && window.muShowToast) {
                window.muShowToast("Save exported successfully!");
              }
            }).catch(function (e) {
              console.error("Desktop export error:", e);
              if (window.muShowToast) window.muShowToast("Failed to export save file.");
            });
          } else {
            try {
              var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(msg.saves, null, 2));
              var dlAnchor = document.createElement('a');
              dlAnchor.setAttribute("href", dataStr);
              dlAnchor.setAttribute("download", "mu_solo_realm_" + exportRealm + "_save.musav");
              document.body.appendChild(dlAnchor);
              dlAnchor.click();
              dlAnchor.remove();
              if (window.muShowToast) window.muShowToast("Save exported successfully!");
            } catch (e) {
              console.error("Export error:", e);
              if (window.muShowToast) window.muShowToast("Failed to export save file.");
            }
          }
        }
      } else if (msg.type === 'PLAYER_CONNECTED') {
        console.log('[SoloBridge] Player connected to GameServer session:', msg.playerIndex);
      } else if (msg.type === 'PLAYER_DISCONNECTED') {
        console.log('[SoloBridge] Player session disconnected on server');
        if (typeof Module !== 'undefined' && Module._mu_net_push_disconnect) {
          Module._mu_net_push_disconnect();
        }
      } else if (msg.type === 'REALM_SWITCHED' || msg.type === 'DIFFICULTY_SET') {
        console.log('[SoloBridge] Realm switched confirmed by worker:', msg.mode);
        if (msg.mode !== undefined) {
          currentRealm = msg.mode;
          if (window.muUpdateRealmBadge) {
            window.muUpdateRealmBadge(msg.mode);
          }
        }
      } else if (msg.type === 'ERROR' || msg.type === 'SAVE_INTEGRITY_ERROR') {
        console.error('[SoloBridge] Server Worker Error:', msg.message, msg.stack);
        if (window.muShowToast) {
          window.muShowToast(`Server warning: ${msg.message}`);
        }
      }
    };

    loadSavedContainerAsync(difficulty).then(function (existingSaves) {
      if (!worker) return;
      worker.postMessage({
        action: 'INIT',
        payload: {
          saves: existingSaves,
          difficulty: difficulty
        }
      });
    }).catch(function (err) {
      console.error('[SoloBridge] Initial save load error:', err);
      if (worker) {
        worker.postMessage({
          action: 'INIT',
          payload: {
            saves: null,
            difficulty: difficulty
          }
        });
      }
    });
  }

  window.soloBridge = {
    flushQueue: function () {
      while (incomingQueue.length > 0) {
        const pkt = incomingQueue.shift();
        deliverPacketToClient(pkt);
      }
    },
    connect: function (realmMode) {
      console.log('[SoloBridge] Client requested GameServer connect for realm:', realmMode);
      if (realmMode === undefined || realmMode === null || realmMode < 0 || realmMode > 5) {
        realmMode = 0;
      }
      currentRealm = realmMode;
      if (window.muUpdateRealmBadge) {
        window.muUpdateRealmBadge(realmMode);
      }
      if (!worker) {
        pendingConnectRealm = realmMode;
        initServerWorker(realmMode);
        return;
      }
      if (!workerReady) {
        pendingConnectRealm = realmMode;
        return;
      }
      loadSavedContainerAsync(realmMode).then(function (existingSaves) {
        if (!worker || !workerReady) return;
        worker.postMessage({
          action: 'SWITCH_REALM',
          payload: {
            mode: realmMode,
            saves: existingSaves
          }
        });
        worker.postMessage({
          action: 'CONNECT_PLAYER',
          payload: { ip: '127.0.0.1' }
        });
      });
    },
    send: function (uint8Data) {
      if (!worker || !workerReady) {
        console.warn('[SoloBridge] Worker not ready to send packet');
        return;
      }
      // Copy once: a WASM heap view must never be transferred/detached.
      const bytes = new Uint8Array(uint8Data);
      worker.postMessage({
        action: 'SEND_PACKET',
        payload: { bytes: bytes }
      }, [bytes.buffer]);
    },
    disconnect: function () {
      if (worker && workerReady) {
        worker.postMessage({
          action: 'DISCONNECT_PLAYER',
          payload: { index: 0 }
        });
      }
    },
    getRealm: function () {
      return currentRealm;
    },
    saveNow: function () {
      if (worker && workerReady) {
        if (window.muShowToast) window.muShowToast("Saving game progress...");
        worker.postMessage({
          action: 'SAVE_NOW',
          payload: { realm: currentRealm }
        });
      } else {
        loadSavedContainerAsync(currentRealm).then(function (existing) {
          if (existing) {
            if (window.muShowToast) window.muShowToast(isDesktopApp ? "Vault saved on local disk!" : "Vault saved in browser storage!");
          } else {
            if (window.muShowToast) window.muShowToast("Server not ready to save yet.");
          }
        });
      }
    },
    exportSave: function () {
      if (worker && workerReady) {
        if (window.muShowToast) window.muShowToast("Preparing save export...");
        worker.postMessage({
          action: 'EXPORT_SAVES',
          payload: { realm: currentRealm, reason: 'download' }
        });
      } else {
        loadSavedContainerAsync(currentRealm).then(function (parsed) {
          if (!parsed) {
            if (window.muShowToast) window.muShowToast("No save data found to export.");
            return;
          }
          if (isDesktopApp && window.muDesktop.exportSaveDialog) {
            window.muDesktop.exportSaveDialog(currentRealm, parsed).then(function (res) {
              if (res && res.saved && window.muShowToast) {
                window.muShowToast("Save exported successfully!");
              }
            }).catch(function () {
              if (window.muShowToast) window.muShowToast("Failed to export save file.");
            });
            return;
          }
          var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(parsed, null, 2));
          var dlAnchor = document.createElement('a');
          dlAnchor.setAttribute("href", dataStr);
          dlAnchor.setAttribute("download", "mu_solo_realm_" + currentRealm + "_save.musav");
          document.body.appendChild(dlAnchor);
          dlAnchor.click();
          dlAnchor.remove();
          if (window.muShowToast) window.muShowToast("Save exported from storage!");
        }).catch(function () {
          if (window.muShowToast) window.muShowToast("No save data found to export.");
        });
      }
    },
    importSave: function (file) {
      if (!file) return;
      if (window.muShowToast) window.muShowToast("Reading save file...");
      var reader = new FileReader();
      reader.onload = function (e) {
        try {
          var content = e.target.result;
          var parsed = JSON.parse(content);
          if (!parsed || typeof parsed !== 'object') {
            throw new Error("Invalid save file structure");
          }
          persistSaveContainer(currentRealm, parsed).then(function () {
            console.log('[SoloBridge] Save imported for realm', currentRealm);
            if (window.muShowToast) window.muShowToast("Save imported! Reloading game engine...", 2000);
            setTimeout(function () {
              window.location.reload();
            }, 450);
          }).catch(function (persistErr) {
            console.error('[SoloBridge] Import save persist failed:', persistErr);
            alert("Failed to save imported file: " + persistErr.message);
          });
        } catch (err) {
          console.error('[SoloBridge] Import save failed:', err);
          alert("Failed to import save file: " + err.message + "\nPlease verify the file format.");
        }
      };
      reader.onerror = function () {
        if (window.muShowToast) window.muShowToast("Error reading save file.");
      };
      reader.readAsText(file);
    }
  };

  window.soloSaveGameNow = function () {
    if (window.soloBridge && window.soloBridge.saveNow) window.soloBridge.saveNow();
  };

  window.soloExportSave = function () {
    if (window.soloBridge && window.soloBridge.exportSave) window.soloBridge.exportSave();
  };

  window.soloImportSave = function (file) {
    if (window.soloBridge && window.soloBridge.importSave) window.soloBridge.importSave(file);
  };

  window.soloExitGame = function () {
    console.log('[SoloBridge] Exiting game and reloading cleanly...');
    if (worker && workerReady) {
      worker.postMessage({
        action: 'DISCONNECT_PLAYER',
        payload: { index: 0 }
      });
    }
    setTimeout(function () {
      window.location.reload();
    }, 350);
  };

  // Desktop graceful auto-save on window close / Cmd+Q / Alt+F4
  if (isDesktopApp && window.muDesktop.onQuitSaveRequest) {
    window.muDesktop.onQuitSaveRequest(function () {
      if (!worker || !workerReady) {
        window.muDesktop.confirmQuitSave(true);
        return;
      }
      new Promise(function (resolve) {
        quitSaveWaiters.push(resolve);
        worker.postMessage({
          action: 'SAVE_NOW',
          payload: { realm: currentRealm, forQuit: true }
        });
        setTimeout(function () { resolve(false); }, 3500);
      }).then(function (ok) {
        window.muDesktop.confirmQuitSave(ok);
      });
    });
  }

  // Server worker starts with the engine on Play / Enter World
  // (muBootEngine below) — nothing downloads on the homepage.
  window.muStartServerWorker = initServerWorker;
})();

// ── 4a. Offline PWA Service Worker & Desktop Storage Info ──────────────────

(function () {
  var isDesktopApp = !!(window.muDesktop && window.muDesktop.isDesktop) || window.location.protocol === 'app:';

  if (isDesktopApp) {
    if (window.muDesktop && window.muDesktop.getInfo) {
      window.muDesktop.getInfo().then(function (info) {
        var desc = document.getElementById('muSaveStorageDesc');
        if (desc && info && info.savesDir) {
          desc.innerHTML = 'Desktop Offline Mode: all saves are stored directly on your local disk at <code>' +
            info.savesDir.replace(/&/g, '&amp;').replace(/</g, '&lt;') +
            '</code>, encrypted with AES-GCM-256 and verified with SHA-256. Progress is also saved automatically when closing the app.';
        }
      }).catch(function () {});
    }
    return;
  }

  // Browser PWA support: register Service Worker & handle install prompt
  var deferredInstallPrompt = null;
  var btnInstall = document.getElementById('muBtnInstallPwa');

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstall) {
      btnInstall.style.display = '';
    }
  });

  window.addEventListener('appinstalled', function () {
    deferredInstallPrompt = null;
    if (btnInstall) btnInstall.style.display = 'none';
    if (window.muShowToast) window.muShowToast("Aetherfall installed for offline play!");
  });

  if (btnInstall) {
    btnInstall.addEventListener('click', function (e) {
      e.preventDefault();
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function () {
        deferredInstallPrompt = null;
        btnInstall.style.display = 'none';
      }).catch(function () {});
    });
  }

  var canUseSw = false && 'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
     window.location.hostname === 'localhost' ||
     window.location.hostname === '127.0.0.1');

  if (canUseSw) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).then(function (reg) {
        console.log('[PWA] Service Worker registered:', reg.scope);
      }).catch(function (err) {
        console.warn('[PWA] Service Worker registration failed:', err);
      });

      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(function () {});
      }
    });

    navigator.serviceWorker.addEventListener('message', function (event) {
      var msg = event.data;
      if (msg && msg.type === 'OFFLINE_READY' && msg.cached) {
        console.log('[PWA] Offline data pack cached and ready (' + (msg.version || '') + ').');
      }
    });
  }

  window.muEnsureOfflinePack = function () {
    if (!canUseSw || !navigator.serviceWorker) return;
    var ctrl = navigator.serviceWorker.controller;
    if (ctrl) {
      ctrl.postMessage({ type: 'ENSURE_OFFLINE_PACK' });
    } else if (navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(function (reg) {
        if (reg && reg.active) {
          reg.active.postMessage({ type: 'ENSURE_OFFLINE_PACK' });
        }
      }).catch(function () {});
    }
  };
})();

// ── 4b. Top Bar Controls & System Utilities ────────────────────────────────

window.muShowToast = function (msg, duration) {
  var toast = document.getElementById('muToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  if (toast._timer) clearTimeout(toast._timer);
  toast._timer = setTimeout(function () {
    toast.classList.remove('show');
    toast._timer = null;
  }, duration || 2500);
};

window.muAutoAttackActive = false;
window.muAutoAttackInterval = null;

window.muToggleAutoAttack = function () {
  window.muAutoAttackActive = !window.muAutoAttackActive;
  var on = window.muAutoAttackActive;

  var btn = document.getElementById('muBtnAutoAttack');
  var playIcon = btn ? btn.querySelector('.mu-icon-play') : null;
  var stopIcon = btn ? btn.querySelector('.mu-icon-stop') : null;
  var textSpan = document.getElementById('muAutoAttackText');

  if (btn) btn.classList.toggle('active', on);
  if (playIcon) playIcon.style.display = on ? 'none' : 'block';
  if (stopIcon) stopIcon.style.display = on ? 'block' : 'none';
  if (textSpan) textSpan.textContent = on ? 'Stop' : 'Auto';
  if (btn) btn.title = on ? 'Stop Auto-Attack (Currently Active)' : 'Start Auto-Attack (Hold RMB at Center)';

  // 1. Call native C++ auto-attack export if available
  if (typeof Module !== 'undefined' && Module._mu_auto_attack) {
    Module._mu_auto_attack(on ? 1 : 0);
  }

  // 2. High-reliability JS loop fallback
  if (on) {
    if (typeof Module !== 'undefined') {
      if (Module._mu_cursor) Module._mu_cursor(320, 240);
      if (Module._mu_rbutton) Module._mu_rbutton(1);
    }
    if (window.muAutoAttackInterval) clearInterval(window.muAutoAttackInterval);
    window.muAutoAttackInterval = setInterval(function () {
      if (!window.muAutoAttackActive) return;
      if (typeof Module !== 'undefined') {
        if (Module._mu_cursor) Module._mu_cursor(320, 240);
        if (Module._mu_rbutton) Module._mu_rbutton(1);
      }
    }, 120);
    window.muShowToast("Auto-Attack: ACTIVE (Center Targeting)");
  } else {
    if (window.muAutoAttackInterval) {
      clearInterval(window.muAutoAttackInterval);
      window.muAutoAttackInterval = null;
    }
    if (typeof Module !== 'undefined' && Module._mu_rbutton) {
      Module._mu_rbutton(0);
    }
    window.muShowToast("Auto-Attack: STOPPED");
  }
};

window.muToggleFullscreen = function () {
  var doc = document.documentElement;
  var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement);
  if (!isFs) {
    var req = doc.requestFullscreen || doc.webkitRequestFullscreen || doc.mozRequestFullScreen || doc.msRequestFullscreen;
    if (req) req.call(doc).catch(function () {});
  } else {
    var exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
    if (exit) exit.call(document).catch(function () {});
  }
};

window.muUpdateFsIcons = function () {
  var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement);
  var btn = document.getElementById('muBtnFullscreen');
  var enter = btn ? btn.querySelector('.mu-icon-fs-enter') : null;
  var exit = btn ? btn.querySelector('.mu-icon-fs-exit') : null;
  if (enter) enter.style.display = isFs ? 'none' : 'block';
  if (exit) exit.style.display = isFs ? 'block' : 'none';
  if (btn) btn.title = isFs ? 'Exit Fullscreen' : 'Toggle Fullscreen';
};

window.muUpdateRealmBadge = function (mode) {
  var lbl = document.getElementById('muRealmLabel');
  var badge = document.getElementById('muRealmBadge');
  if (!lbl || !badge) return;
  var modes = [
    { name: 'LORENCIA [STORY] (300x)', class: 'realm-easy', title: 'Server Realm: Lorencia [Story] (300x EXP Rate, 150% Drops, Level 300 Reset)' },
    { name: 'NORIA [CLASSIC] (100x)', class: 'realm-medium', title: 'Server Realm: Noria [Classic] (100x EXP Rate, 100% Drops, Level 400 Reset)' },
    { name: 'DEVIAS [HARDCORE] (30x)', class: 'realm-hard', title: 'Server Realm: Devias [Hardcore] (30x EXP Rate, 50% Drops, Level 400 Reset)' },
    { name: 'GOLDEN TREE [FUN] (300x)', class: 'realm-fun-easy', title: 'Server Realm: Golden Tree [FUN] (300x EXP, Top Shop Gear, Wings & Kundun Boxes)' },
    { name: 'ICARUS [FUN] (100x)', class: 'realm-fun-medium', title: 'Server Realm: Icarus [FUN] (100x EXP, Top Shop Gear, Wings & Kundun Boxes)' },
    { name: 'ATLANS [FUN HARD] (30x)', class: 'realm-fun-hard', title: 'Server Realm: Atlans [FUN Hard] (30x EXP, Top Shop Gear, Wings & Kundun Boxes)' }
  ];
  var m = modes[mode] || modes[0];
  lbl.textContent = m.name;
  badge.className = 'mu-realm-badge ' + m.class;
  badge.title = m.title;
};

window.muOpenInfoModal = function () {
  var build = document.getElementById('muBuildVersion');
  if (build) build.textContent = '(' + BUILD_VERSION + ')';
  var modal = document.getElementById('muInfoModal');
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
};

window.muCloseInfoModal = function () {
  var modal = document.getElementById('muInfoModal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
};

window.muApplyTitleParam = function () {
  try {
    var params = new URLSearchParams(window.location.search);
    var generalTitle = (params.get('title') || '').trim();
    var htmlTitle = (params.get('html_title') || params.get('htmltitle') || params.get('html-title') || params.get('html title') || params.get('htmlTitle') || generalTitle).trim();
    var preloaderTitle = (params.get('preloader') || params.get('preloader_title') || params.get('preloadertitle') || params.get('preloader-title') || generalTitle).trim();
    var brandTitle = (params.get('brand') || params.get('brand_title') || params.get('brandTitle') || generalTitle).trim();

    if (htmlTitle) {
      document.title = htmlTitle;
    }
    if (preloaderTitle) {
      var pEls = document.querySelectorAll('.mu-preloader-title, #mu-preloader-title');
      for (var i = 0; i < pEls.length; i++) {
        pEls[i].textContent = preloaderTitle;
      }
    }
    if (brandTitle) {
      var bEls = document.querySelectorAll('.mu-brand-title, #mu-brand-title');
      for (var j = 0; j < bEls.length; j++) {
        bEls[j].textContent = brandTitle;
      }
    }
  } catch (e) {
    console.error('Failed to apply title params:', e);
  }
};

window.muInstallTopBar = function () {
  window.muApplyTitleParam();
  if (window._muTopBarInstalled) return;
  window._muTopBarInstalled = true;

  var btnSave = document.getElementById('muBtnSave');
  var btnImport = document.getElementById('muBtnImport');
  var fileInput = document.getElementById('muSaveFileInput');
  var btnExport = document.getElementById('muBtnExport');
  var btnAuto = document.getElementById('muBtnAutoAttack');
  var btnInfo = document.getElementById('muBtnInfo');
  var btnFs = document.getElementById('muBtnFullscreen');
  var modal = document.getElementById('muInfoModal');
  var closeBtn = document.getElementById('muModalCloseBtn');
  var closeFootBtn = document.getElementById('muModalCloseFooter');
  var backdrop = document.getElementById('muModalBackdrop');

  if (btnSave) {
    btnSave.addEventListener('click', function (e) {
      e.preventDefault();
      window.soloSaveGameNow();
    });
  }

  if (btnImport && fileInput) {
    btnImport.addEventListener('click', function (e) {
      e.preventDefault();
      fileInput.value = '';
      fileInput.click();
    });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) {
        window.soloImportSave(fileInput.files[0]);
      }
    });
  }

  if (btnExport) {
    btnExport.addEventListener('click', function (e) {
      e.preventDefault();
      window.soloExportSave();
    });
  }

  if (btnAuto) {
    btnAuto.addEventListener('click', function (e) {
      e.preventDefault();
      window.muToggleAutoAttack();
    });
  }

  if (btnInfo) {
    btnInfo.addEventListener('click', function (e) {
      e.preventDefault();
      window.muOpenInfoModal();
    });
  }

  if (closeBtn) closeBtn.addEventListener('click', window.muCloseInfoModal);
  if (closeFootBtn) closeFootBtn.addEventListener('click', window.muCloseInfoModal);
  if (backdrop) backdrop.addEventListener('click', window.muCloseInfoModal);

  // Tab switching inside modal
  if (modal) {
    var tabBtns = modal.querySelectorAll('.mu-tab-btn');
    tabBtns.forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        var targetId = tabBtn.getAttribute('data-tab');
        if (!targetId) return;
        tabBtns.forEach(function (b) { b.classList.remove('active'); });
        tabBtn.classList.add('active');
        var panes = modal.querySelectorAll('.mu-tab-pane');
        panes.forEach(function (pane) {
          pane.classList.toggle('active', pane.id === targetId);
        });
      });
    });
  }

  // Close modal on Escape key
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.keyCode === 27) {
      if (modal && modal.classList.contains('open')) {
        e.preventDefault();
        e.stopPropagation();
        window.muCloseInfoModal();
      }
    }
  }, true);

  if (btnFs) {
    btnFs.addEventListener('click', function (e) {
      e.preventDefault();
      window.muToggleFullscreen();
    });
  }

  document.addEventListener('fullscreenchange', window.muUpdateFsIcons);
  document.addEventListener('webkitfullscreenchange', window.muUpdateFsIcons);

  var r = (window.soloBridge && window.soloBridge.getRealm) ? window.soloBridge.getRealm() : 0;
  window.muUpdateRealmBadge(r);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    if (window.muInstallTopBar) window.muInstallTopBar();
  });
} else {
  if (window.muInstallTopBar) window.muInstallTopBar();
}

// ── 5. DOM & Runtime Logging ───────────────────────────────────────────────

var statusElement = document.getElementById('status');
var canvasElement = document.getElementById('canvas');
if (canvasElement) {
  canvasElement.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
}
if (canvasElement) {
  // Black-screen guard: if the GPU context dies, bring the cover back
  // with a message + Refresh instead of leaving a black canvas.
  canvasElement.addEventListener('webglcontextlost', function (ev) {
    ev.preventDefault();
    window.muWebglLost = true;
    document.body.classList.remove('mu-cover-off', 'mu-in-world');
    document.body.classList.add('mu-entered');
    var coverText = document.getElementById('muCoverText');
    if (coverText) coverText.textContent =
      'The graphics context was lost (black screen). Tap Refresh to resume from cache — no re-download.';
    var retry = document.getElementById('muCoverRetry');
    if (retry) retry.hidden = false;
    if (window.muLoadInterrupted) {
      window.muLoadInterrupted('Graphics context lost — tap Refresh, right of the loading bar, to resume from cache.');
    }
  });
  canvasElement.addEventListener('webglcontextrestored', function () {
    window.muWebglLost = false;
  });
}
var logElement = document.getElementById('log');

window.onerror = function (msg, src, line, col, err) {
  if (logElement) {
    logElement.textContent += 'ONERR ' + msg + '\n' + (err && err.stack ? err.stack : '') + '\n';
  }
  // Only a failure BEFORE the engine is up is a loading error. Errors
  // after that (audio, input, a stray widget) must not brand the title
  // screen or tell the player to refresh a working game.
  if (window.muEngineReady) return;
  // Before Play there is no load to interrupt: a stray shell error
  // (music, gamepad, a widget) must not show the Wi-Fi/Refresh message.
  if (!window.muBootStarted) return;
  // While bytes are still arriving, an unrelated error is not a load
  // interruption either — the stream retries/resumes on its own, and
  // the stall watchdog + engine-start deadline catch a real dead load.
  // Only engine/load-shaped errors, or an error after progress has
  // already stopped, brand the load interrupted.
  var errText = String(msg || '') + ' ' + String(src || '');
  var loadShaped = /shell_login|wasm|data file|network|fetch|abort|out of memory|memory access/i.test(errText);
  var progressStale = !window.muLoadProgressAt ||
    Date.now() - window.muLoadProgressAt > 15000;
  if (!loadShaped && !progressStale) return;
  var interruptMsg = 'Loading interrupted — check Wi-Fi, then tap Refresh, right of the loading bar, to resume from cache.';
  if (window.muLoadInterrupted) { window.muLoadInterrupted(interruptMsg); return; }
  window.muEngineFailed = true;
  var mErr = document.getElementById('muStatusMsg');
  if (mErr) {
    mErr.style.color = '#fca5a5';
    mErr.textContent = interruptMsg;
  }
  if (window.setPreloaderProgress) {
    window.setPreloaderProgress(3, interruptMsg, 'Interrupted');
  }
};

// ── 6. Emscripten Module Configuration ──────────────────────────────────────

var Module = {
  HEAPU8: null,
  print: function () {
    var text = Array.prototype.slice.call(arguments).join(' ');
    // The client prints LOGIN frame=N flag=F sub=S y=Y EVERY FRAME.
    // Logging each one and driving the sign-in state machine per frame
    // flooded the main thread with timers/DOM work and froze the title
    // at "Almost ready" — only real scene changes are forwarded.
    // flag 1 intro, 2 login/server-select, 3 loading, 4 character select,
    // 5 in-world. The shell drives sign-in from this, under the cover.
    var m = /LOGIN frame=\d+ flag=(\d+) sub=(\d+) y=(-?\d+)/.exec(text);
    if (m) {
      window.muEngineProgressAt = Date.now();
      var prev = window.muSceneState;
      var next = { flag: +m[1], sub: +m[2], y: +m[3] };
      window.muSceneState = next;
      if ((!prev || prev.flag !== next.flag || prev.sub !== next.sub) &&
          window.muOnScene) {
        try { window.muOnScene(next); } catch (e) {}
      }
      return;
    }
    console.log(text);
  },
  printErr: function () {
    var text = Array.prototype.slice.call(arguments).join(' ');
    console.error(text);
    if (logElement) {
      var lines = logElement.textContent ? logElement.textContent.split('\n') : [];
      lines.push(text);
      if (lines.length > 40) lines = lines.slice(lines.length - 40);
      logElement.textContent = lines.join('\n');
    }
  },
  canvas: canvasElement,
  onRuntimeInitialized: function () {
    window.muEngineReady = true;
    window.muEngineFailed = false;
    document.body.classList.remove('mu-load-interrupted');
    try { sessionStorage.removeItem('mu_auto_resume'); } catch (e) {}
    var refreshBtn = document.getElementById('muLoadRefresh');
    if (refreshBtn) refreshBtn.classList.remove('mu-refresh-urgent');
    // Engine has consumed the streamed files: let the patch cache free
    // the 210 MB buffer instead of holding it all session.
    if (window.muPatch && window.muPatch.release) {
      window.muPatch.release('shell_login.data');
      window.muPatch.release('shell_login.wasm');
    }
    if (window.finishPreloader) window.finishPreloader();
    if (window.soloBridge && window.soloBridge.flushQueue) window.soloBridge.flushQueue();
    if (window.muInstallTopBar) window.muInstallTopBar();
    if (window.muInstallKeys) window.muInstallKeys();
    if (window.muInstallTouch) window.muInstallTouch();
    if (window.muInstallPad) window.muInstallPad();
    if (window.muInstallAudio) window.muInstallAudio();
    if (window.muEnsureOfflinePack) window.muEnsureOfflinePack();
    // Hi-res presentation of the same assets: canvas already renders at
    // device-pixel size; ask the GPU for max anisotropy so ground/world
    // textures stay sharp at grazing angles.
    try {
      var gl = canvasElement && (canvasElement.getContext('webgl2') || canvasElement.getContext('webgl'));
      var ext = gl && gl.getExtension('EXT_texture_filter_anisotropic');
      if (ext) window.muMaxAnisotropy = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    } catch (e) {}
  },
  setStatus: function (text) {
    window.muEngineProgressAt = Date.now();
    if (statusElement) statusElement.textContent = text;
    if (!text) {
      if (window.finishPreloader) window.finishPreloader();
      return;
    }
    var m = text.match(/([^(]+)\((\d+(\.\d+)?)\/(\d+)\)/);
    if (m) {
      var current = parseInt(m[2]);
      var total = parseInt(m[4]);
      if (total > 0 && current > total) {
        total = current;
      }
      var pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
      var curMb = (current / (1024 * 1024)).toFixed(1);
      var totMb = (total / (1024 * 1024)).toFixed(1);
      if (window.setPreloaderProgress) {
        window.setPreloaderProgress(Math.max(3, pct * 0.9), "Streaming game assets...", curMb + " / " + totMb + " MB (" + pct + "%)");
      }
    } else if (text.indexOf('Preparing') !== -1) {
      if (window.setPreloaderProgress) {
        window.setPreloaderProgress(96, "Starting engine — unpacking the world…", "96%");
      }
    } else if (text.indexOf('Running') !== -1) {
      if (window.finishPreloader) window.finishPreloader();
    } else {
      if (window.setPreloaderProgress) {
        window.setPreloaderProgress(93, text, "93%");
      }
    }
  },
  locateFile: function (path) {
    // Same-origin with the game (Space / Linode): the package ships in
    // assets/ and streams progressively from this server.
    if (path.indexOf('shell_login.data') !== -1) return 'assets/shell_login.data?v=6b1bded7';
    var versions = { 'shell_login.wasm': 'cc3b3efe' };
    return 'assets/' + path + '?v=' + (versions[path] || BUILD_VERSION);
  },
  preRun: [function () {
    var orig = FS.lookupPath;
    function child(node, name) {
      if (!node || !node.contents) return null;
      if (node.contents[name]) return { name: name, node: node.contents[name] };
      var want = name.toLowerCase();
      for (var k in node.contents) {
        if (k.toLowerCase() === want) return { name: k, node: node.contents[k] };
      }
      return null;
    }
    FS.lookupPath = function (path, opts) {
      if (typeof path === 'string') path = path.split('\\').join('/');
      var exact;
      try {
        exact = orig(path, opts);
      } catch (err) {
        if (!err || err.errno !== 44) throw err;
        exact = null;
      }
      if (exact && exact.node) return exact;
      var abs = PATH.isAbs(path) ? path : (FS.cwd() + '/' + path);
      var parts = abs.split('/').filter(function (p) { return p && p !== '.'; });
      var node = FS.root;
      var built = [];
      for (var i = 0; i < parts.length; i++) {
        if (parts[i] === '..') {
          built.pop();
          node = (node && node.parent) || FS.root;
          continue;
        }
        var hit = child(node, parts[i]);
        if (!hit) {
          if (exact) return exact;
          throw new FS.ErrnoError(44);
        }
        built.push(hit.name);
        node = hit.node;
        if (node && node.mounted && node.mounted.root && i !== parts.length - 1)
          node = node.mounted.root;
      }
      return orig('/' + built.join('/'), opts);
    };
  }]
};
window.Module = Module;

// ── 7. Streaming engine boot (web: no download until Play) ─────────────────
// Homepage/title/creation are usable immediately. The first Play (or Enter
// World) streams the engine files in the background via the patch cache
// (assets/patch_cache.js); later visits reuse them from this device and
// only an update/patch re-downloads. The classic engine needs its full
// data package before Enter World can open, so Enter World waits on the
// stream with progress on the title bar.
(function () {
  var bootStarted = false;
  var engineInjected = false;
  var isDesktopApp = !!(window.muDesktop && window.muDesktop.isDesktop) ||
    window.location.protocol === 'app:';

  // ── Load-interrupt watchdog ──────────────────────────────────────────
  // A dropped/stalled stream does not always raise an error: the direct
  // engine load has no stall detection at all, and a hung fetch can sit
  // silent while the bar freezes and Enter World no-ops (boot already
  // started). Track real progress reports; if none arrive for 75s while
  // booting (past the patch stream's own 45s stall-abort + retry), mark
  // the load interrupted so Refresh / Enter World reload and resume from
  // cache instead of dead-ending.
  window.muLoadProgressAt = 0;
  var origSetProgress = window.setPreloaderProgress;
  if (origSetProgress) {
    window.setPreloaderProgress = function (pct, msg, detail) {
      window.muLoadProgressAt = Date.now();
      return origSetProgress(pct, msg, detail);
    };
  }
  var watchdog = null;
  window.muLoadInterrupted = function (msg) {
    if (window.muEngineReady) return;
    window.muEngineFailed = true;
    document.body.classList.add('mu-load-interrupted');
    var m = document.getElementById('muStatusMsg');
    if (m) { m.style.color = '#fca5a5'; m.textContent = msg; }
    var btn = document.getElementById('muLoadRefresh');
    if (btn) btn.classList.add('mu-refresh-urgent');
    // If the entering-world cover is up, surface its retry too.
    var coverRetry = document.getElementById('muCoverRetry');
    if (coverRetry && document.body.classList.contains('mu-entered') &&
        !document.body.classList.contains('mu-cover-off')) {
      coverRetry.hidden = false;
    }
    if (origSetProgress) origSetProgress(3, msg, 'Interrupted');
  };
  function armWatchdog() {
    if (watchdog) return;
    watchdog = setInterval(function () {
      if (window.muEngineReady || window.muEngineFailed || !bootStarted) {
        clearInterval(watchdog); watchdog = null; return;
      }
      var last = window.muLoadProgressAt || 0;
      // The patch stream heartbeats every second while it retries, so
      // silence here means the stream itself is gone. NEVER auto-reload:
      // reloading throws away the part-downloaded world file held in
      // memory and the bar restarts at 0% — on a slow connection that
      // loop meant loading never finished. Mark it interrupted and let
      // Refresh resume in place from the byte reached.
      if (window.muPatch && window.muPatch.isLoading()) return;
      // Once the files are in and the engine is compiling/unpacking,
      // silence is normal on a phone (it can block for over a minute).
      // Interrupting there forced a reload loop: compile, interrupt,
      // reload, compile… Only a long total silence counts as dead.
      var lastProgress = Math.max(last, window.muEngineProgressAt || 0);
      var silenceLimit = window.muEngineInjected ? 180000 : 60000;
      if (lastProgress && Date.now() - lastProgress > silenceLimit) {
        window.muLoadInterrupted('Loading interrupted — no progress for a minute. Tap Refresh, right of the loading bar, to resume where it left off.');
        clearInterval(watchdog); watchdog = null;
      }
    }, 5000);
  }
  window.addEventListener('offline', function () {
    if (bootStarted && !window.muEngineReady) {
      window.muLoadInterrupted('Connection lost — loading interrupted. Reconnect, then tap Refresh, right of the loading bar, to resume from cache.');
    }
  });
  window.addEventListener('online', function () {
    if (window.muEngineFailed && !window.muEngineReady) {
      // Connection is back: resume by itself, in place, instead of
      // making the player hunt for the Refresh button.
      if (window.muRetryBoot && window.muRetryBoot()) return;
      if (window.muRefreshLoad) {
        window.muLoadInterrupted('Back online — resuming from cache…');
        setTimeout(function () { window.muRefreshLoad(true); }, 600);
      }
    }
  });

  function injectEngine() {
    if (engineInjected) return;
    engineInjected = true;
    window.muEngineInjected = true;
    if (window.muStartServerWorker) window.muStartServerWorker(0);
    var script = document.createElement('script');
    script.type = 'text/javascript';
    // Stable per-file version: unchanged engine JS stays cached across
    // shell builds; bump only when shell_login.js itself is patched.
    script.src = 'assets/shell_login.js?v=a6df5ab6';
    script.onerror = function () {
      // Allow a genuine retry on the next Play / Enter World / Refresh tap.
      engineInjected = false;
      window.muEngineInjected = false;
      bootStarted = false;
      window.muBootStarted = false;
      window.muLoadInterrupted('Engine failed to load — check connection, then tap Refresh, right of the loading bar, to resume from cache.');
    };
    document.body.appendChild(script);
    // Post-100% handoff guard: files done but engine never starts must
    // not hang on a black/loading screen forever.
    var startDeadline = Date.now() + 180000;
    var startTimer = setInterval(function () {
      if (window.muEngineReady || window.muEngineFailed) {
        clearInterval(startTimer); return;
      }
      var lastProgress = window.muEngineProgressAt || 0;
      if (Date.now() > startDeadline &&
          Date.now() - lastProgress > 150000) {
        clearInterval(startTimer);
        window.muLoadInterrupted('World files are ready, but the engine did not start. Tap Refresh, right of the loading bar — it resumes from cache with no re-download.');
      }
    }, 3000);
  }

  window.muBootEngine = function (reason) {
    if (bootStarted) return;
    bootStarted = true;
    window.muBootStarted = true;
    window.muEngineFailed = false;
    document.body.classList.remove('mu-load-interrupted');
    window.muLoadProgressAt = Date.now();
    armWatchdog();
    try {
      if (window.muPatch) window.muPatch.requestPersist();
    } catch (e) {}
    if (!window.muPatch || isDesktopApp) { injectEngine(); return; }
    var ensuring;
    try {
      ensuring = window.muPatch.ensure();
    } catch (e) {
      // Storage/stream layer threw synchronously (some webviews do):
      // fall back to the engine streaming directly, never dead-end Play.
      injectEngine();
      return;
    }
    ensuring.then(function (result) {
      var data = result.buffers['shell_login.data'];
      var wasm = result.buffers['shell_login.wasm'];
      if (data) {
        Module.getPreloadedPackage = function () { return data; };
      }
      // NEVER set Module.wasmBinary: this engine build was compiled
      // without it in INCOMING_MODULE_JS_API and aborts on sight
      // ("Module.wasmBinary was supplied but not included..."), which
      // killed Enter World the moment streaming finished. The 3 MB
      // wasm loads via locateFile at its stable versioned URL instead;
      // only the 210 MB data package comes from the streamed buffer.
      if (window.setPreloaderProgress) {
        window.setPreloaderProgress(93, 'World files ready — starting engine…', '93%');
      }
      injectEngine();
    }).catch(function (err) {
      // Stream/cache failed (offline, quota, eviction): fall back to the
      // engine streaming its files directly, exactly as before, so the
      // game still opens whenever the network allows it.
      if (window.muShowToast) {
        window.muShowToast('Cached stream unavailable — loading directly. If it stalls, tap Refresh beside the loading bar.');
      }
      // Give the direct load a fresh watchdog window from here.
      window.muLoadProgressAt = Date.now();
      armWatchdog();
      try { console.warn('[Boot] patch stream failed, direct load:', err); } catch (e) {}
      injectEngine();
    });
  };

  // In-place retry for Refresh / Enter World after a failed stream:
  // resumes the part-downloaded files where they left off, no page
  // reload. Returns false only when the engine script itself already
  // half-started — that state genuinely needs a reload to clear.
  window.muRetryBoot = function () {
    if (window.muEngineReady) return true;
    if (engineInjected) return false;
    bootStarted = false;
    window.muBootStarted = false;
    window.muEngineFailed = false;
    document.body.classList.remove('mu-load-interrupted');
    window.muBootEngine('refresh');
    return true;
  };

  // Desktop builds carry their files locally: boot straight away.
  if (isDesktopApp) window.muBootEngine('desktop');
})();
