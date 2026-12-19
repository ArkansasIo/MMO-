'use strict';
/* Aether Online patch manifest core — no dependencies, Node >= 18.
   Manifest format (backward-compatible with the launcher's lib/patch.cjs,
   which reads version/build/name/files and ignores extra fields):
   {
     "game": "Aether Online: Lorencia — Solo Classic",
     "id": "AO-LOR-001",
     "version": "1.0.1", "build": "2026.12.19", "name": "Patch name",
     "channel": "live", "released": "2026-12-19T00:00:00.000Z",
     "notes": "patch-notes/1.0.1.md",            // optional, relative or URL
     "files": [
       { "path": "shell_login.data",
         "url": "https://aethervaleonline.duckdns.org/shell_login.data",
         "sha256": "<64 hex>", "size": 219797510 }
     ]
   }
   Rule for players: a cached file whose sha256 still matches is NEVER
   re-downloaded. Only added/changed files download on update/patch. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_GAME = 'Aether Online: Lorencia — Solo Classic';
const DEFAULT_ID = 'AO-LOR-001';
const DEFAULT_BASE_URL = 'https://aethervaleonline.duckdns.org/';
const SHA256_RE = /^[0-9a-f]{64}$/i;
const VERSION_RE = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

function sha256File(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const s = fs.createReadStream(file);
    s.on('data', (d) => h.update(d));
    s.on('end', () => resolve(h.digest('hex')));
    s.on('error', reject);
  });
}
function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/* Minimal glob: ** crosses directories, * and ? stay in one segment. */
function globToRegExp(glob) {
  const esc = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const re = esc
    .replace(/\*\*/g, '\u0001')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/\u0001\//g, '(?:.*/)?')
    .replace(/\u0001/g, '.*');
  return new RegExp('^' + re + '$');
}
function matchesAny(relPath, globs) {
  return (globs || []).some((g) => globToRegExp(g).test(relPath));
}

/* Recursively list files under dir as POSIX relative paths, sorted.
   Skips dotfiles/dot-dirs, symlinks, and *.part partial downloads. */
function walkFiles(dir, { include = [], exclude = [] } = {}) {
  const out = [];
  const base = path.resolve(dir);
  (function walk(cur) {
    for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(cur, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) { walk(full); continue; }
      if (!e.isFile() || e.name.endsWith('.part')) continue;
      const rel = path.relative(base, full).split(path.sep).join('/');
      if (include.length && !matchesAny(rel, include)) continue;
      if (matchesAny(rel, exclude)) continue;
      out.push(rel);
    }
  })(base);
  return out.sort();
}

function joinUrl(baseUrl, relPath) {
  const base = String(baseUrl || DEFAULT_BASE_URL).replace(/\/?$/, '/');
  return base + relPath.split('/').map(encodeURIComponent).join('/');
}

/* Build a manifest for a directory of game files.
   opts: { dir, version, build, name, id, game, channel, baseUrl, notes,
           released, include, exclude, files } — `files` (relative paths)
   overrides directory walking, e.g. to patch only shell_login.data. */
async function generateManifest(opts = {}) {
  const {
    dir, version, build = null, name = null, id = DEFAULT_ID,
    game = DEFAULT_GAME, channel = 'live', baseUrl = DEFAULT_BASE_URL,
    notes = null, released = new Date().toISOString(),
    include = [], exclude = [], files = null,
  } = opts;
  if (!dir) throw new Error('generateManifest: dir is required');
  if (!version || !VERSION_RE.test(version)) {
    throw new Error(`generateManifest: version must be semver-like (got ${version})`);
  }
  const relPaths = files ? [...files].sort() : walkFiles(dir, { include, exclude });
  const entries = [];
  for (const rel of relPaths) {
    const full = path.join(dir, rel);
    const st = fs.statSync(full);
    if (!st.isFile()) throw new Error(`Not a file: ${rel}`);
    entries.push({
      path: rel.split(path.sep).join('/'),
      url: joinUrl(baseUrl, rel),
      sha256: await sha256File(full),
      size: st.size,
    });
  }
  const manifest = {
    game, id, version, build, name, channel, released,
    ...(notes ? { notes } : {}),
    totalSize: entries.reduce((a, f) => a + f.size, 0),
    files: entries,
  };
  const check = validateManifest(manifest);
  if (!check.ok) throw new Error('Generated manifest invalid: ' + check.errors.join('; '));
  return manifest;
}

