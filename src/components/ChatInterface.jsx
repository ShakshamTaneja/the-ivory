import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../App';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';
import { humanizeChat } from '../utils/humanizer';
import { logsClient, vaultClient } from '../utils/dataClient';
import { v4 as uuidv4 } from 'uuid';

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 animate-slide-up`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center text-xs text-gold mr-2 mt-1 shrink-0">◈</div>
      )}
      <div className={isUser ? 'bubble-user' : 'bubble-ai'}>
        <div className="prose-ivory whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</div>
        {msg.timestamp && (
          <div className="text-[10px] text-ivory/25 mt-2 text-right">
            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-navy border border-gold/30 flex items-center justify-center text-xs text-gold ml-2 mt-1 shrink-0">◐</div>
      )}
    </div>
  );
}

export default function ChatInterface() {
  const { settings, profile, chatHistory, saveHistory, ollamaStatus } = useApp();
  const [sessions, setSessions] = useState(chatHistory || []);
  const [activeId, setActiveId] = useState(null);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamBuffer, setStreamBuffer] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const stopRef = useRef(null);

  const activeSession = sessions.find(s => s.id === activeId);
  const messages = activeSession?.messages || [];

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, streamBuffer]);

  const newSession = (name = null) => {
    const id = uuidv4();
    const session = { id, name: name || `Session ${sessions.length + 1}`, createdAt: new Date().toISOString(), messages: [] };
    const updated = [session, ...sessions];
    setSessions(updated);
    saveHistory(updated);
    setActiveId(id);
    return id;
  };

  const updateSession = (id, updater) => {
    setSessions(prev => {
      const updated = prev.map(s => s.id === id ? updater(s) : s);
      saveHistory(updated);
      return updated;
    });
  };

  const deleteSession = (id) => {
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    saveHistory(updated);
    if (activeId === id) setActiveId(updated[0]?.id || null);
  };

  const send = async () => {
    if (!input.trim() || streaming) return;
    const sessionId = activeId || newSession();
    const userMsg = { role: 'user', content: input.trim(), timestamp: new Date().toISOString() };
    updateSession(sessionId, s => ({ ...s, messages: [...s.messages, userMsg] }));
    setInput('');
    setStreaming(true);
    setStreamBuffer('');

    const sysPrompt = buildSystemPrompt(profile);
    const currentMsgs = [...(sessions.find(s => s.id === sessionId)?.messages || []), userMsg];
    const apiMessages = [
      { role: 'system', content: sysPrompt },
      ...currentMsgs.map(m => ({ role: m.role, content: m.content })),
    ];

    let full = '';
    stopRef.current = streamChat({
      url: settings.ollamaUrl,
      model: settings.model, settings,
      messages: apiMessages,
      humanize: settings.humanize,
      onChunk: (chunk) => { full += chunk; setStreamBuffer(full); },
      onDone: (finalText) => {
        const aiMsg = { role: 'assistant', content: finalText || full, timestamp: new Date().toISOString() };
        updateSession(sessionId, s => ({ ...s, messages: [...s.messages, aiMsg] }));
        setStreamBuffer('');
        setStreaming(false);
        logsClient.add({ action: 'AI Chat', detail: userMsg.content.slice(0, 60) });
        // Save full exchange to vault
        vaultClient.save({
          type: 'chat',
          title: `${activeSession?.name || 'Chat'}: ${userMsg.content.slice(0, 50)}`,
          content: `Q: ${userMsg.content}\n\nA: ${aiMsg.content}`,
          model: settings.model, settings,
        });
      },
      onError: (err) => {
        const errMsg = { role: 'assistant', content: `Error: ${err}. Make sure Ollama is running.`, timestamp: new Date().toISOString() };
        updateSession(sessionId, s => ({ ...s, messages: [...s.messages, errMsg] }));
        setStreamBuffer('');
        setStreaming(false);
      },
    });
  };

  const handleKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  const copyLast = () => {
    const last = messages.filter(m => m.role === 'assistant').pop();
    if (last) navigator.clipboard.writeText(last.content);
  };

  return (
    <div className="h-full flex bg-obsidian">
      {/* Session sidebar */}
      <div className="w-56 bg-navy/50 border-r border-gold/10 flex flex-col shrink-0">
        <div className="p-4 border-b border-gold/10">
          <button onClick={() => newSession()} className="btn-gold w-full text-xs">+ New Session</button>
        </div>
        <div className="flex-1 overflow-y-auto scrollable p-2 space-y-1">
          {sessions.map(s => (
            <div key={s.id}
              className={`group flex items-center gap-2 px-3 py-2.5 rounded-sm cursor-pointer transition-all duration-150
                ${s.id === activeId ? 'bg-gold/10 border border-gold/20' : 'hover:bg-white/5'}`}
              onClick={() => setActiveId(s.id)}>
              <div className="flex-1 min-w-0">
                <div className={`text-xs font-medium truncate ${s.id === activeId ? 'text-gold' : 'text-ivory/60'}`}>{s.name}</div>
                <div className="text-[10px] text-ivory/25">{s.messages.length} msg{s.messages.length !== 1 ? 's' : ''}</div>
              </div>
              <button onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                className="opacity-0 group-hover:opacity-100 text-ivory/30 hover:text-red-400 text-xs transition-all">✕</button>
            </div>
          ))}
          {sessions.length === 0 && (
            <div className="text-center py-8 text-ivory/20 text-xs">No sessions yet</div>
          )}
        </div>
      </div>

      {/* Chat main */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gold/10 flex items-center justify-between shrink-0">
          <div>
            <h1 className="font-serif text-xl text-ivory font-light">
              {activeSession?.name || 'AI Counselor'}
            </h1>
            <div className="section-label text-gold/40 text-[10px]">
              {settings.model} · {settings.humanize ? 'Anti-AI Active' : 'Raw Mode'}
            </div>
          </div>
          <div className="flex gap-2">
            {messages.length > 0 && (
              <>
                <button onClick={copyLast} className="btn-ghost text-xs px-3 py-1.5">Copy Last</button>
                <button onClick={() => {
                  const text = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n---\n\n');
                  navigator.clipboard.writeText(text);
                }} className="btn-ghost text-xs px-3 py-1.5">Export</button>
              </>
            )}
            {streaming && stopRef.current && (
              <button onClick={() => { stopRef.current?.(); setStreaming(false); setStreamBuffer(''); }}
                className="btn-danger text-xs px-3 py-1.5">Stop</button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto scrollable px-6 py-6">
          {!activeId ? (
            <div className="h-full flex flex-col items-center justify-center text-center animate-fade-in">
              <div className="text-4xl text-gold/20 mb-4">◈</div>
              <div className="font-serif text-2xl text-ivory/40 font-light mb-2">THE IVORY Counselor</div>
              <p className="text-ivory/25 text-sm max-w-md leading-relaxed">
                Start a new session to get personalized admissions guidance, essay help, visa advice, and more — tailored to your exact profile.
              </p>
              <button onClick={() => newSession()} className="btn-gold mt-6">Begin Session →</button>
            </div>
          ) : (
            <>
              {messages.length === 0 && (
                <div className="text-center py-10 animate-fade-in">
                  <div className="text-ivory/20 text-sm">Session started. What would you like to work on?</div>
                  <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    {['Help me write my SOP', 'Find scholarships for me', 'Prepare F1 visa interview', 'Improve my resume', 'Analyze my profile'].map(s => (
                      <button key={s} onClick={() => { setInput(s); inputRef.current?.focus(); }}
                        className="text-xs px-3 py-1.5 border border-gold/20 rounded-sm text-ivory/50 hover:border-gold/50 hover:text-ivory/80 transition-all">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m, i) => <MessageBubble key={i} msg={m} />)}
              {streamBuffer && (
                <div className="flex justify-start mb-4 animate-fade-in">
                  <div className="w-7 h-7 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center text-xs text-gold mr-2 mt-1 shrink-0 animate-pulse-gold">◈</div>
                  <div className="bubble-ai typing-cursor">
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">{streamBuffer}</div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Input */}
        {activeId && (
          <div className="px-6 py-4 border-t border-gold/10 shrink-0">
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey}
                  placeholder="Ask your counselor anything — essays, scholarships, visa, universities..."
                  className="input-field resize-none min-h-[44px] max-h-40 py-3 pr-4"
                  rows={1}
                  style={{ height: 'auto' }}
                  onInput={e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'; }}
                  disabled={streaming} />
              </div>
              <button onClick={send} disabled={!input.trim() || streaming || !ollamaStatus.online}
                className="btn-gold px-5 py-3 disabled:opacity-30 disabled:cursor-not-allowed shrink-0">
                {streaming ? '...' : 'Send'}
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-ivory/20">⏎ Send · Shift+⏎ New line</span>
              {!ollamaStatus.online && <span className="text-[10px] text-red-400/60">· Start Ollama to chat</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
