'use strict';
/* Patch/cache logic: download only files whose sha256 changed.
   Manifest format (served at <manifestUrl>):
   { "version": "1.0.1", "build": "2026.12.19", "name": "Patch name",
     "files": [ { "path": "assets/pack.data", "url": "https://…/pack.data",
                  "sha256": "<hex>", "size": 12345 } ] }
   Cached files + installed-manifest.json live in the cache dir; a file
   already cached with a matching hash is never re-downloaded. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function sha256File(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const s = fs.createReadStream(file);
    s.on('data', (d) => h.update(d));
    s.on('end', () => resolve(h.digest('hex')));
    s.on('error', reject);
  });
}

function readInstalled(cacheDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(cacheDir, 'installed-manifest.json'), 'utf8'));
  } catch (_) { return null; }
}

/* Which manifest files still need downloading (missing or hash differs). */
async function planDownloads(manifest, cacheDir) {
  const todo = [];
  for (const f of manifest.files || []) {
    const dest = path.join(cacheDir, f.path);
    let ok = false;
    if (fs.existsSync(dest)) {
      ok = (await sha256File(dest)) === String(f.sha256).toLowerCase();
    }
    if (!ok) todo.push(f);
  }
  return todo;
}

async function downloadFile(url, dest, onProgress) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status} for ${url}`);
  const total = Number(res.headers.get('content-length') || 0);
  const tmp = dest + '.part';
  const out = fs.createWriteStream(tmp);
  let got = 0;
  for await (const chunk of res.body) {
    got += chunk.length;
    out.write(chunk);
    if (onProgress) onProgress(got, total);
  }
  await new Promise((r) => out.end(r));
  fs.renameSync(tmp, dest);
  return got;
}

/* Check manifest, download only changed files, verify hashes, record install.
   Returns {status:'up-to-date'|'patched'|'no-manifest', version, downloaded:[paths], bytes} */
async function checkAndPatch({ manifestUrl, cacheDir, onProgress }) {
  fs.mkdirSync(cacheDir, { recursive: true });
  let manifest;
  try {
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) return { status: 'no-manifest', error: `Manifest HTTP ${res.status}` };
    manifest = await res.json();
  } catch (e) {
    return { status: 'no-manifest', error: String(e && e.message || e) };
  }
  const todo = await planDownloads(manifest, cacheDir);
  const totalBytes = todo.reduce((a, f) => a + (f.size || 0), 0);
  let doneBytes = 0;
  const downloaded = [];
  for (const f of todo) {
    const dest = path.join(cacheDir, f.path);
    await downloadFile(f.url, dest, (got) => {
      if (onProgress) onProgress({ file: f.path, doneBytes: doneBytes + got, totalBytes });
    });
    const hash = await sha256File(dest);
    if (hash !== String(f.sha256).toLowerCase()) {
      fs.rmSync(dest, { force: true });
      throw new Error(`Hash mismatch for ${f.path} — patch file discarded.`);
    }
    doneBytes += f.size || 0;
    downloaded.push(f.path);
  }
  fs.writeFileSync(path.join(cacheDir, 'installed-manifest.json'),
    JSON.stringify({ version: manifest.version, build: manifest.build || null,
      name: manifest.name || null, files: manifest.files || [],
      installedAt: new Date().toISOString() }, null, 2));
  return { status: downloaded.length ? 'patched' : 'up-to-date',
    version: manifest.version, build: manifest.build || null,
    name: manifest.name || null, downloaded, bytes: totalBytes };
}

module.exports = { sha256File, readInstalled, planDownloads, downloadFile, checkAndPatch };
