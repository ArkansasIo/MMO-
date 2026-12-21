/**
 * ============================================================================
 * Aether Online: Lorencia — Web streaming + patch cache
 * ============================================================================
 * Web play needs no download to start: the homepage, title, realm and
 * character creation are usable immediately. Pressing Play streams the
 * engine files in the background; the classic engine truly needs its full
 * data package before Enter World can open the world, so that first stream
 * (and any later update/patch) shows honest progress on the title bar.
 *
 * Every big file is pinned in the manifest below by size + version/hash.
 * Downloaded files are kept on this device (Cache Storage, IndexedDB
 * fallback) and reused on later visits with no network fetch. A file is
 * re-downloaded only when its manifest version/hash changes — that is an
 * update/patch — or if the browser evicted it / the player cleared it in
 * Options. If storage is unavailable or full, the game still streams and
 * plays for the session; it just cannot promise to skip the next stream.
 */
(function () {
  'use strict';

  // ── Patch manifest ────────────────────────────────────────────────────────
  // Bump a file's `version` (and size/hash) only when that file itself
  // changes in an update/patch. Shell-only builds must NOT bump these, or
  // players would re-download files that did not change.
  var MANIFEST = {
    patch: '2026.12.21-126',
    version: 'Version 1.1.0', build: 'Build 126 · 2026.12.21', name: 'Fallen Crowns',
    notes: [
      'Web streaming: no download to start; world files cache on device.',
      'Only changed update/patch files re-download, with resume on drops.',
      'Patcher: check for updates, patch notes, rollback and clear in Options.'
    ],
    files: [
      {
        key: 'shell_login.data', label: 'World data',
        // Same-origin: the 210 MB package ships with the game (Space /
        // Linode) and streams progressively from this server with Range
        // resume — no third-party host in the load path, so a blocked or
        // dropped external fetch can no longer interrupt loading.
        url: 'assets/shell_login.data',
        size: 219797510, version: '6b1bded7',
        // Pinned hash of the package (verified at build time).
        // Not re-hashed on device: digesting 210 MB would spike phone
        // memory; size + ETag are checked on every stream instead.
        sha256: 'e478d52ade05ae9656b63c3c94739efb722b4197ff1dcef8ba71f3294016407a',
        verifyHash: false
      },
      {
        key: 'shell_login.wasm', label: 'Game engine',
        url: 'assets/shell_login.wasm',
        size: 3142270, version: 'cc3b3efe',
        sha256: 'cc3b3efeaad72090e27101aa732e7d2185a34571c293a205de22515e359aa1b1'
      },
      {
        key: 'muserver.data', label: 'Realm server data',
        url: 'assets/muserver.data',
        size: 1498124, version: '8050579d',
        sha256: '8050579d8e361b52a09ebaf129f29bd410b2c6aeafed79d0ae8dc1def0f06ab1'
      },
      {
        key: 'muserver.wasm', label: 'Realm server engine',
        url: 'assets/muserver.wasm',
        size: 715624, version: '6fa848a2',
        sha256: '6fa848a297e37be86393e7c6e5579e65ad5b0a84e2addccaddf2c3a56b4cfec9'
      }
    ]
  };
  var CACHE_NAME = 'aether-patch-v1';
  var SHELL_CACHE_NAME = 'aether-shell-v1';
  var IDB_NAME = 'aether-patch-cache';
  // Shell UI / loading assets (~1 MB): homepage, title, loading bar and
  // menus must not re-download every visit either. Each URL carries its
  // own stable version — bump ONLY the file that changed in a patch, so
  // unchanged shell assets keep their cached entry (and their browser
  // HTTP-cache entry) across builds. Keep in sync with index.html/style.css.
  var SHELL_ASSETS = [
    'assets/style.css?v=aether126',
    'assets/bg_timer.js?v=aether119',
    'assets/preloader.js?v=aether126',
    'assets/patch_cache.js?v=aether126',
    'assets/app.js?v=aether125',
    'assets/shell_screens.js?v=aether126',
    'assets/interface.js?v=aether121',
    'assets/title_bg.jpg?v=aether119',
    'assets/loading_bar_frame.png?v=aether119',
    'assets/menu_panel.jpg?v=aether119',
    'assets/preloader_panel_bg.jpg?v=aether119',
    'assets/preloader_screen_bg.jpg?v=aether119',
    'assets/aethervale/classes/einherjar.webp',
    'assets/title_theme.mp3?v=aether120'
  ];
  var TOTAL_SIZE = MANIFEST.files.reduce(function (n, f) { return n + f.size; }, 0);

  var state = {
    status: 'idle', // idle|checking|cached|streaming|patching|ready|error|cleared
    loaded: 0, total: TOTAL_SIZE,
    fromCache: false, stored: null, // null unknown, true kept on device, false session-only
    backend: null, // 'cache' | 'indexeddb' | 'memory'
    persisted: null, estimate: null,
    shellCached: 0, shellTotal: SHELL_ASSETS.length,
    message: ''
  };
  var buffers = {};       // key -> ArrayBuffer held for this session
  var pendingStores = {}; // key -> Promise<backend> caching in background
  var releaseWanted = {}; // key -> true once the engine has consumed it
  var checked = null;     // Promise<{present:{}, stale:boolean}>
  var ensuring = null;    // Promise<buffers>
  var ensuringSettled = false;
  var listeners = [];

  function mb(n) { return (n / (1024 * 1024)).toFixed(n >= 100 * 1024 * 1024 ? 0 : 1); }
  function pct() { return state.total ? Math.min(100, Math.round(state.loaded / state.total * 100)) : 0; }

  function emit() {
    listeners.forEach(function (fn) { try { fn(state); } catch (e) {} });
    // A render hiccup must never break the stream itself.
    try { render(); } catch (e) {}
  }
  function setStatus(status, message) {
    state.status = status;
    if (message !== undefined) state.message = message;
    emit();
  }

  // ── Storage backends ──────────────────────────────────────────────────────
  function cacheKey(file) {
    // Synthetic same-origin key: version in the key means a patch is a new
    // entry and the old one can be pruned; unchanged files keep their key.
    return new URL('__aether_patch__/' + file.key + '?v=' + file.version,
      (typeof location !== 'undefined' && location.href) || 'https://localhost/').href;
  }
  // Some in-app webviews expose Cache Storage / IndexedDB but throw
  // synchronously (SecurityError) when touched. A sync throw here used to
  // escape check()/ensure(), kill the Play handler before the engine was
  // injected, and surface as "Loading error. Please refresh the page."
  // Every storage touch is therefore guarded, and a backend that throws
  // is marked broken and skipped for the rest of the session.
  var cacheBroken = false;
  var idbBroken = false;
  function hasCacheStorage() {
    if (cacheBroken) return false;
    try { return typeof caches !== 'undefined' && !!caches && typeof caches.open === 'function'; }
    catch (e) { cacheBroken = true; return false; }
  }
  function openCache() {
    try {
      return Promise.resolve(caches.open(CACHE_NAME)).catch(function (err) {
        cacheBroken = true;
        throw err;
      });
    } catch (e) {
      cacheBroken = true;
      return Promise.reject(e);
    }
  }

  // Keep the shell UI / loading assets on this device too. Already-cached
  // entries are skipped with no network fetch; only a shell asset whose
  // version changed (a patch) downloads, and superseded entries are
  // pruned. The fetch uses force-cache so the browser HTTP cache — which
  // serves the repeat <link>/<script>/<img> loads at their stable
  // versioned URLs — is warmed from the same bytes.
  var shellCaching = null;
  function cacheShellAssets() {
    if (shellCaching) return shellCaching;
    if (!hasCacheStorage() || typeof fetch === 'undefined') {
      return Promise.resolve(0);
    }
    shellCaching = caches.open(SHELL_CACHE_NAME).then(function (cache) {
      var wanted = {};
      var chain = Promise.resolve();
      var kept = 0;
      SHELL_ASSETS.forEach(function (url) {
        var abs = new URL(url, location.href).href;
        wanted[abs] = true;
        chain = chain.then(function () {
          return cache.match(abs).then(function (hit) {
            if (hit) { kept++; return null; }
            return fetch(abs, { cache: 'force-cache' }).then(function (res) {
              if (!res || !res.ok) return null;
              kept++;
              return cache.put(abs, res.clone());
            }).catch(function () { return null; });
          }).catch(function () { return null; });
        });
      });
      return chain.then(function () {
        return cache.keys().then(function (keys) {
          return Promise.all(keys.filter(function (req) {
            return !wanted[req.url];
          }).map(function (req) { return cache.delete(req); }));
        }).catch(function () {});
      }).then(function () {
        state.shellCached = kept;
        emit();
        return kept;
      });
    }).catch(function () { return 0; });
    return shellCaching;
  }

  function idb() {
    return new Promise(function (resolve, reject) {
      if (idbBroken) { reject(new Error('indexedDB unavailable')); return; }
      var req;
      try {
        if (typeof indexedDB === 'undefined') throw new Error('no indexedDB');
        req = indexedDB.open(IDB_NAME, 1);
      } catch (e) { idbBroken = true; reject(e); return; }
      req.onupgradeneeded = function () {
        req.result.createObjectStore('files');
        req.result.createObjectStore('meta');
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { idbBroken = true; reject(req.error); };
      req.onblocked = function () { reject(new Error('indexedDB blocked')); };
    });
  }
  function idbGet(store, key) {
    return idb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = db.transaction(store, 'readonly').objectStore(store).get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }
  function idbPut(store, key, value) {
    return idb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(value, key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('idb abort')); };
      });
    });
  }
  function idbDeleteAll() {
    return idb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(['files', 'meta'], 'readwrite');
        tx.objectStore('files').clear();
        tx.objectStore('meta').clear();
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    }).catch(function () { return false; });
  }

  // Headers-only presence check: never reads the 210 MB body just to ask
  // "is it cached?".
  function checkOne(file) {
    try { return checkOneInner(file); }
    catch (e) { return Promise.resolve(null); }
  }
  function checkOneInner(file) {
    if (buffers[file.key]) return Promise.resolve('memory');
    var fromIdb = function () {
      return idbGet('meta', file.key).then(function (meta) {
        return (meta && meta.version === file.version && meta.size === file.size)
          ? 'indexeddb' : null;
      }).catch(function () { return null; });
    };
    if (hasCacheStorage()) {
      return openCache().then(function (cache) {
        return cache.match(cacheKey(file));
      }).then(function (res) {
        if (res && res.headers.get('x-aether-version') === file.version &&
            Number(res.headers.get('x-aether-size')) === file.size) return 'cache';
        return fromIdb();
      }).catch(function () { return fromIdb(); });
    }
    return fromIdb();
  }

  function hasStaleEntry() {
    // An entry for a known file under a different version = this download
    // is an update/patch, not a first stream.
    if (!hasCacheStorage()) return Promise.resolve(false);
    var wanted = {};
    MANIFEST.files.forEach(function (f) { wanted[cacheKey(f)] = true; });
    return openCache().then(function (cache) { return cache.keys(); })
      .then(function (keys) {
        return keys.some(function (req) {
          return req.url.indexOf('__aether_patch__/') !== -1 && !wanted[req.url];
        });
      }).catch(function () { return false; });
  }

  function check() {
    if (checked) return checked;
    setStatus('checking', 'Checking game files on this device…');
    // Never throw synchronously: callers (page load, Play) must always
    // get a promise back, whatever storage does on this device.
    checked = Promise.resolve().then(function () {
      return Promise.all(MANIFEST.files.map(checkOne));
    }).then(function (found) {
      var present = {};
      var all = true;
      MANIFEST.files.forEach(function (f, i) {
        present[f.key] = found[i];
        if (!found[i]) all = false;
      });
      return hasStaleEntry().then(function (stale) {
        if (all) {
          state.fromCache = true;
          state.loaded = state.total;
          setStatus('cached',
            'Game files cached on this device (' + mb(TOTAL_SIZE) + ' MB) — no download needed.');
        } else if (state.status === 'checking') {
          setStatus('idle',
            'Web play: no download to start. Press Play and the world streams ' +
            'in the background (about ' + mb(TOTAL_SIZE) + ' MB first time, Wi-Fi ' +
            'recommended), then stays cached — only updates/patches re-download.');
        }
        return { present: present, stale: stale, all: all };
      });
    });
    return checked;
  }

  function readStored(file, backend) {
    if (buffers[file.key]) return Promise.resolve(buffers[file.key]);
    if (backend === 'cache') {
      return openCache().then(function (cache) { return cache.match(cacheKey(file)); })
        .then(function (res) {
          if (!res) throw new Error('cache entry vanished');
          return res.arrayBuffer();
        });
    }
    if (backend === 'indexeddb') {
      return idbGet('files', file.key).then(function (buf) {
        if (!buf) throw new Error('indexeddb entry vanished');
        return buf instanceof ArrayBuffer ? buf : new Uint8Array(buf).buffer;
      });
    }
    return Promise.reject(new Error('not stored'));
  }

  function store(file, buffer) {
    try { return storeInner(file, buffer); }
    catch (e) { return Promise.resolve('memory'); }
  }
  function storeInner(file, buffer) {
    if (hasCacheStorage()) {
      return openCache().then(function (cache) {
        var res = new Response(new Blob([buffer]), {
          headers: {
            'Content-Type': 'application/octet-stream',
            'x-aether-version': file.version,
            'x-aether-size': String(file.size)
          }
        });
        return cache.put(cacheKey(file), res);
      }).then(function () { return 'cache'; })
        .catch(function () { return storeIdb(file, buffer); });
    }
    return storeIdb(file, buffer);
  }
  function storeIdb(file, buffer) {
    return idbPut('files', file.key, buffer)
      .then(function () {
        return idbPut('meta', file.key, { version: file.version, size: file.size });
      })
      .then(function () { return 'indexeddb'; })
      .catch(function () { return 'memory'; });
  }

  function pruneStale() {
    if (!hasCacheStorage()) return Promise.resolve();
    var wanted = {};
    MANIFEST.files.forEach(function (f) { wanted[cacheKey(f)] = true; });
    // Keep the previous patch's files too, so Rollback is instant.
    var prev = readStoredManifest(PREV_KEY);
    if (prev && prev.files) prev.files.forEach(function (f) {
      try { wanted[cacheKey(f)] = true; } catch (e) {}
    });
    return openCache().then(function (cache) {
      return cache.keys().then(function (keys) {
        return Promise.all(keys.filter(function (req) {
          return req.url.indexOf('__aether_patch__/') !== -1 && !wanted[req.url];
        }).map(function (req) { return cache.delete(req); }));
      });
    }).catch(function () {});
  }

  function sha256Hex(buffer) {
    if (!(typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest)) {
      return Promise.resolve(null);
    }
    return crypto.subtle.digest('SHA-256', buffer).then(function (hash) {
      return Array.prototype.map.call(new Uint8Array(hash), function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
    }).catch(function () { return null; });
  }

  function normEtag(tag) {
    return tag ? String(tag).replace(/^W\//, '').trim() : tag;
  }

  // Partial downloads kept across retries/Refresh taps in this session:
  // a dropped 210 MB stream resumes from the chunks it already has
  // instead of restarting from 0% (a page reload used to throw the
  // partial away, so on a slow connection the bar never finished).
  var partials = {}; // key -> { out, loaded, chunks, noRange, gen }

  // Stream a file into ONE preallocated buffer as parallel 2 MiB Range
  // chunks (4 at a time for the world package). Sequential 4 MiB ranges
  // made the bar sit frozen for tens of seconds per chunk on hosts that
  // buffer each range response before delivering it, and a single
  // connection is throttled hard by some webviews/CDNs — parallel
  // smaller ranges move the bar in small frequent steps and finish far
  // sooner. Progress counts every byte received across all chunks.
  // If the server ignores Range (200 = whole file) or answers ranges
  // with an encoded body that cannot be sliced, fall back to streaming
  // the whole body once.
  function fetchFile(file, onChunk) {
    var CHUNK = 2 * 1024 * 1024;
    var part = partials[file.key];
    if (!part || !part.chunks || part.out.length !== file.size) {
      var chunks = [];
      for (var s = 0; s < file.size; s += CHUNK) {
        chunks.push({ start: s, end: Math.min(file.size, s + CHUNK), got: 0, claimed: false });
      }
      part = { out: new Uint8Array(file.size), loaded: 0, chunks: chunks,
               noRange: false, wholeClaimed: false, gen: 0 };
      partials[file.key] = part;
    }
    var out = part.out;
    part.failed = false;
    var controllers = [];
    // Heartbeat: even while a chunk is connecting/retrying, report in
    // every second so the bar text stays live and the stall watchdog
    // knows the stream is alive rather than reloading the page.
    var heartbeat = setInterval(function () {
      try { onChunk(part.loaded); } catch (e) {}
    }, 1000);
    try { onChunk(part.loaded); } catch (e) {}

    function fileUrl() {
      return file.url + (file.url.indexOf('?') === -1 ? '?' : '&') +
        'v=' + file.version;
    }
    function waitRetry(failures) {
      return new Promise(function (resolve) {
        var delay = Math.min(8000, 1000 * failures);
        if (typeof navigator !== 'undefined' && navigator.onLine === false &&
            typeof window !== 'undefined' && window.addEventListener) {
          var done = false;
          var wake = function () {
            if (done) return; done = true;
            try { window.removeEventListener('online', wake); } catch (e) {}
            setTimeout(resolve, 500);
          };
          window.addEventListener('online', wake);
          setTimeout(wake, 60000); // never wait forever on a lying flag
        } else {
          setTimeout(resolve, delay);
        }
      });
    }
    // Stream a response body into out[destStart..destEnd), counting
    // progress. `gen` invalidates writers from before a whole-file
    // fallback reset so they cannot double-count bytes.
    function streamInto(res, destStart, destEnd, gen, armStallTimer, disarm, onAccept) {
      var written = 0;
      function accept(bytes) {
        if (gen !== part.gen) throw new Error('superseded');
        if (destStart + written + bytes.length > destEnd) {
          throw new Error(file.label + ' size mismatch — check connection and retry.');
        }
        out.set(bytes, destStart + written);
        written += bytes.length;
        part.loaded += bytes.length;
        if (onAccept) onAccept(bytes.length);
        try { onChunk(part.loaded); } catch (e) {}
      }
      if (!res.body || !res.body.getReader) {
        return res.arrayBuffer().then(function (buf) {
          disarm();
          accept(new Uint8Array(buf));
          return written;
        });
      }
      var reader = res.body.getReader();
      function pump() {
        return reader.read().then(function (step) {
          if (step.done) { disarm(); return written; }
          armStallTimer();
          accept(step.value);
          return pump();
        });
      }
      return pump();
    }
    function makeRequest(headers) {
      var controller = null;
      var stallTimer = null;
      var opts = { cache: 'default', headers: headers };
      try {
        if (typeof AbortController !== 'undefined') {
          controller = new AbortController();
          opts.signal = controller.signal;
          controllers.push(controller);
        }
      } catch (e) { controller = null; }
      function armStallTimer() {
        if (!controller) return;
        if (stallTimer) clearTimeout(stallTimer);
        // No bytes for 25s = stalled connection: abort and resume.
        stallTimer = setTimeout(function () {
          try { controller.abort(); } catch (e) {}
        }, 25000);
      }
      function disarm() { if (stallTimer) { clearTimeout(stallTimer); stallTimer = null; } }
      armStallTimer();
      return { opts: opts, arm: armStallTimer, disarm: disarm, controller: controller };
    }
    // Switch to one whole-file stream (Range ignored / encoded ranges).
    // Returns a promise for the full buffer, or null if another worker
    // already claimed the whole-file stream.
    function wholeStream(existingRes, req) {
      if (part.wholeClaimed) {
        try { if (existingRes && existingRes.body && existingRes.body.cancel) existingRes.body.cancel(); } catch (e) {}
        if (req) req.disarm();
        return null;
      }
      part.wholeClaimed = true;
      part.noRange = true;
      part.gen++;
      var gen = part.gen;
      part.loaded = 0;
      part.chunks.forEach(function (c) { c.got = 0; });
      try { onChunk(0); } catch (e) {}
      controllers.forEach(function (c) {
        if (req && c === req.controller) return;
        try { c.abort(); } catch (e) {}
      });
      controllers = req && req.controller ? [req.controller] : [];
      var attemptWhole = function (res, r) {
        return streamInto(res, 0, file.size, gen, r.arm, r.disarm).then(function () {
          if (part.loaded !== file.size) {
            throw new Error(file.label + ' stream ended early (' +
              part.loaded + ' of ' + file.size + ' bytes)');
          }
          part.chunks.forEach(function (c) { c.got = c.end - c.start; });
          return out.buffer;
        });
      };
      if (existingRes) return attemptWhole(existingRes, req);
      var r2 = makeRequest({});
      return fetch(fileUrl(), r2.opts).then(function (res) {
        if (!res.ok) { r2.disarm(); throw new Error(file.label + ' stream failed (' + res.status + ')'); }
        return attemptWhole(res, r2);
      });
    }
    function fetchChunk(chunk, failures) {
      if (part.noRange) return Promise.resolve(null);
      var start = chunk.start + chunk.got;
      if (start >= chunk.end) return Promise.resolve(null);
      var gen = part.gen;
      var req = makeRequest({ Range: 'bytes=' + start + '-' + (chunk.end - 1) });
      return fetch(fileUrl(), req.opts).then(function (res) {
        var encoding = res.headers && res.headers.get &&
          res.headers.get('content-encoding');
        if (res.status === 206 && encoding &&
            encoding.toLowerCase() !== 'identity') {
          // Encoded partial bodies cannot be sliced at our offset.
          try { if (res.body && res.body.cancel) res.body.cancel(); } catch (e) {}
          req.disarm();
          return wholeStream(null, null);
        }
        if (res.status === 200) {
          // Range ignored: this response is the whole file.
          return wholeStream(res, req);
        }
        if (res.status !== 206) {
          req.disarm();
          throw new Error(file.label + ' stream failed (' + res.status + ')');
        }
        return streamInto(res, start, chunk.end, gen, req.arm, req.disarm,
          function (n) { chunk.got += n; })
          .then(function (written) {
            if (chunk.start + chunk.got < chunk.end) {
              // Short read: resume the rest of this chunk.
              return fetchChunk(chunk, failures);
            }
            return null;
          });
      }).catch(function (err) {
        req.disarm();
        var msg = (err && err.message) || '';
        if (part.noRange || part.failed || msg === 'superseded') return null;
        if (msg.indexOf('size mismatch') !== -1) throw err;
        failures++;
        // Fail fast while still at 0 bytes: if the host/webview refuses
        // this file outright, surface it in seconds so the direct-load
        // fallback (and the player) are not left staring at a frozen
        // 0% bar through a dozen retries. Once bytes are flowing, be
        // patient — drops resume from the chunk offset reached.
        var limit = part.loaded === 0 ? 4 : 8;
        if (failures >= limit) {
          throw new Error(file.label + ' could not finish streaming (' +
            Math.round(part.loaded / file.size * 100) + '% downloaded). ' +
            'Check Wi-Fi and tap Refresh, right of the loading bar, to ' +
            'retry — it resumes where it left off.');
        }
        try {
          console.warn('[PatchCache] ' + file.key + ' chunk at ' + chunk.start +
            ' attempt ' + failures + ' failed (' + msg + ') — resuming');
        } catch (e) {}
        try { onChunk(part.loaded); } catch (e) {}
        return waitRetry(failures).then(function () {
          return fetchChunk(chunk, failures);
        });
      });
    }
    function worker() {
      if (part.noRange) return Promise.resolve(null);
      var chunk = null;
      for (var i = 0; i < part.chunks.length; i++) {
        var c = part.chunks[i];
        if (!c.claimed && c.start + c.got < c.end) { chunk = c; break; }
      }
      if (!chunk) return Promise.resolve(null);
      chunk.claimed = true;
      return fetchChunk(chunk, 0).then(function () {
        chunk.claimed = false;
        return worker();
      }, function (err) {
        chunk.claimed = false;
        throw err;
      });
    }
    var concurrency = file.size > 8 * 1024 * 1024 ? 4
      : file.size > 1024 * 1024 ? 2 : 1;
    var workers = [];
    for (var w = 0; w < concurrency; w++) workers.push(worker());
    return Promise.all(workers).then(function () {
      clearInterval(heartbeat);
      if (part.loaded !== file.size) {
        throw new Error(file.label + ' stream ended early (' +
          part.loaded + ' of ' + file.size + ' bytes)');
      }
      delete partials[file.key];
      if (!file.sha256 || file.verifyHash === false) return out.buffer;
      return sha256Hex(out.buffer).then(function (hex) {
        if (hex && hex !== file.sha256) {
          throw new Error(file.label + ' failed its integrity check — retry the stream.');
        }
        return out.buffer;
      });
    }, function (err) {
      clearInterval(heartbeat);
      part.failed = true;
      controllers.forEach(function (c) { try { c.abort(); } catch (e) {} });
      // Keep `partials[file.key]`: Refresh / Enter World resumes here.
      throw err;
    });
  }

  function requestPersist() {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
        return navigator.storage.persist().then(function (granted) {
          state.persisted = !!granted;
          emit();
          return granted;
        }).catch(function () { return false; });
      }
    } catch (e) {}
    return Promise.resolve(false);
  }

  function refreshEstimate() {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
        return navigator.storage.estimate().then(function (est) {
          state.estimate = est || null;
          emit();
          return est;
        }).catch(function () { return null; });
      }
    } catch (e) {}
    return Promise.resolve(null);
  }

  /**
   * Make every manifest file available as an ArrayBuffer, streaming only
   * what is missing or changed. Safe to call repeatedly / concurrently.
   * Resolves { buffers, fromCache, stored }.
   */
  function buffersComplete() {
    return MANIFEST.files.every(function (f) { return !!buffers[f.key]; });
  }
  function ensure() {
    // A stream already in flight is shared, never duplicated: a second
    // ensure() (Enter World / Refresh while streaming) used to spawn a
    // competing download of the same 210 MB file.
    if (ensuring && !ensuringSettled) return ensuring;
    if (ensuring && buffersComplete()) return ensuring;
    if (ensuring && !buffersComplete()) { ensuring = null; checked = null; }
    ensuringSettled = false;
    requestPersist();
    // Drive the loading bar on its own 1s heartbeat too, so the bar and
    // its MB/% text keep moving even if chunk callbacks are throttled
    // by the webview while a cover/dialog is up.
    var renderTimer = setInterval(function () {
      if (state.status === 'streaming' || state.status === 'patching') emit();
    }, 1000);
    var stopRenderTimer = function () { clearInterval(renderTimer); };
    ensuring = Promise.resolve().then(check).then(function (info) {
      var isPatch = info.stale && !info.all;
      var doneBytes = 0;
      MANIFEST.files.forEach(function (f) { if (info.present[f.key]) doneBytes += f.size; });
      state.loaded = doneBytes;
      if (!info.all) {
        setStatus(isPatch ? 'patching' : 'streaming',
          isPatch ? 'Update found — downloading the patch…' :
            'Streaming world files in the background…');
      } else if (!buffersComplete()) {
        // Cached on device: reading 210 MB back still takes a while on
        // a phone, so drive the bar with real read progress instead of
        // sitting at 3% and then jumping to engine start.
        state.loaded = 0;
        setStatus('streaming', 'Loading world files from this device — no download…');
      }
      var chain = Promise.resolve();
      MANIFEST.files.forEach(function (file) {
        chain = chain.then(function () {
          var backend = info.present[file.key];
          if (backend) {
            return readStored(file, backend).then(function (buffer) {
              if (buffer.byteLength !== file.size) throw new Error('stored size mismatch');
              buffers[file.key] = buffer;
              if (info.all) {
                state.loaded = Math.min(state.total, state.loaded + file.size);
                emit();
              }
              state.backend = backend === 'memory' ? state.backend : backend;
            }).catch(function () {
              // Evicted/corrupt between check and read: stream it again.
              info.present[file.key] = null;
              if (!info.all) state.loaded = Math.max(0, state.loaded - file.size);
              return downloadOne(file, isPatch);
            });
          }
          return downloadOne(file, isPatch);
        });
      });
      function downloadOne(file, patch) {
        var base = state.loaded;
        setStatus(patch ? 'patching' : 'streaming',
          (patch ? 'Downloading patch: ' : 'Streaming ') + file.label.toLowerCase() + '…');
        var lastEmit = 0;
        return fetchFile(file, function (loaded) {
          state.loaded = Math.min(state.total, base + loaded);
          // Chunks can arrive thousands of times a second on fast
          // same-origin hosting; repainting the bar for each one janks
          // the title screen on phones. 4 updates/sec is plenty.
          var now = Date.now();
          if (now - lastEmit >= 250 || loaded >= file.size) {
            lastEmit = now;
            emit();
          }
        }).then(function (buffer) {
          buffers[file.key] = buffer;
          state.loaded = Math.min(state.total, base + file.size);
          emit();
          // Cache in the BACKGROUND: writing 210 MB to device storage
          // must never block (or break) entering the world. The buffer
          // is freed once both the store and the engine are done with it.
          // Writing 210 MB to Cache Storage while the engine is
          // unpacking/compiling starves the main thread and freezes
          // the bar at "Almost ready" — hold big stores until the
          // engine is up (45s cap so the cache still lands).
          var storeGate = file.size > 20 * 1024 * 1024
            ? new Promise(function (resolve) {
                var waited = 0;
                var iv = setInterval(function () {
                  waited += 500;
                  if ((typeof window !== 'undefined' && window.muEngineReady) ||
                      waited >= 45000) { clearInterval(iv); resolve(); }
                }, 500);
              })
            : Promise.resolve();
          pendingStores[file.key] = storeGate
            .then(function () { return store(file, buffer); })
            .then(function (backend) {
              if (backend === 'memory') state.stored = false;
              else { state.backend = backend; if (state.stored !== false) state.stored = true; }
              emit();
              return backend;
            })
            .catch(function () { state.stored = false; emit(); return 'memory'; })
            .then(function (backend) {
              delete pendingStores[file.key];
              if (releaseWanted[file.key]) delete buffers[file.key];
              return backend;
            });
        });
      }
      return chain.then(function () {
        return pruneStale();
      }).then(function () {
        state.loaded = state.total;
        setStatus('ready', state.fromCache && info.all
          ? 'Game files loaded from this device — no download.'
          : state.stored === false
            ? 'World files ready for this session. This browser could not store them, so they will stream again next visit.'
            : 'World files ready — caching on this device in the background; only updates/patches will re-download.');
        refreshEstimate();
        ensuringSettled = true;
        stopRenderTimer();
        return { buffers: buffers, fromCache: info.all, stored: state.stored };
      });
    }).catch(function (err) {
      stopRenderTimer();
      ensuringSettled = true;
      ensuring = null; // allow retry (e.g. Enter World again)
      checked = null;
      setStatus('error', (err && err.message) || 'Streaming failed — check Wi-Fi and retry.');
      throw err;
    });
    return ensuring;
  }


  // Diagnostics/repair: verify every cached file (size for all, SHA-256
  // for the small engine/server files), delete corrupted entries so the
  // next Play/Refresh re-streams only those, and report per file.
  function deleteStored(file) {
    var jobs = [];
    if (hasCacheStorage()) {
      jobs.push(openCache().then(function (cache) {
        return cache.delete(cacheKey(file));
      }).catch(function () { return false; }));
    }
    jobs.push(idb().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(['files', 'meta'], 'readwrite');
          tx.objectStore('files').delete(file.key);
          tx.objectStore('meta').delete(file.key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    }).catch(function () { return false; }));
    delete buffers[file.key];
    return Promise.all(jobs);
  }
  function verify() {
    return Promise.resolve().then(check).then(function (info) {
      var results = [];
      var chain = Promise.resolve();
      MANIFEST.files.forEach(function (file) {
        chain = chain.then(function () {
          var backend = info.present[file.key];
          if (!backend) {
            results.push({ key: file.key, label: file.label, status: 'missing',
              detail: 'not cached yet — streams on next Play' });
            return null;
          }
          return readStored(file, backend).then(function (buffer) {
            if (!buffer || buffer.byteLength !== file.size) {
              return deleteStored(file).then(function () {
                checked = null; ensuring = null;
                results.push({ key: file.key, label: file.label, status: 'repaired',
                  detail: 'corrupted size — entry cleared, will re-stream' });
              });
            }
            if (file.sha256 && file.verifyHash !== false) {
              return sha256Hex(buffer).then(function (hex) {
                if (hex && hex !== file.sha256) {
                  return deleteStored(file).then(function () {
                    checked = null; ensuring = null;
                    results.push({ key: file.key, label: file.label, status: 'repaired',
                      detail: 'hash mismatch — entry cleared, will re-stream' });
                  });
                }
                results.push({ key: file.key, label: file.label, status: 'ok',
                  detail: 'size + SHA-256 verified (' + backend + ')' });
              });
            }
            results.push({ key: file.key, label: file.label, status: 'ok',
              detail: 'size verified, ' + mb(file.size) + ' MB (' + backend + ')' });
            return null;
          }).catch(function () {
            return deleteStored(file).then(function () {
              checked = null; ensuring = null;
              results.push({ key: file.key, label: file.label, status: 'repaired',
                detail: 'unreadable entry cleared, will re-stream' });
            });
          });
        });
      });
      return chain.then(function () { return results; });
    });
  }

  function clear() {
    buffers = {};
    partials = {};
    releaseWanted = {};
    checked = null;
    ensuring = null;
    state.loaded = 0;
    state.fromCache = false;
    state.stored = null;
    var jobs = [idbDeleteAll()];
    shellCaching = null;
    state.shellCached = 0;
    if (hasCacheStorage()) {
      try {
        jobs.push(Promise.resolve(caches.delete(CACHE_NAME))
          .catch(function () { return false; }));
        jobs.push(Promise.resolve(caches.delete(SHELL_CACHE_NAME))
          .catch(function () { return false; }));
      } catch (e) { cacheBroken = true; }
    }
    return Promise.all(jobs).then(function () {
      setStatus('cleared',
        'Cached game files cleared. They will stream again next time you press Play; saves are untouched.');
      refreshEstimate();
      return true;
    });
  }

  // ── UI ────────────────────────────────────────────────────────────────────
  function el(id) {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  }
  function statusLine() {
    if (state.status === 'streaming' || state.status === 'patching') {
      return state.message + ' ' + mb(state.loaded) + ' / ' + mb(state.total) +
        ' MB (' + pct() + '%) — homepage, realms and character creation stay usable.';
    }
    return state.message;
  }
  function render() {
    var title = el('muPatchStatus');
    if (title) title.textContent = statusLine();
    var home = el('muHomePatchStatus');
    if (home) home.textContent = statusLine();
    var opt = el('muCacheStatus');
    if (opt) opt.textContent = statusLine();
    var detail = el('muCacheDetail');
    if (detail) {
      var bits = ['Patch ' + MANIFEST.patch + ' · ' + mb(TOTAL_SIZE) + ' MB of game files',
        'shell/loading assets cached on device ' + state.shellCached + '/' + state.shellTotal];
      if (state.backend) bits.push('stored via ' +
        (state.backend === 'cache' ? 'Cache Storage' : 'IndexedDB'));
      if (state.persisted === true) bits.push('persistent storage granted');
      else if (state.persisted === false) bits.push('persistent storage not granted (browser may evict under pressure)');
      if (state.estimate && state.estimate.quota) {
        bits.push('device storage ' + mb(state.estimate.usage || 0) + ' / ' +
          mb(state.estimate.quota) + ' MB used');
      }
      detail.textContent = bits.join(' · ') + '.';
    }
    // Drive the title loading bar with real bytes + speed while streaming.
    if ((state.status === 'streaming' || state.status === 'patching') &&
        typeof window !== 'undefined' && window.setPreloaderProgress) {
      // Rolling-window speed from actual byte gains. The old EMA decayed
      // toward zero on every heartbeat render between chunk arrivals,
      // showing "0.0 MB/s · ~88822s left" while bytes were flowing.
      var now = Date.now();
      if (!render._samples || state.loaded < render._lastLoaded) {
        render._samples = [];
      }
      render._lastLoaded = state.loaded;
      var samples = render._samples;
      if (!samples.length || state.loaded > samples[samples.length - 1].loaded) {
        samples.push({ t: now, loaded: state.loaded });
      }
      while (samples.length > 2 && now - samples[0].t > 15000) samples.shift();
      var speedBps = 0;
      if (samples.length > 1) {
        var span = (now - samples[0].t) / 1000;
        var gain = state.loaded - samples[0].loaded;
        if (span >= 2 && gain > 0) speedBps = gain / span;
      }
      state.speedBps = speedBps;
      var speedTxt = '';
      if (speedBps >= 1024) {
        speedTxt = ' · ' + (speedBps >= 1024 * 1024
          ? mb(speedBps) + ' MB/s'
          : Math.round(speedBps / 1024) + ' KB/s');
        if (state.loaded < state.total) {
          var eta = Math.round((state.total - state.loaded) / speedBps);
          if (eta < 3600) {
            speedTxt += ' · ~' + (eta >= 60
              ? Math.floor(eta / 60) + 'm ' + (eta % 60) + 's'
              : eta + 's') + ' left';
          }
        }
      }
      window.setPreloaderProgress(Math.max(3, pct() * 0.9),
        state.status === 'patching' ? 'Downloading update/patch…' : 'Streaming world files…',
        mb(state.loaded) + ' / ' + mb(state.total) + ' MB (' + pct() + '%)' + speedTxt);
    }
  }


  // ── Patcher / update system ─────────────────────────────────────────────
  // On load (and from Options -> Check for updates) the patcher fetches
  // patch-manifest.json from the game server (Linode, same origin as the
  // deployed game; override with window.muPatchManifestUrl). That is a
  // few KB — web play still needs no upfront download. If the manifest
  // is unreachable (Space hosting, offline), the built-in manifest is
  // the fallback and the game is simply up to date. Applying a patch
  // downloads ONLY files whose version/size changed (hash-verified),
  // caches them under their new version keys, keeps the previous patch
  // for one-tap rollback, then prompts to restart.
  var APPLIED_KEY = 'aether_patch_applied_v1';
  var PREV_KEY = 'aether_patch_prev_v1';
  var update = {
    status: 'unknown', // unknown|checking|uptodate|available|applying|applied|error
    source: null,      // 'server' | 'local'
    remote: null, changed: [], message: ''
  };

  function lsGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try {
      if (val === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, val);
    } catch (e) {}
  }
  function manifestSnapshot() {
    return {
      patch: MANIFEST.patch, version: MANIFEST.version,
      build: MANIFEST.build, name: MANIFEST.name, notes: MANIFEST.notes,
      files: MANIFEST.files.map(function (f) {
        return { key: f.key, label: f.label, url: f.url, size: f.size,
          version: f.version, etag: f.etag, sha256: f.sha256,
          verifyHash: f.verifyHash };
      })
    };
  }
  function readStoredManifest(key) {
    var raw = lsGet(key);
    if (!raw) return null;
    try {
      var m = JSON.parse(raw);
      return (m && Array.isArray(m.files)) ? m : null;
    } catch (e) { return null; }
  }
  function applyManifest(m) {
    if (!m) return;
    if (m.patch) MANIFEST.patch = m.patch;
    if (m.version) MANIFEST.version = m.version;
    if (m.build) MANIFEST.build = m.build;
    if (m.name) MANIFEST.name = m.name;
    if (Array.isArray(m.notes)) MANIFEST.notes = m.notes;
    (m.files || []).forEach(function (rf) {
      for (var i = 0; i < MANIFEST.files.length; i++) {
        if (MANIFEST.files[i].key === rf.key) {
          var merged = Object.assign({}, MANIFEST.files[i], rf);
          // The world package is same-origin now. A patch manifest saved
          // by an older build must not point it back at the external
          // host whose dropped/blocked fetch interrupted loading.
          if (rf.key === 'shell_login.data' && rf.url &&
              rf.url.indexOf('andvolodko.github.io') !== -1) {
            merged.url = 'assets/shell_login.data';
            delete merged.etag;
          }
          MANIFEST.files[i] = merged;
          delete buffers[rf.key];
          break;
        }
      }
    });
    TOTAL_SIZE = MANIFEST.files.reduce(function (n, f) { return n + f.size; }, 0);
    state.total = TOTAL_SIZE;
    checked = null;
    ensuring = null;
  }
  // A patch applied in a previous visit stays applied.
  (function restoreApplied() {
    var applied = readStoredManifest(APPLIED_KEY);
    if (applied && applied.patch !== MANIFEST.patch) applyManifest(applied);
  })();

  function validRemoteFile(rf) {
    if (!rf || typeof rf.key !== 'string' || typeof rf.url !== 'string' ||
        typeof rf.version !== 'string' || !(rf.size > 0)) return false;
    // Only known game files, only https or same-origin relative URLs.
    var known = MANIFEST.files.some(function (f) { return f.key === rf.key; });
    if (!known) return false;
    return /^https:\/\//.test(rf.url) || !/^[a-z][a-z0-9+.-]*:/i.test(rf.url);
  }
  function diffManifest(remote) {
    var changed = [];
    (remote.files || []).forEach(function (rf) {
      if (!validRemoteFile(rf)) return;
      var local = null;
      MANIFEST.files.forEach(function (f) { if (f.key === rf.key) local = f; });
      if (local && (local.version !== rf.version || local.size !== rf.size)) {
        changed.push(rf);
      }
    });
    return changed;
  }

  var updatePromise = null;
  function checkForUpdates() {
    if (updatePromise) return updatePromise;
    if (update.status === 'applying') return Promise.resolve(update);
    update.status = 'checking';
    update.message = 'Checking for updates…';
    renderPatcher();
    // Patch server first (Linode serves the updated patch-manifest.json
    // with the game files), then the root copy, then built-in manifest.
    var urls = (typeof window !== 'undefined' && window.muPatchManifestUrl)
      ? [window.muPatchManifestUrl]
      : ['assets/patch-manifest.json', 'patch-manifest.json'];
    function fetchManifest(i) {
      if (i >= urls.length) return Promise.reject(new Error('no manifest'));
      var controller = null;
      var timer = null;
      var opts = { cache: 'no-store' };
      try {
        if (typeof AbortController !== 'undefined') {
          controller = new AbortController();
          opts.signal = controller.signal;
          timer = setTimeout(function () {
            try { controller.abort(); } catch (e) {}
          }, 8000);
        }
      } catch (e) {}
      return fetch(urls[i], opts).then(function (res) {
        if (timer) clearTimeout(timer);
        if (!res.ok) throw new Error('manifest ' + res.status);
        return res.json();
      }).catch(function (err) {
        if (timer) clearTimeout(timer);
        if (i + 1 < urls.length) return fetchManifest(i + 1);
        throw err;
      });
    }
    updatePromise = fetchManifest(0).then(function (remote) {
      if (!remote || !Array.isArray(remote.files)) throw new Error('bad manifest');
      update.source = 'server';
      update.remote = remote;
      update.changed = diffManifest(remote);
      if (update.changed.length) {
        update.status = 'available';
        update.message = 'Update available: ' +
          (remote.version || '') + ' ' + (remote.name ? '“' + remote.name + '” ' : '') +
          'patch ' + (remote.patch || '') + ' — ' + update.changed.length +
          ' file(s) changed (' +
          mb(update.changed.reduce(function (n, f) { return n + f.size; }, 0)) +
          ' MB to download).';
        if (typeof window !== 'undefined' && window.muShowToast) {
          window.muShowToast('Aether Online update available — see Options');
        }
      } else {
        update.status = 'uptodate';
        update.message = 'Up to date — ' + MANIFEST.version + ' · Build ' +
          MANIFEST.build + ' · patch ' + MANIFEST.patch + '.';
      }
      renderPatcher();
      return update;
    }).catch(function () {
      // Local fallback: no patch server reachable, built-in manifest wins.
      update.source = 'local';
      update.remote = null;
      update.changed = [];
      update.status = 'uptodate';
      update.message = 'Up to date — ' + MANIFEST.version + ' · Build ' +
        MANIFEST.build + ' · patch ' + MANIFEST.patch +
        ' (patch server unreachable, using built-in manifest).';
      renderPatcher();
      return update;
    });
    var done = function () { updatePromise = null; };
    updatePromise.then(done, done);
    return updatePromise;
  }

  function applyUpdate() {
    if (update.status !== 'available' || !update.remote) {
      return Promise.resolve(update);
    }
    var prev = manifestSnapshot();
    lsSet(PREV_KEY, JSON.stringify(prev));
    update.status = 'applying';
    update.message = 'Downloading patch — only changed files…';
    renderPatcher();
    applyManifest(update.remote);
    return ensure().then(function () {
      lsSet(APPLIED_KEY, JSON.stringify(manifestSnapshot()));
      update.status = 'applied';
      update.changed = [];
      update.message = 'Patch ' + MANIFEST.patch +
        ' applied and verified. Restart to play the new build.';
      renderPatcher();
      return update;
    }).catch(function (err) {
      // Failed patch: roll the manifest back so the game still loads.
      applyManifest(prev);
      lsSet(APPLIED_KEY, null);
      update.status = 'error';
      update.message = 'Patch failed (' + ((err && err.message) || 'network') +
        ') — rolled back to patch ' + MANIFEST.patch + '. Tap Check to retry.';
      renderPatcher();
      return update;
    });
  }

  function rollback() {
    var prev = readStoredManifest(PREV_KEY);
    if (!prev) {
      update.message = 'No previous patch stored on this device to roll back to.';
      renderPatcher();
      return Promise.resolve(update);
    }
    update.status = 'applying';
    update.message = 'Rolling back to patch ' + prev.patch + '…';
    renderPatcher();
    applyManifest(prev);
    lsSet(APPLIED_KEY, null);
    lsSet(PREV_KEY, null);
    return ensure().then(function () {
      update.status = 'applied';
      update.message = 'Rolled back to patch ' + MANIFEST.patch +
        '. Restart to play.';
      renderPatcher();
      return update;
    }).catch(function (err) {
      update.status = 'error';
      update.message = 'Rollback stream failed (' +
        ((err && err.message) || 'network') + ') — check Wi-Fi and retry.';
      renderPatcher();
      return update;
    });
  }

  function renderPatcher() {
    var statusEl = el('muPatcherStatus');
    if (statusEl) {
      statusEl.textContent = update.message ||
        ('Patch ' + MANIFEST.patch + ' · ' + MANIFEST.version +
         ' · Build ' + MANIFEST.build);
    }
    var notesEl = el('muPatcherNotes');
    if (notesEl) {
      var notes = (update.remote && Array.isArray(update.remote.notes) &&
          update.changed.length)
        ? update.remote.notes : (MANIFEST.notes || []);
      notesEl.innerHTML = '';
      notes.forEach(function (n) {
        var li = document.createElement('li');
        li.textContent = n;
        notesEl.appendChild(li);
      });
    }
    var bar = el('muPatcherBarFill');
    if (bar) {
      var pctNow = (state.status === 'streaming' || state.status === 'patching')
        ? pct() : (update.status === 'applied' ? 100 : 0);
      bar.style.width = pctNow + '%';
    }
    var applyBtn = el('muPatchApply');
    if (applyBtn) applyBtn.hidden = update.status !== 'available';
    var restartBtn = el('muPatchRestart');
    if (restartBtn) restartBtn.hidden = update.status !== 'applied';
    var rollbackBtn = el('muPatchRollback');
    if (rollbackBtn) rollbackBtn.hidden = !readStoredManifest(PREV_KEY);
    var checkBtn = el('muPatchCheck');
    if (checkBtn) {
      checkBtn.disabled = update.status === 'checking' ||
        update.status === 'applying';
      checkBtn.textContent = update.status === 'checking'
        ? 'Checking…' : 'Check for updates';
    }
  }
  function bindPatcher() {
    var checkBtn = el('muPatchCheck');
    if (checkBtn && !checkBtn._bound) {
      checkBtn._bound = true;
      checkBtn.addEventListener('click', function () { checkForUpdates(); });
    }
    var applyBtn = el('muPatchApply');
    if (applyBtn && !applyBtn._bound) {
      applyBtn._bound = true;
      applyBtn.addEventListener('click', function () { applyUpdate(); });
    }
    var rollbackBtn = el('muPatchRollback');
    if (rollbackBtn && !rollbackBtn._bound) {
      rollbackBtn._bound = true;
      rollbackBtn.addEventListener('click', function () { rollback(); });
    }
    var restartBtn = el('muPatchRestart');
    if (restartBtn && !restartBtn._bound) {
      restartBtn._bound = true;
      restartBtn.addEventListener('click', function () {
        try { location.reload(); } catch (e) {}
      });
    }
    renderPatcher();
  }
  listeners.push(renderPatcher);

  var api = {
    manifest: MANIFEST,
    state: state,
    check: check,
    ensure: ensure,
    clear: clear,
    update: update,
    checkForUpdates: checkForUpdates,
    applyUpdate: applyUpdate,
    rollback: rollback,
    requestPersist: requestPersist,
    refreshEstimate: refreshEstimate,
    getBuffer: function (key) { return buffers[key] || null; },
    // The engine has consumed this file: free its buffer once the
    // background cache-write finishes, instead of holding 210 MB in
    // memory for the whole session (a phone tab-crash risk in-world).
    release: function (key) {
      releaseWanted[key] = true;
      if (!pendingStores[key]) delete buffers[key];
    },
    cacheShellAssets: cacheShellAssets,
    verify: verify,
    manifest: MANIFEST,
    shellAssets: SHELL_ASSETS.slice(),
    isLoading: function () {
      return state.status === 'checking' || state.status === 'streaming' ||
        state.status === 'patching';
    },
    onChange: function (fn) { listeners.push(fn); }
  };
  if (typeof window !== 'undefined') window.muPatch = api;

  // On load: check only — no network, no forced download. The stream starts
  // when the player presses Play / Enter World (see muBootEngine in app.js).
  if (typeof document !== 'undefined' && document.addEventListener) {
    var kick = function () {
      try { bindPatcher(); } catch (e) {}
      try { check(); } catch (e) {}
      // Manifest check only (a few KB): no game files download here.
      try { checkForUpdates(); } catch (e) {}
      try { refreshEstimate(); } catch (e) {}
      try { render(); } catch (e) {}
      // Shell/loading assets: cache on device after first paint so repeat
      // visits are instant; unchanged versions are skipped, no download.
      setTimeout(function () { try { cacheShellAssets(); } catch (e) {} }, 1200);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', kick);
    } else {
      kick();
    }
  }
})();
