'use strict';
/* Aether Online: Lorencia — Solo Classic launcher (Electron)
   Windows / macOS / Linux. Rimhin Studios: Hyakume Shinpo.
   Play launches the web game at the configured URL (Linode/Space).
   Patch manifest is checked on start; only changed files download. */
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { checkAndPatch, readInstalled } = require('../lib/patch.cjs');
const { runRepair } = require('../lib/repair.cjs');

/* Default game URL: Stephen's Linode domain (deploy pending root login,
   so this is a documented placeholder until the game is live there).
   Change it any time in launcher Settings — no rebuild needed. */
const DEFAULTS = {
  gameUrl: 'https://aethervaleonline.duckdns.org/',
  manifestUrl: 'https://aethervaleonline.duckdns.org/patch-manifest.json',
  openExternal: false,
  fullscreen: false,
  music: true,
};

let win = null;
const configPath = () => path.join(app.getPath('userData'), 'config.json');
const cacheDir = () => path.join(app.getPath('userData'), 'cache');

function loadConfig() {
  try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(configPath(), 'utf8')) }; }
  catch (_) { return { ...DEFAULTS }; }
}
function saveConfig(cfg) {
  fs.mkdirSync(path.dirname(configPath()), { recursive: true });
  fs.writeFileSync(configPath(), JSON.stringify(cfg, null, 2));
  return cfg;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    backgroundColor: '#0b1226', title: 'Aether Online — Lorencia',
    autoHideMenuBar: true, icon: path.join(__dirname, '..', 'resources', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  const shot = process.env.AETHER_SCREENSHOT;
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'),
    shot ? { query: { shot: process.env.AETHER_SHOT_STAGE || 'home' } } : {});
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  if (shot) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(shot, img.toPNG());
        app.quit();
      }, 2500);
    });
  }
}

ipcMain.handle('aether:get-config', () => loadConfig());
ipcMain.handle('aether:save-config', (_e, cfg) => saveConfig({ ...loadConfig(), ...cfg }));
ipcMain.handle('aether:installed', () => readInstalled(cacheDir()));
ipcMain.handle('aether:check-patch', async () => {
  const cfg = loadConfig();
  try {
    return await checkAndPatch({
      manifestUrl: cfg.manifestUrl, cacheDir: cacheDir(),
      onProgress: (p) => { if (win) win.webContents.send('aether:patch-progress', p); },
    });
  } catch (e) { return { status: 'error', error: String(e && e.message || e) }; }
});
ipcMain.handle('aether:play', async () => {
  const cfg = loadConfig();
  if (!/^https?:\/\//.test(cfg.gameUrl)) return { ok: false, error: 'Set a valid game URL in Settings.' };
  if (cfg.openExternal) { await shell.openExternal(cfg.gameUrl); return { ok: true, external: true }; }
  if (cfg.fullscreen && win) win.setFullScreen(true);
  await win.loadURL(cfg.gameUrl);
  return { ok: true };
});
ipcMain.handle('aether:clear-cache', () => {
  fs.rmSync(cacheDir(), { recursive: true, force: true });
  return { ok: true };
});
/* Auto-fix debug / Repair: diagnostics + safe fixes (all PC platforms).
   Persists config only if a URL fix changed it. */
ipcMain.handle('aether:repair', async () => {
  try {
    const r = await runRepair({
      config: loadConfig(), defaults: DEFAULTS, cacheDir: cacheDir(),
      onProgress: (p) => { if (win) win.webContents.send('aether:patch-progress', p); },
    });
    if (r.configChanged) saveConfig(r.config);
    return r;
  } catch (e) { return { ok: false, checks: [], fixes: [], error: String(e && e.message || e) }; }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
