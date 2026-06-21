// Universal data client — talks to the THE IVORY local data API (port 11435)
// Works identically in Electron, Chrome, Edge, Safari, or any browser.
// Electron starts the server in main.js. Browser uses the Vite proxy.
// All data lives in ~/.theivorry/ — one source of truth, always in sync.

const BASE = '/api';

async function get(endpoint, fallback = null) {
  try {
    const res = await fetch(`${BASE}${endpoint}`);
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

async function post(endpoint, data) {
  try {
    const res = await fetch(`${BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch { return { ok: false }; }
}

async function del(endpoint) {
  try {
    const res = await fetch(`${BASE}${endpoint}`, { method: 'DELETE' });
    return await res.json();
  } catch { return { ok: false }; }
}

// Check if data server is reachable
export async function ping() {
  try {
    const res = await fetch(`${BASE}/ping`);
    return res.ok;
  } catch { return false; }
}

// Nuke everything — profile, history, vault, tracker, scholarships, universities, logs
export async function resetAll() {
  return del('/reset');
}

// Reset only one category (keeps everything else)
export async function resetCategory(key) {
  // key: 'profile' | 'history' | 'tracker' | 'scholarships' | 'universities' | 'logs'
  return del(`/${key}`);
}

// ─── Profile ──────────────────────────────────────────────────────────────────
export const profileClient = {
  get:  () => get('/profile', { onboarded: false }),
  save: (data) => post('/profile', data),
};

// ─── History ──────────────────────────────────────────────────────────────────
export const historyClient = {
  get:   () => get('/history', []),
  save:  (sessions) => post('/history', sessions),
  clear: () => del('/history'),
};

// ─── Logs ─────────────────────────────────────────────────────────────────────
export const logsClient = {
  get:   () => get('/logs', []),
  add:   (entry) => post('/logs', entry),
  clear: () => del('/logs'),
};

// ─── Document Vault — every generated essay/SOP/letter saved ─────────────────
export const vaultClient = {
  get:  () => get('/logs', []).then(logs => (logs || []).filter(l => l.vault)),
  save: (doc) => post('/logs', {
    vault: true,
    type: doc.type,          // 'essay' | 'sop' | 'chat' | 'letter' | 'resume' | 'scholarship'
    title: doc.title,
    content: doc.content,
    wordCount: doc.content?.split(/\s+/).filter(Boolean).length || 0,
    model: doc.model,
    action: `[${doc.type?.toUpperCase() || 'DOC'}] ${doc.title}`,
  }),
};

// ─── Universities ─────────────────────────────────────────────────────────────
export const universitiesClient = {
  get:  () => get('/universities', null),
  save: (data) => post('/universities', data),
};

// ─── Scholarships ─────────────────────────────────────────────────────────────
export const scholarshipsClient = {
  get:  () => get('/scholarships', []),
  save: (data) => post('/scholarships', data),
};

// ─── Tracker ──────────────────────────────────────────────────────────────────
export const trackerClient = {
  get:  () => get('/tracker', { columns: { applied: [], interview: [], decision: [], accepted: [], rejected: [] } }),
  save: (data) => post('/tracker', data),
};

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settingsClient = {
  get:  () => get('/settings', { ollamaUrl: 'http://localhost:11434', model: 'llama3.2', humanize: true }),
  save: (data) => post('/settings', data),
};
