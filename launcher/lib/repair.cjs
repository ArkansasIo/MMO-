'use strict';
/* Auto-fix debug / Repair system (Windows / macOS / Linux — same code).
   Diagnostics: config URLs, game URL reachability, patch manifest,
   cache dir writability, free storage, installed-manifest integrity,
   cached-file SHA-256 hashes, stale partial downloads.
   Safe auto-fixes only: reset invalid URLs to defaults, fall back
   https->http when the live site has no HTTPS yet (reported loudly),
   re-derive the manifest URL from the game origin, quarantine a corrupt
   installed-manifest, delete corrupt/partial cached files and
   re-download only the changed/missing ones via the patch system.
   Never touches saves or settings beyond the URL fixes above. */
const fs = require('fs');
const path = require('path');
const { sha256File, checkAndPatch } = require('./patch.cjs');

const TIMEOUT_MS = 6000;

async function probe(url, fetchImpl) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { cache: 'no-store', signal: ctl.signal, redirect: 'follow' });
    return { ok: res.ok, status: res.status, res };
  } catch (e) {
    return { ok: false, status: 0, error: String((e && e.message) || e) };
  } finally { clearTimeout(t); }
}

function validUrl(u) {
  try { const x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:'; }
  catch (_) { return false; }
}

/* Resolve a manifest file path safely inside cacheDir (no traversal). */
function safeDest(cacheDir, rel) {
  const dest = path.resolve(cacheDir, String(rel || ''));
  const root = path.resolve(cacheDir);
  return dest === root || dest.startsWith(root + path.sep) ? dest : null;
}

function walkParts(dir, out) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkParts(p, out);
    else if (e.name.endsWith('.part')) out.push(p);
  }
  return out;
}

/**
 * Run diagnostics + safe auto-fixes.
 * @returns {Promise<{ok:boolean, checks:Array, fixes:string[], config:object,
 *   configChanged:boolean, patch:object|null}>}
 */
