const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

// ─── Local Data API Server (port 11435) ───────────────────────────────────────
// Both Electron renderer AND any browser (Chrome/Edge/etc.) talk to this.
// Single source of truth — all data lives in ~/.theivorry/
const DATA_API_PORT = 11435;
let dataServer = null;

function startDataServer(DATA_DIR, readJSON, writeJSON) {
  dataServer = http.createServer((req, res) => {
    // CORS — allow any origin (localhost browsers, Electron, etc.)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    const url = req.url.split('?')[0];

    // Collect POST body
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const parsed = body ? JSON.parse(body) : null;
        const DEFAULTS = {
          profile:      { onboarded: false },
          history:      [],
          universities: null,
          scholarships: [],
          tracker:      { columns: { applied: [], interview: [], decision: [], accepted: [], rejected: [] } },
          settings:     { ollamaUrl: 'http://localhost:11434', model: 'llama3.2', humanize: true, theme: 'dark' },
          logs:         [],
        };
        const FILE = (key) => path.join(DATA_DIR, `${key}.json`);

        const routes = {
          'GET /api/profile':      () => readJSON(FILE('profile'), DEFAULTS.profile),
          'POST /api/profile':     () => { const cur = readJSON(FILE('profile'), {}); const merged = { ...cur, ...parsed, onboarded: true }; writeJSON(FILE('profile'), merged); return merged; },
          'GET /api/history':      () => readJSON(FILE('history'), DEFAULTS.history),
          'POST /api/history':     () => { writeJSON(FILE('history'), parsed); return { ok: true }; },
          'DELETE /api/history':   () => { writeJSON(FILE('history'), []); return { ok: true }; },
          'GET /api/universities': () => readJSON(FILE('universities'), DEFAULTS.universities),
          'POST /api/universities':() => { writeJSON(FILE('universities'), parsed); return { ok: true }; },
          'GET /api/scholarships': () => readJSON(FILE('scholarships'), DEFAULTS.scholarships),
          'POST /api/scholarships':() => { writeJSON(FILE('scholarships'), parsed); return { ok: true }; },
          'GET /api/tracker':      () => readJSON(FILE('tracker'), DEFAULTS.tracker),
          'POST /api/tracker':     () => { writeJSON(FILE('tracker'), parsed); return { ok: true }; },
          'GET /api/settings':     () => readJSON(FILE('settings'), DEFAULTS.settings),
          'POST /api/settings':    () => { writeJSON(FILE('settings'), parsed); return { ok: true }; },
          'GET /api/logs':         () => readJSON(FILE('logs'), DEFAULTS.logs),
          'POST /api/logs':        () => {
            const logs = readJSON(FILE('logs'), []);
            logs.unshift({ ...parsed, timestamp: new Date().toISOString() });
            writeJSON(FILE('logs'), logs.slice(0, 1000));
            return { ok: true };
          },
          'DELETE /api/logs':         () => { writeJSON(FILE('logs'), []); return { ok: true }; },
          'DELETE /api/profile':      () => { writeJSON(FILE('profile'), { onboarded: false }); return { ok: true }; },
          'DELETE /api/tracker':      () => { writeJSON(FILE('tracker'), { columns: { applied: [], interview: [], decision: [], accepted: [], rejected: [] } }); return { ok: true }; },
          'DELETE /api/scholarships': () => { writeJSON(FILE('scholarships'), []); return { ok: true }; },
          'DELETE /api/universities': () => { writeJSON(FILE('universities'), null); return { ok: true }; },
          'DELETE /api/reset':        () => {
            ['profile','history','universities','scholarships','tracker','settings','logs'].forEach(k => {
              try { fs.unlinkSync(FILE(k)); } catch {}
            });
            console.log('[IVORY] FULL RESET — all data wiped');
            return { ok: true, reset: true };
          },
          'GET /api/ping':         () => ({ ok: true, version: '1.0.0', dataDir: DATA_DIR }),
        };

        const key = `${req.method} ${url}`;
        const handler = routes[key];
        if (handler) {
          const result = handler();
          res.writeHead(200);
          res.end(JSON.stringify(result));
        } else {
          res.writeHead(404);
          res.end(JSON.stringify({ error: 'Not found', route: key }));
        }
      } catch (e) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: e.message }));
      }
    });
  });

  dataServer.listen(DATA_API_PORT, '127.0.0.1', () => {
    console.log(`[IVORY] Data API server running on http://127.0.0.1:${DATA_API_PORT}`);
  });

  dataServer.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.log('[IVORY] Data API port already in use — another instance running');
    } else {
      console.error('[IVORY] Data server error:', e.message);
    }
  });
}

