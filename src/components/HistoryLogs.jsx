import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { logsClient, vaultClient } from '../utils/dataClient';

export default function HistoryLogs() {
  const { chatHistory, saveHistory } = useApp();
  const [logs, setLogs] = useState([]);
  const [vault, setVault] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [tab, setTab] = useState('vault');
  const [search, setSearch] = useState('');
  const [expandedSession, setExpandedSession] = useState(null);

  useEffect(() => {
    logsClient.get().then(l => setLogs(l || []));
    vaultClient.get().then(v => setVault(v || []));
  }, []);

  const clearLogs = async () => {
    setLogs([]);
    await logsClient.clear();
  };

  const clearHistory = async () => {
    await saveHistory([]);
  };

  const filteredSessions = chatHistory.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.messages.some(m => m.content.toLowerCase().includes(search.toLowerCase()))
  );

  const filteredLogs = logs.filter(l =>
    !l.vault && (!search || l.action?.toLowerCase().includes(search.toLowerCase()) || l.detail?.toLowerCase().includes(search.toLowerCase()))
  );

  const exportSessions = () => {
    const text = chatHistory.map(s =>
      `=== ${s.name} (${new Date(s.createdAt).toLocaleDateString()}) ===\n\n` +
      s.messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n---\n\n')
    ).join('\n\n\n');
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="h-full flex flex-col bg-obsidian">
      <div className="px-8 py-6 border-b border-gold/10 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="font-serif text-3xl text-ivory font-light">History & Logs</h1>
          <div className="flex gap-2">
            {tab === 'sessions' && chatHistory.length > 0 && (
              <>
                <button onClick={exportSessions} className="btn-ghost text-xs">Export All</button>
                <button onClick={clearHistory} className="btn-danger text-xs">Clear History</button>
              </>
            )}
            {tab === 'logs' && logs.length > 0 && (
              <button onClick={clearLogs} className="btn-danger text-xs">Clear Logs</button>
            )}
          </div>
        </div>
        <input className="input-field text-sm max-w-sm mb-4" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        <div className="flex gap-1">
          {[
            ['vault', `📄 Document Vault (${vault.length})`],
            ['sessions', `💬 Chat Sessions (${chatHistory.length})`],
            ['logs', `📋 Activity Logs (${logs.length})`],
          ].map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id); setSelectedDoc(null); }}
              className={`px-4 py-2 text-sm border-b-2 transition-all ${tab === id ? 'border-gold text-gold' : 'border-transparent text-ivory/40 hover:text-ivory/70'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex">
        {/* ── VAULT ── */}
        {tab === 'vault' && (
          <div className="flex-1 flex overflow-hidden">
            {/* List */}
            <div className="w-72 border-r border-gold/10 overflow-y-auto scrollable p-4 space-y-2">
              {vault.length === 0 ? (
                <div className="text-center py-16 text-ivory/20 text-sm">
                  <div className="text-3xl mb-3">📄</div>
                  Generate essays, SOPs, or chat with the AI — everything saves here automatically.
                </div>
              ) : vault.filter(d => !search || d.title?.toLowerCase().includes(search.toLowerCase()) || d.content?.toLowerCase().includes(search.toLowerCase()))
                .map((doc, i) => (
                  <div key={i} onClick={() => setSelectedDoc(doc)}
                    className={`card cursor-pointer transition-all text-left ${selectedDoc === doc ? 'border-gold/60 bg-gold/5' : 'hover:border-gold/30'}`}>
                    <div className="flex items-start gap-2">
                      <span className="text-base mt-0.5">{doc.type === 'essay' ? '✦' : doc.type === 'chat' ? '◎' : doc.type === 'resume' ? '▣' : '◆'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-ivory/90 text-xs font-medium leading-snug line-clamp-2">{doc.title}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`tag text-[10px] px-1.5 py-0.5 border rounded-sm ${doc.type === 'essay' ? 'tag-gold' : doc.type === 'chat' ? 'tag-navy' : 'tag-emerald'}`}>
                            {doc.type?.toUpperCase() || 'DOC'}
                          </span>
                          {doc.wordCount > 0 && <span className="text-[10px] text-ivory/25">{doc.wordCount}w</span>}
                        </div>
                        <div className="text-[10px] text-ivory/20 mt-1">
                          {new Date(doc.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
            {/* Preview */}
            <div className="flex-1 overflow-y-auto scrollable p-8">
              {selectedDoc ? (
                <div className="max-w-3xl animate-fade-in">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="section-label text-gold/50 mb-1">{selectedDoc.type?.toUpperCase()}</div>
                      <h2 className="font-serif text-xl text-ivory font-light">{selectedDoc.title}</h2>
                      <div className="text-xs text-ivory/30 mt-1">
                        {selectedDoc.wordCount} words · {selectedDoc.model} · {new Date(selectedDoc.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <button onClick={() => navigator.clipboard.writeText(selectedDoc.content)} className="btn-ghost text-xs px-3 py-1.5">Copy</button>
                  </div>
                  <div className="gold-divider mb-6" />
                  <div className="prose-ivory whitespace-pre-wrap text-sm leading-8">{selectedDoc.content}</div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-center">
                  <div>
                    <div className="text-4xl text-gold/10 mb-4">📄</div>
                    <div className="font-serif text-xl text-ivory/20 font-light">Select a document to preview</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {(tab === 'sessions' || tab === 'logs') && <div className="flex-1 overflow-y-auto scrollable p-8">
        {tab === 'sessions' && (
          <div className="space-y-3 max-w-3xl">
            {filteredSessions.length === 0 ? (
              <div className="text-center py-16 text-ivory/20">
                <div className="text-3xl mb-3">◎</div>
                <div className="font-serif text-xl font-light">No chat sessions yet</div>
                <div className="text-sm mt-2">Start a conversation in the AI Counselor</div>
              </div>
            ) : filteredSessions.map(session => (
              <div key={session.id} className="card animate-slide-up">
                <div className="flex items-start justify-between cursor-pointer" onClick={() => setExpandedSession(expandedSession === session.id ? null : session.id)}>
                  <div>
                    <div className="text-ivory/90 font-medium">{session.name}</div>
                    <div className="text-xs text-ivory/30 mt-0.5">
                      {new Date(session.createdAt).toLocaleString()} · {session.messages.length} messages
                    </div>
                    {session.messages.length > 0 && (
                      <div className="text-xs text-ivory/30 mt-1 line-clamp-1">
                        {session.messages[0].content.slice(0, 80)}...
                      </div>
                    )}
                  </div>
                  <span className="text-gold/40 text-sm">{expandedSession === session.id ? '▲' : '▼'}</span>
                </div>
                {expandedSession === session.id && (
                  <div className="mt-4 space-y-3 border-t border-white/5 pt-4 max-h-80 overflow-y-auto scrollable">
                    {session.messages.map((m, i) => (
                      <div key={i} className={`text-xs p-3 rounded-sm ${m.role === 'user' ? 'bg-navy border border-gold/10' : 'bg-charcoal border border-white/5'}`}>
                        <div className={`section-label mb-1 ${m.role === 'user' ? 'text-gold/60' : 'text-ivory/40'}`}>{m.role === 'user' ? 'YOU' : '◈ IVORY'}</div>
                        <div className="text-ivory/70 leading-relaxed whitespace-pre-wrap">{m.content}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'logs' && (
          <div className="max-w-2xl">
            {filteredLogs.length === 0 ? (
              <div className="text-center py-16 text-ivory/20">
                <div className="text-3xl mb-3">◷</div>
                <div className="font-serif text-xl font-light">No activity logged yet</div>
              </div>
            ) : (
              <div className="space-y-0">
                {filteredLogs.map((log, i) => (
                  <div key={i} className={`flex items-start gap-4 py-3 px-4 text-sm border-b border-white/5 hover:bg-white/[0.02] transition-colors animate-slide-up`} style={{ animationDelay: `${Math.min(i * 20, 200)}ms` }}>
                    <div className="text-ivory/20 text-xs font-mono w-32 shrink-0 mt-0.5">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      <br />
                      <span className="text-[10px]">{new Date(log.timestamp).toLocaleDateString()}</span>
                    </div>
                    <div className="flex-1">
                      <div className="text-ivory/70 font-medium">{log.action}</div>
                      {log.detail && <div className="text-ivory/30 text-xs mt-0.5">{log.detail}</div>}
                    </div>
                    <div className="text-gold/20 text-xs">◦</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>}
      </div>
    </div>
  );
}