async function runRepair({ config, defaults, cacheDir, onProgress, fetchImpl = fetch }) {
  const checks = [];
  const fixes = [];
  const cfg = { ...config };
  let configChanged = false;
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });

  /* 1. Config URLs valid? Reset invalid ones to defaults. */
  for (const [key, label] of [['gameUrl', 'Game URL'], ['manifestUrl', 'Patch manifest URL']]) {
    if (!validUrl(cfg[key])) {
      add(key, label, 'fixed', `"${cfg[key]}" is not a valid http(s) URL — reset to ${defaults[key]}`);
      cfg[key] = defaults[key]; configChanged = true; fixes.push(`Reset ${label}`);
    }
  }

  /* 2. Game URL reachable? https->http fallback if HTTPS is not live yet. */
  let game = await probe(cfg.gameUrl, fetchImpl);
  if (game.ok) {
    add('gameUrl', 'Game site', 'ok', `${cfg.gameUrl} responded HTTP ${game.status}`);
  } else if (cfg.gameUrl.startsWith('https://')) {
    const httpUrl = 'http://' + cfg.gameUrl.slice('https://'.length);
    const alt = await probe(httpUrl, fetchImpl);
    if (alt.ok) {
      add('gameUrl', 'Game site', 'fixed',
        `HTTPS not reachable yet (${game.error || 'HTTP ' + game.status}) — switched to ${httpUrl} (HTTP ${alt.status}). Switch back in Settings once HTTPS is live.`);
      cfg.gameUrl = httpUrl; configChanged = true; fixes.push('Game URL https→http fallback');
      game = alt;
    } else {
      add('gameUrl', 'Game site', 'error',
        `${cfg.gameUrl} unreachable (${game.error || 'HTTP ' + game.status}); http fallback also failed (${alt.error || 'HTTP ' + alt.status})`);
    }
  } else {
    add('gameUrl', 'Game site', 'error', `${cfg.gameUrl} unreachable (${game.error || 'HTTP ' + game.status})`);
  }

  /* 3. Patch manifest reachable + valid JSON? Re-derive from game origin. */
  let manifest = null;
  const tryManifest = async (url) => {
    const r = await probe(url, fetchImpl);
    if (!r.ok) return { error: r.error || `HTTP ${r.status}` };
    try { return { manifest: await r.res.json() }; }
    catch (e) { return { error: 'invalid JSON: ' + e.message }; }
  };
  let m = await tryManifest(cfg.manifestUrl);
  if (!m.manifest && validUrl(cfg.gameUrl)) {
    const derived = new URL('/patch-manifest.json', cfg.gameUrl).href;
    if (derived !== cfg.manifestUrl) {
      const d = await tryManifest(derived);
      if (d.manifest) {
        add('manifest', 'Patch manifest', 'fixed',
          `${cfg.manifestUrl} failed (${m.error}) — using ${derived}`);
        cfg.manifestUrl = derived; configChanged = true; fixes.push('Manifest URL re-derived');
        m = d;
      }
    }
  }
  if (m.manifest) {
    manifest = m.manifest;
    add('manifest', 'Patch manifest', 'ok',
      `v${manifest.version || '?'}${manifest.build ? ' build ' + manifest.build : ''}, ${(manifest.files || []).length} file(s)`);
  } else {
    add('manifest', 'Patch manifest', 'warn',
      `${cfg.manifestUrl} unreachable (${m.error}) — Play still works (web version streams)`);
  }

  /* 4. Cache dir exists + writable; free storage. */
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    const probeFile = path.join(cacheDir, '.repair-probe');
    fs.writeFileSync(probeFile, 'ok'); fs.rmSync(probeFile, { force: true });
    add('cache', 'Cache folder', 'ok', cacheDir);
  } catch (e) {
    add('cache', 'Cache folder', 'error', `Not writable: ${e.message}`);
  }
  try {
    const st = fs.statfsSync(cacheDir);
    const freeMb = Math.floor((st.bavail * st.bsize) / 1048576);
    add('storage', 'Free storage', freeMb < 500 ? 'warn' : 'ok',
      `${freeMb.toLocaleString()} MB free${freeMb < 500 ? ' — low; the world download is ~210 MB' : ''}`);
  } catch (_) { /* statfs unavailable on some platforms — skip */ }

  /* 5. Stale partial downloads. */
  const parts = walkParts(cacheDir, []);
  if (parts.length) {
    for (const p of parts) fs.rmSync(p, { force: true });
    add('partials', 'Partial downloads', 'fixed', `Removed ${parts.length} stale .part file(s)`);
    fixes.push('Removed partial downloads');
  } else add('partials', 'Partial downloads', 'ok', 'None');

  /* 6. Installed manifest integrity + cached-file hashes. */
  const installedPath = path.join(cacheDir, 'installed-manifest.json');
  let installed = null;
  if (fs.existsSync(installedPath)) {
    try { installed = JSON.parse(fs.readFileSync(installedPath, 'utf8')); }
    catch (e) {
      const quarantine = installedPath + '.corrupt-' + Date.now();
      fs.renameSync(installedPath, quarantine);
      add('installed', 'Installed manifest', 'fixed',
        `Corrupt (${e.message}) — quarantined to ${path.basename(quarantine)}, will re-verify on patch check`);
      fixes.push('Quarantined corrupt installed-manifest');
    }
  } else {
    add('installed', 'Installed manifest', 'warn', 'None yet — first patch check will create it');
  }
  const known = (manifest && manifest.files) || (installed && installed.files) || [];
  if (known.length) {
    let good = 0; const bad = [];
    for (const f of known) {
      const dest = safeDest(cacheDir, f.path);
      if (!dest) { bad.push(`${f.path} (unsafe path, skipped)`); continue; }
      if (!fs.existsSync(dest)) { bad.push(`${f.path} (missing)`); continue; }
      const hash = await sha256File(dest);
      if (f.sha256 && hash !== String(f.sha256).toLowerCase()) {
        fs.rmSync(dest, { force: true });
        bad.push(`${f.path} (hash mismatch, deleted)`);
      } else good++;
    }
    if (bad.length) {
      add('hashes', 'Cached file hashes', 'fixed',
        `${good} OK; repaired: ${bad.join(', ')}`);
      fixes.push('Deleted corrupt/missing cached files for re-download');
    } else add('hashes', 'Cached file hashes', 'ok', `${good} file(s) verified by SHA-256`);
  } else {
    add('hashes', 'Cached file hashes', 'ok', 'No cached patch files to verify');
  }

  /* 7. Re-download only missing/changed files via the patch system. */
  let patch = null;
  if (manifest) {
    try {
      patch = await checkAndPatch({ manifestUrl: cfg.manifestUrl, cacheDir, onProgress });
      if (patch.status === 'patched') {
        add('patch', 'Patch re-download', 'fixed',
          `Downloaded ${patch.downloaded.length} file(s): ${patch.downloaded.join(', ')}`);
        fixes.push('Re-downloaded changed/missing files');
      } else if (patch.status === 'up-to-date') {
        add('patch', 'Patch re-download', 'ok', 'Everything already cached — nothing re-downloaded');
      } else {
        add('patch', 'Patch re-download', 'warn', patch.error || patch.status);
      }
    } catch (e) {
      add('patch', 'Patch re-download', 'error', String((e && e.message) || e));
    }
  }

  const ok = !checks.some((c) => c.status === 'error');
  return { ok, checks, fixes, config: cfg, configChanged, patch };
}

module.exports = { runRepair, validUrl, safeDest };
