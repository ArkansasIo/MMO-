'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const os = require('os'); const path = require('path');
const { execFileSync } = require('child_process');
const {
  generateManifest, validateManifest, diffManifests,
  sha256Buffer, patchNotesSkeleton,
} = require('../lib/manifest.cjs');

function tmpGame(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-patch-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  return dir;
}
const gen = (dir, version) => generateManifest({
  dir, version, build: '2026.12.19', name: 'Golden Tree',
  baseUrl: 'https://aethervaleonline.duckdns.org/',
  released: '2026-12-19T00:00:00.000Z',
});

test('generate: hashes, sizes, urls, totalSize; skips dotfiles/.part', async () => {
  const dir = tmpGame({
    'shell_login.data': 'world-v1', 'assets/app.js': 'code',
    '.hidden': 'no', 'shell_login.data.part': 'partial',
  });
  const m = await gen(dir, '1.0.0');
  assert.strictEqual(m.version, '1.0.0');
  assert.strictEqual(m.id, 'AO-LOR-001');
  assert.deepStrictEqual(m.files.map((f) => f.path), ['assets/app.js', 'shell_login.data']);
  const data = m.files.find((f) => f.path === 'shell_login.data');
  assert.strictEqual(data.sha256, sha256Buffer(Buffer.from('world-v1')));
  assert.strictEqual(data.size, 8);
  assert.strictEqual(data.url, 'https://aethervaleonline.duckdns.org/shell_login.data');
  assert.strictEqual(m.totalSize, m.files.reduce((a, f) => a + f.size, 0));
  assert.strictEqual(validateManifest(m).ok, true);
});

test('generate: --file list + include/exclude globs', async () => {
  const dir = tmpGame({ 'a.data': 'a', 'b.wasm': 'b', 'shots/x.png': 'x' });
  const only = await generateManifest({ dir, version: '1.0.0', files: ['a.data'] });
  assert.deepStrictEqual(only.files.map((f) => f.path), ['a.data']);
  const globbed = await generateManifest({
    dir, version: '1.0.0', include: ['**/*.data', '**/*.wasm'], exclude: ['b.wasm'],
  });
  assert.deepStrictEqual(globbed.files.map((f) => f.path), ['a.data']);
  await assert.rejects(() => generateManifest({ dir, version: 'v1' }), /semver/);
});

test('diff: only added+changed download; unchanged never re-download', async () => {
  const dir = tmpGame({ 'keep.data': 'same', 'change.data': 'v1', 'gone.data': 'old' });
  const oldM = await gen(dir, '1.0.0');
  fs.writeFileSync(path.join(dir, 'change.data'), 'v2-patched');
  fs.writeFileSync(path.join(dir, 'new.data'), 'brand-new');
  fs.rmSync(path.join(dir, 'gone.data'));
  const newM = await gen(dir, '1.0.1');
  const d = diffManifests(oldM, newM);
  assert.deepStrictEqual(d.added.map((f) => f.path), ['new.data']);
  assert.deepStrictEqual(d.changed.map((f) => f.path), ['change.data']);
  assert.deepStrictEqual(d.removed.map((f) => f.path), ['gone.data']);
  assert.deepStrictEqual(d.unchanged.map((f) => f.path), ['keep.data']);
  assert.deepStrictEqual(d.download.map((f) => f.path), ['change.data', 'new.data']);
  assert.strictEqual(d.downloadBytes, 'v2-patched'.length + 'brand-new'.length);
  assert.strictEqual(d.hasChanges, true);
  // Identical manifests: zero download.
  const none = diffManifests(newM, newM);
  assert.strictEqual(none.hasChanges, false);
  assert.strictEqual(none.downloadBytes, 0);
  // First install (no old manifest): everything downloads once.
  assert.strictEqual(diffManifests(null, newM).download.length, newM.files.length);
});

test('validate: catches bad hash, dup path, traversal, missing url', () => {
  const bad = { version: '1.0.0', build: '2026.12.19', name: 'x', files: [
    { path: 'a.data', url: 'https://x/a.data', sha256: 'nope', size: 1 },
    { path: 'a.data', url: '', sha256: 'a'.repeat(64), size: -1 },
    { path: '../evil', url: 'https://x/e', sha256: 'b'.repeat(64), size: 1 },
  ] };
  const r = validateManifest(bad);
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.length >= 4, r.errors.join('; '));
  assert.strictEqual(validateManifest(null).ok, false);
  assert.strictEqual(validateManifest({ version: '1.0.0', files: [] }).ok, true);
});

test('notes skeleton states patch download size + unchanged rule', async () => {
  const dir = tmpGame({ 'a.data': 'v1' });
  const oldM = await gen(dir, '1.0.0');
  fs.writeFileSync(path.join(dir, 'a.data'), 'v2-longer');
  const md = patchNotesSkeleton(diffManifests(oldM, await gen(dir, '1.0.1')),
    { date: '2026-12-19' });
  assert.match(md, /# Aether Online 1\.0\.1/);
  assert.match(md, /not re-downloaded/);
  assert.match(md, /`a\.data`/);
});

test('CLI: generate -> diff exit 2 on change, 0 when identical; validate', async () => {
  const dir = tmpGame({ 'shell_login.data': 'v1' });
  const bin = path.join(__dirname, '..', 'bin', 'aether-patch.cjs');
  const out1 = path.join(dir, 'm1.json'), out2 = path.join(dir, 'm2.json');
  const run = (args) => {
    try { return { code: 0, out: execFileSync('node', [bin, ...args], { encoding: 'utf8' }) }; }
    catch (e) { return { code: e.status, out: String(e.stdout || '') }; }
  };
  assert.strictEqual(run(['generate', '--dir', dir, '--version', '1.0.0',
    '--file', 'shell_login.data', '--out', out1]).code, 0);
  fs.writeFileSync(path.join(dir, 'shell_login.data'), 'v2');
  assert.strictEqual(run(['generate', '--dir', dir, '--version', '1.0.1',
    '--file', 'shell_login.data', '--out', out2]).code, 0);
  assert.strictEqual(run(['validate', out2]).code, 0);
  const d = run(['diff', out1, out2]);
  assert.strictEqual(d.code, 2);
  assert.match(d.out, /changed\s+shell_login\.data/);
  assert.strictEqual(run(['diff', out2, out2]).code, 0);
  assert.match(run(['notes', out1, out2]).out, /Patch download/);
});
