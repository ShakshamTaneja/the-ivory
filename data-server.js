// THE IVORY — Local Data API Server
// Runs on port 11435. Started by Electron automatically.
// For browser-only mode: node data-server.js
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 11435;
const DATA_DIR = path.join(os.homedir(), '.theivorry');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJSON(file, fallback) {
  try { if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  return fallback;
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}
const FILE = (key) => path.join(DATA_DIR, `${key}.json`);

const DEFAULTS = {
  profile:      { onboarded: false },
  history:      [],
  universities: null,
  scholarships: [],
  tracker:      { columns: { applied: [], interview: [], decision: [], accepted: [], rejected: [] } },
  settings:     { ollamaUrl: 'http://localhost:11434', model: 'llama3.2', humanize: true, theme: 'dark' },
  logs:         [],
};

// ─── University deep scraper + LLM extractor ─────────────────────────────────

function fetchUrl(rawUrl, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('Too many redirects'));
    let targetUrl;
    try { targetUrl = new URL(rawUrl); } catch { return reject(new Error('Invalid URL')); }
    const lib = targetUrl.protocol === 'https:' ? https : http;
    const options = {
      hostname: targetUrl.hostname,
      path: targetUrl.pathname + targetUrl.search,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 12000,
    };
    const req = lib.request(options, (r) => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) {
        const next = r.headers.location.startsWith('http')
          ? r.headers.location
          : `${targetUrl.origin}${r.headers.location}`;
        return resolve(fetchUrl(next, redirects + 1));
      }
      let data = '';
      r.setEncoding('utf8');
      r.on('data', c => { if (data.length < 800000) data += c; });
      r.on('end', () => resolve({ html: data, status: r.statusCode }));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Request timed out')); });
    req.end();
  });
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getMeta(html, name, attr = 'name') {
  const re = new RegExp(`<meta[^>]+${attr}=["']${name}["'][^>]*content=["']([^"']{0,800})["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']{0,800})["'][^>]*${attr}=["']${name}["']`, 'i');
  return (html.match(re) || html.match(re2) || [])[1]?.trim() || '';
}

async function fetchPage(url) {
  try {
    const { html } = await fetchUrl(url);
    return htmlToText(html).slice(0, 4000);
  } catch { return ''; }
}

function callOllama(ollamaUrl, model, prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      options: { temperature: 0.1, num_predict: 1200 },
    });
    let target;
    try { target = new URL(`${ollamaUrl}/api/chat`); } catch { return reject(new Error('Bad Ollama URL')); }
    const lib = target.protocol === 'https:' ? https : http;
    const req = lib.request({
      hostname: target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : 80),
      path: target.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      timeout: 60000,
    }, (r) => {
      let data = '';
      r.setEncoding('utf8');
      r.on('data', c => data += c);
      r.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error('Bad Ollama response')); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Ollama timeout')); });
    req.write(body);
    req.end();
  });
}

async function scrapeUniversity(websiteUrl, ollamaUrl = 'http://localhost:11434', model = 'llama3.2') {
  const base = new URL(websiteUrl);
  const origin = base.origin;

  // Fetch multiple pages in parallel for maximum data
  const pageSlugs = ['', '/about', '/admissions', '/graduate/admissions', '/tuition', '/costs', '/financial-aid', '/academics', '/programs'];
  const pageTexts = await Promise.all(
    pageSlugs.map(slug => fetchPage(origin + slug))
  );

  // Also try fetching the provided URL directly if different from origin
  let mainPageText = pageTexts[0];
  if (base.pathname !== '/') {
    const direct = await fetchPage(websiteUrl);
    if (direct.length > mainPageText.length) mainPageText = direct;
  }

  // Get meta tags from main page HTML for title/description fallback
  const { html: mainHtml } = await fetchUrl(websiteUrl).catch(() => ({ html: '' }));
  const metaDesc = getMeta(mainHtml, 'description') || getMeta(mainHtml, 'og:description', 'property');
  const titleMatch = mainHtml.match(/<title[^>]*>([^<]{0,120})<\/title>/i);
  const pageTitle = titleMatch?.[1]?.trim() || '';

  const combinedText = [mainPageText, ...pageTexts.slice(1)]
    .filter(Boolean)
    .join('\n\n---\n\n')
    .slice(0, 14000);

  // LLM extraction prompt — asks for every field as JSON
  const prompt = `You are a university data extractor. Extract ALL available information from the following university website text and return ONLY valid JSON.

University website: ${websiteUrl}
Page title: ${pageTitle}
Meta description: ${metaDesc}

Website content:
${combinedText}

Return a JSON object with these exact keys (use null for unknown values):
{
  "name": "Full official university name",
  "shortName": "Common abbreviation (e.g. MIT, UCLA)",
  "country": "Country name",
  "city": "City name",
  "ranking": "World/national ranking number only (e.g. 25)",
  "acceptanceRate": "Acceptance rate as number only (e.g. 15 for 15%)",
  "tuition": "Annual tuition in USD as number only (e.g. 55000)",
  "programs": ["list", "of", "available", "programs/majors"],
  "deadlines": {
    "fall": "Fall application deadline (e.g. Dec 15)",
    "spring": "Spring deadline if available"
  },
  "gre": "GRE requirement (e.g. 320 or Not Required)",
  "ielts": "Minimum IELTS score as number (e.g. 7.0)",
  "toefl": "Minimum TOEFL score as number (e.g. 100)",
  "about": "2-3 sentence description of the university",
  "reviews": "Any student reviews, ratings, or reputation info found",
  "fees": "Breakdown of all fees (application fee, housing, meal plan, etc.)",
  "scholarships": "Any scholarships or financial aid mentioned",
  "campusLife": "Info about campus life, housing, activities",
  "researchAreas": "Key research areas or strengths",
  "notableAlumni": "Any notable alumni or achievements mentioned",
  "accreditation": "Accreditation info if mentioned"
}

Return ONLY the JSON object, no other text.`;

  let extracted = {};
  try {
    const ollamaRes = await callOllama(ollamaUrl, model, prompt);
    const content = ollamaRes?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]+\}/);
    if (jsonMatch) extracted = JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.log('[IVORY] Ollama extraction failed, using fallback:', e.message);
  }

  // Fallback values from meta if LLM didn't extract them
  if (!extracted.about && metaDesc) extracted.about = metaDesc;
  if (!extracted.name && pageTitle) extracted.name = pageTitle;

  return { ok: true, ...extracted, _source: websiteUrl };
}

