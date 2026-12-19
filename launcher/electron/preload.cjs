'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('aetherBridge', {
  platform: process.platform,
  getConfig: () => ipcRenderer.invoke('aether:get-config'),
  saveConfig: (cfg) => ipcRenderer.invoke('aether:save-config', cfg),
  installed: () => ipcRenderer.invoke('aether:installed'),
  checkPatch: () => ipcRenderer.invoke('aether:check-patch'),
  play: () => ipcRenderer.invoke('aether:play'),
  clearCache: () => ipcRenderer.invoke('aether:clear-cache'),
  repair: () => ipcRenderer.invoke('aether:repair'),
  onPatchProgress: (cb) => ipcRenderer.on('aether:patch-progress', (_e, p) => cb(p)),
});
