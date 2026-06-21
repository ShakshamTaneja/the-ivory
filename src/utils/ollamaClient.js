import { v4 as uuidv4 } from 'uuid';
import { humanizeChat } from './humanizer';

const ipc = window.ivory;

// In browser dev mode, use Vite proxy (/ollama → localhost:11434) to avoid CORS.
function resolveUrl(url) {
  if (ipc) return url;
  return window.location.origin + '/ollama';
}

// Build Ollama options from stored settings
function buildOptions(settings = {}) {
  return {
    temperature:    settings.temperature    ?? 0.35,
    top_p:          settings.topP           ?? 0.9,
    top_k:          settings.topK           ?? 40,
    repeat_penalty: settings.repeatPenalty  ?? 1.1,
    num_ctx:        settings.numCtx         ?? 8192,
    num_predict:    settings.numPredict     ?? -1,
    // Penalize AI-typical repetition patterns
    repeat_last_n:  64,
    // Slight presence/frequency penalties reduce formulaic writing
    presence_penalty:   0.1,
    frequency_penalty:  0.1,
  };
}

export async function checkOllama(url) {
  if (ipc) return ipc.ollama.check(url);
  try {
    const proxyUrl = resolveUrl(url);
    const res = await fetch(`${proxyUrl}/api/tags`, { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    return { online: true, models: data.models?.map(m => m.name) || [] };
  } catch { return { online: false, models: [] }; }
}

export async function getModels(url) {
  if (ipc) return ipc.ollama.models(url);
  try {
    const proxyUrl = resolveUrl(url);
    const res = await fetch(`${proxyUrl}/api/tags`);
    const data = await res.json();
    return data.models?.map(m => m.name) || [];
  } catch { return []; }
}

export function streamChat({ url, model, messages, settings = {}, onChunk, onDone, onError, humanize = true }) {
  const sessionId = uuidv4();
  const options = buildOptions(settings);

  if (ipc) {
    const unsub = ipc.ollama.onChunk(sessionId, (data) => {
      if (data.error) { onError?.(data.error); unsub(); return; }
      if (data.done) {
        const finalText = humanize ? humanizeChat(data.fullText) : data.fullText;
        onDone?.(finalText); unsub();
      } else { onChunk?.(data.content); }
    });
    ipc.ollama.stream({ url, model, messages, options, sessionId });
    return () => unsub();
  }

  // Browser dev mode — stream via Vite proxy
  const proxyUrl = resolveUrl(url);
  let cancelled = false;
  let fullText = '';
  (async () => {
    try {
      const res = await fetch(`${proxyUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, stream: true, options }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (!cancelled) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        for (const line of text.split('\n').filter(Boolean)) {
          try {
            const json = JSON.parse(line);
            if (json.message?.content) { fullText += json.message.content; onChunk?.(json.message.content); }
            if (json.done) { onDone?.(humanize ? humanizeChat(fullText) : fullText); }
          } catch {}
        }
      }
    } catch (e) { onError?.(e.message); }
  })();
  return () => { cancelled = true; };
}