// ─── Ollama Auto-Start ────────────────────────────────────────────────────────
let ollamaProcess = null;

function findOllamaPath() {
  const candidates = [
    '/usr/local/bin/ollama',
    '/usr/bin/ollama',
    '/opt/homebrew/bin/ollama',
    path.join(os.homedir(), '.ollama', 'ollama'),
    'ollama', // PATH fallback
  ];
  for (const p of candidates) {
    try {
      if (p === 'ollama') return p; // will resolve via PATH
      if (fs.existsSync(p)) return p;
    } catch {}
  }
  return 'ollama';
}

// Use Node's built-in http — no dependency, works in Electron main process
function isOllamaRunning() {
  return new Promise(resolve => {
    // Always use 127.0.0.1 — macOS resolves "localhost" to ::1 (IPv6) which Ollama doesn't listen on
    const req = require('http').get('http://127.0.0.1:11434/api/tags', (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(res.statusCode < 500));
    });
    req.setTimeout(2000, () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });
}

async function startOllama() {
  // Always check first — Ollama may already be running
  const already = await isOllamaRunning();
  if (already) { console.log('[IVORY] Ollama already running ✓'); return; }

  const ollamaPath = findOllamaPath();
  console.log(`[IVORY] Starting Ollama from: ${ollamaPath}`);

  ollamaProcess = spawn(ollamaPath, ['serve'], {
    detached: false,
    stdio: 'ignore',
    env: { ...process.env, HOME: os.homedir(), PATH: process.env.PATH + ':/usr/local/bin:/opt/homebrew/bin' },
  });

  ollamaProcess.on('error', (e) => {
    console.warn('[IVORY] Ollama spawn error:', e.message);
    ollamaProcess = null;
  });
  ollamaProcess.on('exit', async (code) => {
    console.log('[IVORY] Ollama process exited with code:', code);
    // Exit code 1 usually means "address already in use" → already running
    if (code === 1) {
      const running = await isOllamaRunning();
      if (running) console.log('[IVORY] Ollama was already running ✓');
    }
    ollamaProcess = null;
  });

  // Wait up to 12s for Ollama to respond
  for (let i = 0; i < 24; i++) {
    await new Promise(r => setTimeout(r, 500));
    if (await isOllamaRunning()) {
      console.log('[IVORY] Ollama is ready ✓');
      return;
    }
  }
  // Final check — if it exited because it was already running, that's fine
  const finalCheck = await isOllamaRunning();
  if (finalCheck) {
    console.log('[IVORY] Ollama confirmed running ✓');
  } else {
    console.warn('[IVORY] Ollama could not start — user may need to run "ollama serve" manually');
  }
}