// ─── HTTP Server ───────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = req.url.split('?')[0];
  let body = '';
  req.on('data', c => body += c);
  req.on('end', async () => {
    try {
      const parsed = body ? JSON.parse(body) : null;

      // ─── Async route: scrape university website ──────────────────────────
      if (req.method === 'POST' && url === '/api/fetch-uni') {
        if (!parsed?.url) { res.writeHead(400); res.end(JSON.stringify({ error: 'url required' })); return; }
        try {
          const info = await scrapeUniversity(
            parsed.url,
            parsed.ollamaUrl || 'http://localhost:11434',
            parsed.model || 'llama3.2'
          );
          res.writeHead(200);
          res.end(JSON.stringify(info));
        } catch (e) {
          res.writeHead(200);
          res.end(JSON.stringify({ ok: false, error: e.message }));
        }
        return;
      }

      const routes = {
        'GET /api/ping':          () => ({ ok: true, dataDir: DATA_DIR }),
        'GET /api/profile':       () => readJSON(FILE('profile'), DEFAULTS.profile),
        'POST /api/profile':      () => { const m = { ...readJSON(FILE('profile'), {}), ...parsed, onboarded: true }; writeJSON(FILE('profile'), m); return m; },
        'GET /api/history':       () => readJSON(FILE('history'), DEFAULTS.history),
        'POST /api/history':      () => { writeJSON(FILE('history'), parsed); return { ok: true }; },
        'DELETE /api/history':    () => { writeJSON(FILE('history'), []); return { ok: true }; },
        'GET /api/universities':  () => readJSON(FILE('universities'), DEFAULTS.universities),
        'POST /api/universities': () => { writeJSON(FILE('universities'), parsed); return { ok: true }; },
        'GET /api/scholarships':  () => readJSON(FILE('scholarships'), DEFAULTS.scholarships),
        'POST /api/scholarships': () => { writeJSON(FILE('scholarships'), parsed); return { ok: true }; },
        'GET /api/tracker':       () => readJSON(FILE('tracker'), DEFAULTS.tracker),
        'POST /api/tracker':      () => { writeJSON(FILE('tracker'), parsed); return { ok: true }; },
        'GET /api/settings':      () => readJSON(FILE('settings'), DEFAULTS.settings),
        'POST /api/settings':     () => { writeJSON(FILE('settings'), parsed); return { ok: true }; },
        'GET /api/logs':          () => readJSON(FILE('logs'), DEFAULTS.logs),
        'POST /api/logs':         () => {
          const logs = readJSON(FILE('logs'), []);
          logs.unshift({ ...parsed, timestamp: new Date().toISOString() });
          writeJSON(FILE('logs'), logs.slice(0, 1000));
          return { ok: true };
        },
        'DELETE /api/logs':         () => { writeJSON(FILE('logs'), []); return { ok: true }; },
        'DELETE /api/profile':      () => { writeJSON(FILE('profile'), DEFAULTS.profile); return { ok: true }; },
        'DELETE /api/tracker':      () => { writeJSON(FILE('tracker'), DEFAULTS.tracker); return { ok: true }; },
        'DELETE /api/scholarships': () => { writeJSON(FILE('scholarships'), []); return { ok: true }; },
        'DELETE /api/universities': () => { writeJSON(FILE('universities'), null); return { ok: true }; },
        'DELETE /api/settings':     () => { writeJSON(FILE('settings'), DEFAULTS.settings); return { ok: true }; },

        // ─── NUCLEAR RESET — wipes EVERYTHING and starts fresh ─────────────
        'DELETE /api/reset':      () => {
          ['profile','history','universities','scholarships','tracker','settings','logs'].forEach(k => {
            try { fs.unlinkSync(FILE(k)); } catch {}
          });
          console.log('[IVORY] FULL RESET — all data wiped');
          return { ok: true, reset: true, message: 'All data wiped. Restart the app.' };
        },
      };

      const handler = routes[`${req.method} ${url}`];
      if (handler) {
        res.writeHead(200);
        res.end(JSON.stringify(handler()));
      } else {
        res.writeHead(404);
        res.end(JSON.stringify({ error: 'Not found' }));
      }
    } catch (e) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[IVORY] Data server running → http://127.0.0.1:${PORT}`);
  console.log(`[IVORY] Data stored at: ${DATA_DIR}`);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log('[IVORY] Data server already running on port', PORT);
  } else {
    console.error('[IVORY] Data server error:', e.message);
    process.exit(1);
  }
});
