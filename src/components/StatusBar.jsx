import React, { useState } from 'react';
import { useApp } from '../App';

export default function StatusBar() {
  const { ollamaStatus, settings, profile, checkStatus } = useApp();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    await checkStatus();
    setRetrying(false);
  };

  return (
    <div className="h-7 bg-navy/80 border-t border-gold/10 flex items-center px-4 gap-6 text-[10px] font-sans shrink-0">
      <button onClick={retry} disabled={retrying}
        className="flex items-center gap-1.5 hover:opacity-80 transition-opacity disabled:opacity-50 cursor-pointer">
        <span className={`status-dot ${ollamaStatus.online ? 'bg-emerald-400' : 'bg-red-500'} ${retrying ? 'animate-pulse' : ''}`} />
        <span className="text-ivory/40 tracking-wide">
          {retrying ? 'Checking...' : ollamaStatus.online ? `Ollama · ${settings.model || 'no model'}` : 'Ollama Offline — click to retry'}
        </span>
      </button>

      {ollamaStatus.online && (
        <>
          <div className="w-px h-3 bg-white/10" />
          <div className="text-ivory/30 tracking-wide">
            {ollamaStatus.models?.length > 0
              ? `${ollamaStatus.models.length} model${ollamaStatus.models.length !== 1 ? 's' : ''} available`
              : 'No models pulled yet'}
          </div>
        </>
      )}

      {!ollamaStatus.online && (
        <>
          <div className="w-px h-3 bg-white/10" />
          <div className="text-ivory/25 tracking-wide">
            Ollama is installed — run <span className="text-gold/40 font-mono">ollama serve</span> or restart app
          </div>
        </>
      )}

      <div className="w-px h-3 bg-white/10" />
      <div className="text-ivory/30 tracking-wide">Profile {profile?.completionPercent || 0}% complete</div>
      <div className="flex-1" />
      <div className="text-gold/30 tracking-[0.15em] uppercase font-serif text-[9px]">
        THE IVORY INDEX · A Division of Adarose
      </div>
      {settings.humanize && (
        <>
          <div className="w-px h-3 bg-white/10" />
          <div className="flex items-center gap-1 text-emerald-500/60">
            <span>◈</span><span className="tracking-wide">Anti-AI Active</span>
          </div>
        </>
      )}
    </div>
  );
}