function stopOllama() {
  if (ollamaProcess) {
    try { ollamaProcess.kill('SIGTERM'); } catch {}
    ollamaProcess = null;
  }
}

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const DATA_DIR = path.join(os.homedir(), '.theivorry');
const PROFILE_FILE = path.join(DATA_DIR, 'profile.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const UNIVERSITIES_FILE = path.join(DATA_DIR, 'universities.json');
const SCHOLARSHIPS_FILE = path.join(DATA_DIR, 'scholarships.json');
const TRACKER_FILE = path.join(DATA_DIR, 'tracker.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const LOGS_FILE = path.join(DATA_DIR, 'logs.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJSON(file, fallback = {}) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  return fallback;
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}
function appendLog(entry) {
  const logs = readJSON(LOGS_FILE, []);
  logs.unshift({ ...entry, timestamp: new Date().toISOString() });
  writeJSON(LOGS_FILE, logs.slice(0, 1000));
}

let mainWindow;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    backgroundColor: '#0A0A0A',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    frame: process.platform !== 'win32',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      // Keep these for a clean app feel
      spellcheck: true,
    },
    icon: path.join(__dirname, 'assets', process.platform === 'darwin' ? 'icon.icns' : 'icon.ico'),
  });

  if (isDev) {
    const devPort = process.env.IVORY_PORT || 3000;
    mainWindow.loadURL(`http://localhost:${devPort}`);
    // DevTools only via Cmd+Option+I — NOT auto-opened
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  // ── Keyboard shortcut to toggle DevTools (Cmd+Option+I / Ctrl+Shift+I) ──
  mainWindow.webContents.on('before-input-event', (event, input) => {
    const isMac = process.platform === 'darwin';
    const devToolsShortcut = isMac
      ? (input.meta && input.alt && input.key === 'i')
      : (input.control && input.shift && input.key === 'I');
    if (devToolsShortcut) {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });

  // ── Right-click context menu ──────────────────────────────────────────────
  const { Menu, MenuItem } = require('electron');
  mainWindow.webContents.on('context-menu', (e, params) => {
    const menu = new Menu();
    if (params.selectionText) {
      menu.append(new MenuItem({ label: 'Copy', role: 'copy' }));
      menu.append(new MenuItem({ label: 'Cut', role: 'cut' }));
      menu.append(new MenuItem({ type: 'separator' }));
    }
    if (params.isEditable) {
      menu.append(new MenuItem({ label: 'Paste', role: 'paste' }));
      menu.append(new MenuItem({ label: 'Select All', role: 'selectAll' }));
      menu.append(new MenuItem({ type: 'separator' }));
    }
    if (params.linkURL) {
      menu.append(new MenuItem({
        label: 'Open Link in Browser',
        click: () => shell.openExternal(params.linkURL),
      }));
      menu.append(new MenuItem({ type: 'separator' }));
    }
    if (isDev) {
      menu.append(new MenuItem({
        label: 'Inspect Element',
        click: () => mainWindow.webContents.inspectElement(params.x, params.y),
      }));
    }
    if (menu.items.length > 0) menu.popup({ window: mainWindow });
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  startDataServer(DATA_DIR, readJSON, writeJSON); // start data API first
  startOllama(); // fire-and-forget
  createWindow();
});
app.on('window-all-closed', () => {
  stopOllama();
  if (dataServer) dataServer.close();
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => { if (!mainWindow) createWindow(); });
app.on('before-quit', () => { stopOllama(); if (dataServer) dataServer.close(); });

// IPC: renderer can ask for Ollama startup status
ipcMain.handle('ollama:start', async () => {
  await startOllama();
  return isOllamaRunning();
});
ipcMain.handle('ollama:status', () => isOllamaRunning());

// ─── Profile ────────────────────────────────────────────────────────────────
ipcMain.handle('profile:get', () => readJSON(PROFILE_FILE, { onboarded: false }));
ipcMain.handle('profile:save', (_, data) => { writeJSON(PROFILE_FILE, { ...readJSON(PROFILE_FILE, {}), ...data, onboarded: true }); return true; });

// ─── History ─────────────────────────────────────────────────────────────────
ipcMain.handle('history:get', () => readJSON(HISTORY_FILE, []));
ipcMain.handle('history:save', (_, sessions) => { writeJSON(HISTORY_FILE, sessions); return true; });
ipcMain.handle('history:clear', () => { writeJSON(HISTORY_FILE, []); return true; });

// ─── Logs ────────────────────────────────────────────────────────────────────
ipcMain.handle('logs:get', () => readJSON(LOGS_FILE, []));
ipcMain.handle('logs:add', (_, entry) => { appendLog(entry); return true; });
ipcMain.handle('logs:clear', () => { writeJSON(LOGS_FILE, []); return true; });

// ─── Universities ─────────────────────────────────────────────────────────────
ipcMain.handle('universities:get', () => readJSON(UNIVERSITIES_FILE, null));
ipcMain.handle('universities:save', (_, data) => { writeJSON(UNIVERSITIES_FILE, data); return true; });

// ─── Scholarships ─────────────────────────────────────────────────────────────
ipcMain.handle('scholarships:get', () => readJSON(SCHOLARSHIPS_FILE, []));
ipcMain.handle('scholarships:save', (_, data) => { writeJSON(SCHOLARSHIPS_FILE, data); return true; });

// ─── Tracker ──────────────────────────────────────────────────────────────────
ipcMain.handle('tracker:get', () => readJSON(TRACKER_FILE, { columns: { applied: [], interview: [], decision: [], accepted: [], rejected: [] } }));
ipcMain.handle('tracker:save', (_, data) => { writeJSON(TRACKER_FILE, data); return true; });

// ─── Settings ─────────────────────────────────────────────────────────────────
ipcMain.handle('settings:get', () => readJSON(SETTINGS_FILE, { ollamaUrl: 'http://localhost:11434', model: 'llama3.2', humanize: true, theme: 'dark' }));
ipcMain.handle('settings:save', (_, data) => { writeJSON(SETTINGS_FILE, data); return true; });

// ─── File Upload ──────────────────────────────────────────────────────────────
ipcMain.handle('file:open-dialog', async (_, options) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: options?.filters || [{ name: 'Documents', extensions: ['pdf', 'docx', 'txt'] }],
  });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

ipcMain.handle('file:read', async (_, filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  try {
    if (ext === '.txt') {
      return { text: fs.readFileSync(filePath, 'utf8'), type: 'txt' };
    }
    if (ext === '.pdf') {
      const pdfParse = require('pdf-parse');
      const buffer = fs.readFileSync(filePath);
      const data = await pdfParse(buffer);
      return { text: data.text, type: 'pdf', pages: data.numpages };
    }
    if (ext === '.docx') {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      return { text: result.value, type: 'docx' };
    }
    return { text: fs.readFileSync(filePath, 'utf8'), type: 'unknown' };
  } catch (e) {
    return { error: e.message };
  }
});

// ─── Shared HTTP helper (no external deps, forces IPv4) ──────────────────────
function forceIPv4(url) {
  // macOS resolves "localhost" → ::1 (IPv6) but Ollama only listens on 127.0.0.1
  return url.replace('localhost', '127.0.0.1');
}

function httpGet(url, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const safeUrl = forceIPv4(url);
    const lib = safeUrl.startsWith('https') ? require('https') : require('http');
    const req = lib.get(safeUrl, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve({ json: () => JSON.parse(data), text: data, status: res.statusCode }); }
        catch (e) { reject(e); }
      });
    });
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('timeout')); });
    req.on('error', reject);
  });
}

