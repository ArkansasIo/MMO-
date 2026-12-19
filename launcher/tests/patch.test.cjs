'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const os = require('os'); const path = require('path');
const http = require('http'); const crypto = require('crypto');
const { checkAndPatch } = require('../lib/patch.cjs');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

test('patch-only: unchanged files are not re-downloaded', async () => {
  const files = { '/a.data': 'alpha-v1', '/b.data': 'bravo-v1' };
  let hits = [];
  const server = http.createServer((req, res) => {
    hits.push(req.url);
    if (req.url === '/patch-manifest.json') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ version: server.v, files: [
        { path: 'a.data', url: `http://127.0.0.1:${server.address().port}/a.data`, sha256: sha(files['/a.data']), size: files['/a.data'].length },
        { path: 'b.data', url: `http://127.0.0.1:${server.address().port}/b.data`, sha256: sha(files['/b.data']), size: files['/b.data'].length },
      ] }));
    }
    res.end(files[req.url] || '404');
  });
  server.v = '1.0.0';
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-cache-'));
  const manifestUrl = `http://127.0.0.1:${server.address().port}/patch-manifest.json`;
  try {
    let r = await checkAndPatch({ manifestUrl, cacheDir });
    assert.strictEqual(r.status, 'patched'); assert.deepStrictEqual(r.downloaded.sort(), ['a.data', 'b.data']);
    hits = [];
    r = await checkAndPatch({ manifestUrl, cacheDir });
    assert.strictEqual(r.status, 'up-to-date');
    assert.deepStrictEqual(hits, ['/patch-manifest.json'], 'no file re-download');
    files['/b.data'] = 'bravo-v2-patched'; server.v = '1.0.1'; hits = [];
    r = await checkAndPatch({ manifestUrl, cacheDir });
    assert.strictEqual(r.status, 'patched'); assert.deepStrictEqual(r.downloaded, ['b.data']);
    assert.ok(!hits.includes('/a.data'), 'unchanged a.data served from cache');
    assert.strictEqual(fs.readFileSync(path.join(cacheDir, 'b.data'), 'utf8'), 'bravo-v2-patched');
  } finally { server.close(); }
});

test('missing manifest is reported, not fatal', async () => {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-cache-'));
  const r = await checkAndPatch({ manifestUrl: 'http://127.0.0.1:1/patch-manifest.json', cacheDir });
  assert.strictEqual(r.status, 'no-manifest');
});