/* Validate shape. Returns { ok, errors[], warnings[] } — never throws. */
function validateManifest(m) {
  const errors = [], warnings = [];
  if (!m || typeof m !== 'object' || Array.isArray(m)) {
    return { ok: false, errors: ['manifest is not an object'], warnings };
  }
  if (!m.version || !VERSION_RE.test(m.version)) errors.push(`version missing/not semver-like: ${m.version}`);
  if (!m.build) warnings.push('build missing (expected e.g. "2026.12.19")');
  if (!m.name) warnings.push('name missing (patch/build display name)');
  if (!Array.isArray(m.files)) { errors.push('files must be an array'); return { ok: false, errors, warnings }; }
  const seen = new Set();
  m.files.forEach((f, i) => {
    const at = `files[${i}]${f && f.path ? ' ' + f.path : ''}`;
    if (!f || typeof f !== 'object') { errors.push(`${at}: not an object`); return; }
    if (!f.path || typeof f.path !== 'string') errors.push(`${at}: path missing`);
    else {
      if (f.path.startsWith('/') || f.path.split('/').includes('..')) errors.push(`${at}: path must be relative, no ".."`);
      if (f.path.includes('\\')) warnings.push(`${at}: use "/" separators, not "\\"`);
      if (seen.has(f.path)) errors.push(`${at}: duplicate path`);
      seen.add(f.path);
    }
    if (!f.url || !/^https?:\/\//.test(f.url)) errors.push(`${at}: url must be http(s)`);
    else if (f.url.startsWith('http://')) warnings.push(`${at}: http:// url — prefer https://`);
    if (!f.sha256 || !SHA256_RE.test(f.sha256)) errors.push(`${at}: sha256 must be 64 hex chars`);
    if (!Number.isInteger(f.size) || f.size < 0) errors.push(`${at}: size must be a non-negative integer`);
  });
  if (m.totalSize != null && Array.isArray(m.files)) {
    const sum = m.files.reduce((a, f) => a + (Number.isInteger(f.size) ? f.size : 0), 0);
    if (m.totalSize !== sum) warnings.push(`totalSize ${m.totalSize} != sum of file sizes ${sum}`);
  }
  return { ok: errors.length === 0, errors, warnings };
}

/* Diff two manifests. This is the patch contract:
   download = added + changed ONLY. Removed files are pruned from cache.
   Unchanged files must not be re-downloaded. */
function diffManifests(oldM, newM) {
  const oldFiles = new Map(((oldM && oldM.files) || []).map((f) => [f.path, f]));
  const newFiles = new Map(((newM && newM.files) || []).map((f) => [f.path, f]));
  const added = [], changed = [], removed = [], unchanged = [];
  for (const [p, f] of newFiles) {
    const o = oldFiles.get(p);
    if (!o) added.push(f);
    else if (String(o.sha256).toLowerCase() !== String(f.sha256).toLowerCase()) {
      changed.push({ ...f, previousSha256: o.sha256, previousSize: o.size });
    } else unchanged.push(f);
  }
  for (const [p, f] of oldFiles) if (!newFiles.has(p)) removed.push(f);
  const byPath = (a, b) => a.path.localeCompare(b.path);
  [added, changed, removed, unchanged].forEach((a) => a.sort(byPath));
  const download = [...added, ...changed].sort(byPath);
  return {
    fromVersion: (oldM && oldM.version) || null,
    toVersion: (newM && newM.version) || null,
    fromBuild: (oldM && oldM.build) || null,
    toBuild: (newM && newM.build) || null,
    name: (newM && newM.name) || null,
    added, changed, removed, unchanged, download,
    downloadBytes: download.reduce((a, f) => a + (f.size || 0), 0),
    removedBytes: removed.reduce((a, f) => a + (f.size || 0), 0),
    hasChanges: download.length > 0 || removed.length > 0,
    versionChanged: !oldM || oldM.version !== newM.version || oldM.build !== newM.build,
  };
}

function formatBytes(n) {
  if (!Number.isFinite(n)) return '?';
  const units = ['B', 'KB', 'MB', 'GB'];
  let v = n, u = 0;
  while (v >= 1024 && u < units.length - 1) { v /= 1024; u++; }
  return `${u === 0 ? v : v.toFixed(1)} ${units[u]}`;
}

/* Human patch-notes skeleton from a diff (see docs/PATCH-NOTES.md). */
function patchNotesSkeleton(diff, { date = new Date().toISOString().slice(0, 10) } = {}) {
  const title = diff.name ? ` — "${diff.name}"` : '';
  const lines = [
    `# Aether Online ${diff.toVersion || ''}${title}`,
    '',
    `Build ${diff.toBuild || ''} · ${date} · ID ${DEFAULT_ID}`,
    '',
    '## Highlights',
    '- ',
    '',
    '## Changes',
    '- ',
    '',
    '## Fixes',
    '- ',
    '',
    '## Download',
  ];
  if (!diff.hasChanges) lines.push('No file changes — nothing to download.');
  else {
    lines.push(`Patch download: **${formatBytes(diff.downloadBytes)}** ` +
      `(${diff.added.length} new, ${diff.changed.length} changed, ` +
      `${diff.removed.length} removed, ${diff.unchanged.length} unchanged — ` +
      'unchanged files are not re-downloaded).');
    for (const f of diff.download) lines.push(`- \`${f.path}\` (${formatBytes(f.size)})`);
    for (const f of diff.removed) lines.push(`- removed \`${f.path}\``);
  }
  lines.push('', '© 2026 ArkansasIo / Rimhin Studios. Players first, honestly: no pay-to-win, power is earned in the world.', '');
  return lines.join('\n');
}

module.exports = {
  DEFAULT_GAME, DEFAULT_ID, DEFAULT_BASE_URL,
  sha256File, sha256Buffer, globToRegExp, walkFiles, joinUrl,
  generateManifest, validateManifest, diffManifests,
  formatBytes, patchNotesSkeleton,
};
