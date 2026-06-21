const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ivory', {
  profile: {
    get: () => ipcRenderer.invoke('profile:get'),
    save: (data) => ipcRenderer.invoke('profile:save', data),
  },
  history: {
    get: () => ipcRenderer.invoke('history:get'),
    save: (sessions) => ipcRenderer.invoke('history:save', sessions),
    clear: () => ipcRenderer.invoke('history:clear'),
  },
  logs: {
    get: () => ipcRenderer.invoke('logs:get'),
    add: (entry) => ipcRenderer.invoke('logs:add', entry),
    clear: () => ipcRenderer.invoke('logs:clear'),
  },
  universities: {
    get: () => ipcRenderer.invoke('universities:get'),
    save: (data) => ipcRenderer.invoke('universities:save', data),
  },
  scholarships: {
    get: () => ipcRenderer.invoke('scholarships:get'),
    save: (data) => ipcRenderer.invoke('scholarships:save', data),
  },
  tracker: {
    get: () => ipcRenderer.invoke('tracker:get'),
    save: (data) => ipcRenderer.invoke('tracker:save', data),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    save: (data) => ipcRenderer.invoke('settings:save', data),
  },
  file: {
    openDialog: (options) => ipcRenderer.invoke('file:open-dialog', options),
    read: (filePath) => ipcRenderer.invoke('file:read', filePath),
  },
  url: {
    scrape: (url) => ipcRenderer.invoke('url:scrape', url),
  },
  ollama: {
    check: (url) => ipcRenderer.invoke('ollama:check', url),
    models: (url) => ipcRenderer.invoke('ollama:models', url),
    start: () => ipcRenderer.invoke('ollama:start'),
    status: () => ipcRenderer.invoke('ollama:status'),
    stream: (params) => ipcRenderer.send('ollama:stream', params),
    onChunk: (sessionId, cb) => {
      const channel = `ollama:chunk:${sessionId}`;
      ipcRenderer.on(channel, (_, data) => cb(data));
      return () => ipcRenderer.removeAllListeners(channel);
    },
  },
  export: {
    save: (data) => ipcRenderer.invoke('export:save', data),
  },
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
});
