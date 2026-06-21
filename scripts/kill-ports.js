// Kill any stale processes on our ports before starting
const { execSync } = require('child_process');
const PORTS = [3000, 5173, 5174, 5175, 11435];

PORTS.forEach(port => {
  try {
    const result = execSync(`lsof -ti:${port} 2>/dev/null`, { encoding: 'utf8' }).trim();
    if (result) {
      result.split('\n').forEach(pid => {
        try { execSync(`kill -9 ${pid} 2>/dev/null`); } catch {}
      });
      console.log(`[IVORY] Cleared port ${port}`);
    }
  } catch {}
});

console.log('[IVORY] Ports cleared — starting services...');
