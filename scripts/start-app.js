// THE IVORY — Unified app starter
// Starts data server + vite + electron in the correct order
const { spawn, execSync } = require('child_process');
const http = require('http');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const isElectron = process.argv.includes('--electron');
const VITE_PORT = isElectron ? 3000 : 5173;

function log(msg) { console.log(`[IVORY] ${msg}`); }

// Kill stale processes on our ports
[3000, 5173, 5174, 5175, 11435].forEach(port => {
  try {
    const pids = execSync(`lsof -ti:${port} 2>/dev/null`, { encoding: 'utf8' }).trim();
    if (pids) {
      pids.split('\n').forEach(pid => { try { process.kill(parseInt(pid), 'SIGKILL'); } catch {} });
      log(`Cleared port ${port}`);
    }
  } catch {}
});

// Wait helper — TCP-level check (works regardless of HTTP response)
const net = require('net');
function waitForPort(port, maxMs = 30000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      const sock = new net.Socket();
      sock.setTimeout(1000);
      sock.once('connect', () => { sock.destroy(); resolve(true); });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() - start > maxMs) reject(new Error(`Timeout waiting for port ${port}`));
        else setTimeout(check, 400);
      });
      sock.once('timeout', () => {
        sock.destroy();
        if (Date.now() - start > maxMs) reject(new Error(`Timeout waiting for port ${port}`));
        else setTimeout(check, 400);
      });
      sock.connect(port, '127.0.0.1');
    };
    check();
  });
}

// Start data server
log('Starting data server...');
const dataProc = spawn('node', ['data-server.js'], { cwd: ROOT, stdio: 'inherit' });

// Start vite
log(`Starting Vite on port ${VITE_PORT}...`);
const viteBin = path.join(ROOT, 'node_modules', '.bin', 'vite');
const viteProc = spawn(viteBin, ['--port', String(VITE_PORT), '--strictPort', '--host', '127.0.0.1'], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, IVORY_PORT: String(VITE_PORT) },
});
viteProc.stdout.on('data', d => process.stdout.write(`[VITE] ${d}`));
viteProc.stderr.on('data', d => process.stderr.write(`[VITE] ${d}`));
viteProc.on('error', e => log(`Vite failed to start: ${e.message}`));
viteProc.on('exit', code => { if (code !== 0 && code !== null) log(`Vite exited with code ${code}`); });

// Cleanup on exit
function cleanup() {
  log('Shutting down...');
  try { dataProc.kill(); } catch {}
  try { viteProc.kill(); } catch {}
  process.exit(0);
}
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

// Wait for services then optionally launch Electron
(async () => {
  try {
    log('Waiting for data server...');
    await waitForPort(11435);
    log('Data server ready ✓');

    log('Waiting for Vite...');
    await waitForPort(VITE_PORT);
    log('Vite ready ✓');

    if (isElectron) {
      log('Launching Electron...');
      const electronBin = path.join(ROOT, 'node_modules', '.bin', 'electron');
      const electronProc = spawn(electronBin, ['.'], {
        cwd: ROOT,
        stdio: ['inherit', 'inherit', 'pipe'], // suppress stderr (CoreText noise)
        env: { ...process.env, IVORY_PORT: String(VITE_PORT) },
      });
      electronProc.on('close', () => { log('Electron closed'); cleanup(); });
    } else {
      log(`\n  ✓ THE IVORY running at http://localhost:${VITE_PORT}\n`);
    }
  } catch (e) {
    log(`Startup failed: ${e.message}`);
    cleanup();
  }
})();
