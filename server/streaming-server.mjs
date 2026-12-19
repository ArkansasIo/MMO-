// Streaming static server for MU Online Solo Classic (web/).
// Same port and cross-origin isolation headers as web/serve.cjs, but without
// its startup gzip pre-compression of the 210 MB asset, which blocks the
// event loop and leaves the server unresponsive on this machine.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 8088;
const WEB_DIR = '/home/hatch/workspace/mu-online-solo-classic/web';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.musav': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

const server = http.createServer((req, res) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('Access-Control-Allow-Origin', '*');
  let clean;
  try {
    clean = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400); res.end('Bad Request'); return;
  }
  let filePath = path.join(WEB_DIR, clean === '/' ? 'index.html' : clean);
  if (!filePath.startsWith(WEB_DIR + path.sep)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.stat(filePath, (err, stats) => {
    if (err) { res.writeHead(404, {'Content-Type':'text/plain'}); res.end('404 Not Found'); return; }
    if (stats.isDirectory()) filePath = path.join(filePath, 'index.html');
    fs.stat(filePath, (err2, st) => {
      if (err2 || !st.isFile()) { res.writeHead(404, {'Content-Type':'text/plain'}); res.end('404 Not Found'); return; }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Content-Length': st.size,
        'Cache-Control': 'no-cache',
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(filePath).pipe(res);
    });
  });
});
server.listen(PORT, '0.0.0.0', () => {
  console.log(`MU Online Solo Classic (streaming) live at http://localhost:${PORT}/`);
});