function httpPost(url, body, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const safeUrl = forceIPv4(url);
    const lib = safeUrl.startsWith('https') ? require('https') : require('http');
    const parsed = new URL(safeUrl);
    const payload = JSON.stringify(body);
    const options = {
      hostname: parsed.hostname,
      port: parsed.port || (url.startsWith('https') ? 443 : 80),
      path: parsed.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    };
    const req = lib.request(options, resolve);
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('timeout')); });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// ─── URL Scrape ───────────────────────────────────────────────────────────────
ipcMain.handle('url:scrape', async (_, url) => {
  try {
    const res = await httpGet(url, 10000);
    const cheerio = require('cheerio');
    const $ = cheerio.load(res.text);
    $('script, style, nav, footer, header, aside').remove();
    const text = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 8000);
    return { text, url };
  } catch (e) {
    return { error: e.message };
  }
});

// ─── Ollama ───────────────────────────────────────────────────────────────────
ipcMain.handle('ollama:check', async (_, url) => {
  try {
    const res = await httpGet(`${url}/api/tags`, 4000);
    const data = res.json();
    return { online: true, models: data.models?.map(m => m.name) || [] };
  } catch {
    return { online: false, models: [] };
  }
});

ipcMain.handle('ollama:models', async (_, url) => {
  try {
    const res = await httpGet(`${url}/api/tags`, 4000);
    const data = res.json();
    return data.models?.map(m => m.name) || [];
  } catch { return []; }
});

// Streaming Ollama chat via IPC events (using built-in http)
ipcMain.on('ollama:stream', async (event, { url, model, messages, options, sessionId }) => {
  // Default to high-quality parameters if not provided
  const modelOptions = {
    temperature:      options?.temperature    ?? 0.35,
    top_p:            options?.top_p          ?? 0.9,
    top_k:            options?.top_k          ?? 40,
    repeat_penalty:   options?.repeat_penalty ?? 1.1,
    num_ctx:          options?.num_ctx        ?? 8192,
    num_predict:      options?.num_predict    ?? -1,
    repeat_last_n:    64,
    presence_penalty: 0.1,
    frequency_penalty:0.1,
  };
  try {
    const res = await httpPost(`${url}/api/chat`, { model, messages, stream: true, options: modelOptions });
    let fullText = '';
    res.on('data', (chunk) => {
      const lines = chunk.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.message?.content) {
            fullText += json.message.content;
            event.sender.send(`ollama:chunk:${sessionId}`, { content: json.message.content, done: false });
          }
          if (json.done) {
            event.sender.send(`ollama:chunk:${sessionId}`, { content: '', done: true, fullText });
          }
        } catch {}
      }
    });
    res.on('end', () => {
      event.sender.send(`ollama:chunk:${sessionId}`, { content: '', done: true, fullText });
    });
    res.on('error', (e) => {
      event.sender.send(`ollama:chunk:${sessionId}`, { error: e.message, done: true });
    });
  } catch (e) {
    event.sender.send(`ollama:chunk:${sessionId}`, { error: e.message, done: true });
  }
});

// Export file
ipcMain.handle('export:save', async (_, { content, filename, ext }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: filename,
    filters: [{ name: ext === 'pdf' ? 'PDF' : 'Word Document', extensions: [ext] }],
  });
  if (result.canceled) return false;
  fs.writeFileSync(result.filePath, content, 'utf8');
  shell.openPath(result.filePath);
  return true;
});

// Window controls for Windows
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize());
ipcMain.on('window:close', () => mainWindow?.close());
