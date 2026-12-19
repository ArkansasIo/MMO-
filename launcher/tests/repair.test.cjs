'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const os = require('os'); const path = require('path');
const http = require('http'); const crypto = require('crypto');
const { runRepair } = require('../lib/repair.cjs');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function startServer(files) {
  const server = http.createServer((req, res) => {
    if (req.url === '/patch-manifest.json') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ version: '1.0.0', files: Object.entries(files).map(([p, body]) => ({
        path: p, url: `http://127.0.0.1:${server.address().port}/${p}`,
        sha256: sha(body), size: body.length,
      })) }));
    }
    if (req.url === '/') return res.end('<title>Aether Online</title>');
    const body = files[req.url.slice(1)];
    if (body) return res.end(body);
    res.statusCode = 404; res.end('404');
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}
const tmpCache = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aether-repair-'));

test('repair: corrupt cache + stale partial + corrupt installed-manifest auto-fixed, only bad file re-downloaded', async () => {
  const files = { 'a.data': 'alpha-v1', 'b.data': 'bravo-v1' };
  const server = await startServer(files);
  const base = `http://127.0.0.1:${server.address().port}`;
  const cacheDir = tmpCache();
  fs.writeFileSync(path.join(cacheDir, 'a.data'), 'alpha-v1');       // good
  fs.writeFileSync(path.join(cacheDir, 'b.data'), 'CORRUPT');        // bad hash
  fs.writeFileSync(path.join(cacheDir, 'b.data.part'), 'half');      // stale partial
  fs.writeFileSync(path.join(cacheDir, 'installed-manifest.json'), '{not json');
  try {
    const r = await runRepair({
      config: { gameUrl: base + '/', manifestUrl: base + '/patch-manifest.json' },
      defaults: { gameUrl: base + '/', manifestUrl: base + '/patch-manifest.json' },
      cacheDir,
    });
    assert.strictEqual(r.ok, true, JSON.stringify(r.checks, null, 1));
    assert.strictEqual(fs.readFileSync(path.join(cacheDir, 'b.data'), 'utf8'), 'bravo-v1', 'corrupt file re-downloaded');
    assert.strictEqual(fs.existsSync(path.join(cacheDir, 'b.data.part')), false, 'partial removed');
    assert.ok(fs.readdirSync(cacheDir).some((f) => f.startsWith('installed-manifest.json.corrupt-')), 'corrupt manifest quarantined');
    assert.deepStrictEqual(r.patch.downloaded, ['b.data'], 'good a.data not re-downloaded');
    assert.ok(r.fixes.length >= 3);
    // Second run: clean, nothing to fix, nothing downloaded.
    const r2 = await runRepair({
      config: { gameUrl: base + '/', manifestUrl: base + '/patch-manifest.json' },
      defaults: { gameUrl: base + '/', manifestUrl: base + '/patch-manifest.json' },
      cacheDir,
    });
    assert.strictEqual(r2.ok, true);
    assert.deepStrictEqual(r2.patch.downloaded, []);
    assert.ok(r2.checks.every((c) => c.status === 'ok' || c.status === 'warn'));
  } finally { server.close(); }
});

test('repair: invalid URLs reset to defaults; https game URL falls back to working http', async () => {
  const server = await startServer({ 'a.data': 'alpha' });
  const base = `http://127.0.0.1:${server.address().port}`;
  const cacheDir = tmpCache();
  try {
    const r = await runRepair({
      config: { gameUrl: 'not a url', manifestUrl: 'ftp://nope' },
      defaults: { gameUrl: base + '/', manifestUrl: base + '/patch-manifest.json' },
      cacheDir,
    });
    assert.strictEqual(r.configChanged, true);
    assert.strictEqual(r.config.gameUrl, base + '/');
    assert.strictEqual(r.config.manifestUrl, base + '/patch-manifest.json');

    // https against a plain-http server fails; http fallback must fix it.
    const httpsBase = base.replace('http://', 'https://');
    const r2 = await runRepair({
      config: { gameUrl: httpsBase + '/', manifestUrl: httpsBase + '/patch-manifest.json' },
      defaults: { gameUrl: httpsBase + '/', manifestUrl: httpsBase + '/patch-manifest.json' },
      cacheDir,
    });
    assert.strictEqual(r2.config.gameUrl, base + '/', 'https→http fallback applied');
    assert.strictEqual(r2.config.manifestUrl, base + '/patch-manifest.json', 'manifest re-derived from game origin');
    assert.ok(r2.checks.some((c) => c.id === 'gameUrl' && c.status === 'fixed'));
  } finally { server.close(); }
});

test('repair: unreachable site reported as error, not fatal; manifest warn only', async () => {
  const cacheDir = tmpCache();
  const r = await runRepair({
    config: { gameUrl: 'http://127.0.0.1:1/', manifestUrl: 'http://127.0.0.1:1/patch-manifest.json' },
    defaults: { gameUrl: 'http://127.0.0.1:1/', manifestUrl: 'http://127.0.0.1:1/patch-manifest.json' },
    cacheDir,
  });
  assert.strictEqual(r.ok, false);
  assert.ok(r.checks.some((c) => c.id === 'gameUrl' && c.status === 'error'));
  assert.ok(r.checks.some((c) => c.id === 'manifest' && c.status === 'warn'));
  assert.ok(r.checks.some((c) => c.id === 'cache' && c.status === 'ok'));
});
