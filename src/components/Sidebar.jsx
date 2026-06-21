import React from 'react';
import { useApp } from '../App';

const NAV = [
  { id: 'dashboard', icon: '◈', label: 'Dashboard' },
  { id: 'chat', icon: '◎', label: 'AI Counselor' },
  { id: 'essay', icon: '✦', label: 'Essay Studio' },
  { id: 'scholarships', icon: '◆', label: 'Scholarships' },
  { id: 'f1visa', icon: '⬡', label: 'F1 Visa Center' },
  { id: 'resume', icon: '▣', label: 'Resume Builder' },
  { id: 'universities', icon: '◉', label: 'University Hub' },
  { id: 'tracker', icon: '▦', label: 'App Tracker' },
  { id: 'interview', icon: '◈', label: 'Interview Prep' },
  { id: 'workprofile', icon: '▤', label: 'Work Profile' },
  { id: 'profile', icon: '◐', label: 'Profile Analyzer' },
];

const BOTTOM_NAV = [
  { id: 'history', icon: '◷', label: 'History & Logs' },
  { id: 'settings', icon: '◌', label: 'Settings' },
];

export default function Sidebar() {
  const { route, setRoute, profile, ollamaStatus } = useApp();

  return (
    <aside className="w-64 bg-navy flex flex-col border-r border-gold/10 shrink-0 h-full">
      {/* Logo */}
      <div className="pt-8 pb-5 px-5 border-b border-gold/10">
        <img
          src="/src/assets/logo.png"
          alt="THE IVORY INDEX"
          className="w-full h-auto mb-2"
          style={{ maxHeight: '110px', objectFit: 'contain' }}
          onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
        />
        {/* Fallback text logo if image fails */}
        <div style={{ display: 'none' }}>
          <div className="font-serif text-2xl tracking-[0.2em] shimmer-text font-light mb-0.5">
            THE IVORY INDEX
          </div>
          <div className="text-[9px] text-gold/40 tracking-[0.15em] uppercase font-sans leading-tight mt-1">
            Strategic Education &<br />Admissions Research Division
          </div>
          <div className="text-[8px] text-gold/30 tracking-[0.2em] uppercase font-sans mt-1">
            A Division of Adarose
          </div>
        </div>
        <div className="mt-2 w-full h-px bg-gradient-to-r from-gold/40 via-gold/20 to-transparent" />
        <div className="text-[8px] text-gold/30 tracking-[0.25em] uppercase font-sans text-center mt-2">
          Scientia · Disciplina · Impactus
        </div>
      </div>

      {/* Profile pill */}
      {profile?.personal?.name && (
        <div className="mx-4 mt-4 px-3 py-2.5 rounded-sm bg-gold/5 border border-gold/15 cursor-pointer hover:border-gold/30 transition-colors"
          onClick={() => setRoute('profile')}>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gold/40 to-bronze/40 border border-gold/30 flex items-center justify-center text-xs font-serif text-gold font-semibold">
              {profile.personal.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-ivory/90 text-xs font-medium truncate">{profile.personal.name}</div>
              <div className="text-gold/50 text-[10px]">{profile.completionPercent || 0}% complete</div>
            </div>
          </div>
          <div className="mt-2 h-0.5 bg-charcoal rounded-full overflow-hidden">
            <div className="h-full bg-gold rounded-full transition-all duration-500"
              style={{ width: `${profile.completionPercent || 0}%` }} />
          </div>
        </div>
      )}

      {/* Main nav */}
      <nav className="flex-1 py-4 overflow-y-auto scrollable">
        <div className="section-label px-5 mb-2 text-gold/30">Navigation</div>
        {NAV.map(item => (
          <button key={item.id}
            onClick={() => setRoute(item.id)}
            className={`nav-item w-full text-left ${route === item.id ? 'nav-item-active' : ''}`}>
            <span className="text-base w-5 text-center">{item.icon}</span>
            <span>{item.label}</span>
            {route === item.id && (
              <span className="ml-auto w-1 h-1 rounded-full bg-gold animate-pulse-gold" />
            )}
          </button>
        ))}
      </nav>

      {/* Bottom nav */}
      <div className="border-t border-gold/10 py-3">
        {BOTTOM_NAV.map(item => (
          <button key={item.id}
            onClick={() => setRoute(item.id)}
            className={`nav-item w-full text-left ${route === item.id ? 'nav-item-active' : ''}`}>
            <span className="text-base w-5 text-center">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}

        {/* Ollama status */}
        <div className="mx-4 mt-3 px-3 py-2 rounded-sm bg-obsidian/50 border border-white/5">
          <div className="flex items-center gap-2">
            <span className={`status-dot ${ollamaStatus.online ? 'bg-emerald-400' : 'bg-red-500'}`} />
            <span className="text-[10px] text-ivory/40 tracking-wide">
              {ollamaStatus.online ? 'Ollama Connected' : 'Ollama Offline'}
            </span>
          </div>
        </div>

        {/* Legal */}
        <div className="px-5 mt-3 pb-2">
          <div className="text-[8px] text-gold/30 tracking-[0.15em] uppercase leading-relaxed font-semibold">
            A Division of Adarose
          </div>
          <div className="text-[8px] text-gold/20 tracking-[0.1em] uppercase leading-relaxed mt-1">
            Est. MMXXV · v1.0.0
          </div>
        </div>
      </div>
    </aside>
  );
}
