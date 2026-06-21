import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { logsClient } from '../utils/dataClient';

const QUICK_ACTIONS_GRAD = [
  { icon: '✦', label: 'Write SOP / Essay', route: 'essay', desc: 'SOP, Personal Statement, Scholarship Essay' },
  { icon: '◆', label: 'Find Scholarships', route: 'scholarships', desc: 'Match scholarships to your profile' },
  { icon: '⬡', label: 'F1 Visa Prep', route: 'f1visa', desc: 'DS-160, mock interview, documents' },
  { icon: '▣', label: 'Build Resume', route: 'resume', desc: 'Upload, parse, and rebuild your CV' },
  { icon: '◉', label: 'University Hub', route: 'universities', desc: 'Search, compare, add universities' },
  { icon: '◈', label: 'Mock Interview', route: 'interview', desc: 'Practice with AI feedback' },
];

const QUICK_ACTIONS_UG = [
  { icon: '✦', label: 'Common App Essay', route: 'essay', desc: 'Personal essay, Why School, supplements' },
  { icon: '◉', label: 'College Shortlist', route: 'universities', desc: 'Find & compare bachelor\'s programs' },
  { icon: '◆', label: 'Scholarships', route: 'scholarships', desc: 'Freshman scholarships & financial aid' },
  { icon: '⬡', label: 'F1 Visa Prep', route: 'f1visa', desc: 'Student visa checklist & mock interview' },
  { icon: '▣', label: 'Activities Resume', route: 'resume', desc: 'Common App activity list & resume' },
  { icon: '◈', label: 'College Interview', route: 'interview', desc: 'Practice admissions interviews' },
];

const TIPS_GRAD = [
  'Strong SOPs focus on the WHY — why this field, why this program, why now.',
  'F1 visa officers look for strong ties to home country. Prepare evidence.',
  'Apply to at least 3 reach, 4 match, and 2 safety schools.',
  'Scholarship deadlines are often 2-3 months before admission deadlines.',
  'Request LORs at least 6 weeks before the earliest deadline.',
  'A GRE score in the 80th percentile puts you in a competitive range for most top programs.',
  'Your SOP and resume should tell one coherent story — not repeat each other.',
];

const TIPS_UG = [
  'The best Common App essays are specific and personal — admissions officers read thousands of vague ones.',
  'Apply to at least 2 safety, 4 match, and 3 reach schools. Diversify your list.',
  'SAT/ACT scores matter but so does everything else — essays can tip the scale.',
  'Many US universities are test-optional. Check before you apply.',
  'Request teacher recommendations in September or October — not December.',
  'Your activity list is as important as your GPA. Show depth, not just breadth.',
  'Early Decision increases your chances — but only if a school is truly your first choice.',
  'CSS Profile / FAFSA can unlock significant financial aid. File early.',
  'Research universities by major — the "ranking" matters less than fit for your field.',
];

export default function Dashboard() {
  const { setRoute, profile, chatHistory, ollamaStatus } = useApp();
  const isUndergrad = profile?.journey === 'undergrad';
  const QUICK_ACTIONS = isUndergrad ? QUICK_ACTIONS_UG : QUICK_ACTIONS_GRAD;
  const TIPS = isUndergrad ? TIPS_UG : TIPS_GRAD;
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const [time, setTime] = useState(new Date());
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    logsClient.get().then(l => setLogs((l || []).slice(0, 5)));
  }, []);

  const name = profile?.personal?.name?.split(' ')[0] || 'Scholar';
  const hour = time.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stats = [
    { label: 'Sessions', value: chatHistory.length, icon: '◎', color: 'text-gold' },
    { label: 'Profile', value: `${profile?.completionPercent || 0}%`, icon: '◐', color: 'text-emerald-400' },
    { label: 'AI Status', value: ollamaStatus.online ? 'Online' : 'Offline', icon: '◈', color: ollamaStatus.online ? 'text-emerald-400' : 'text-red-400' },
    { label: 'LLM Models Available', value: ollamaStatus.models?.length || 0, icon: '◆', color: 'text-gold' },
  ];

  return (
    <div className="h-full overflow-y-auto scrollable bg-obsidian p-8">
      {/* Header */}
      <div className="mb-8 animate-slide-up">
        <div className="section-label text-gold/40 mb-2">
          {time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
        <h1 className="font-serif text-4xl font-light text-ivory">
          {greeting}, <span className="text-gold">{name}</span>
        </h1>
        <div className="gold-divider mt-3" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {stats.map((s, i) => (
          <div key={s.label} className="card animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="section-label mb-2">{s.label}</div>
                <div className={`font-serif text-3xl font-light ${s.color}`}>{s.value}</div>
              </div>
              <span className={`text-2xl ${s.color} opacity-50`}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="col-span-2 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <div className="section-label mb-4">Quick Actions</div>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((a, i) => (
              <button key={a.route} onClick={() => setRoute(a.route)}
                className="card text-left hover:border-gold/50 hover:bg-gold/5 group transition-all duration-200"
                style={{ animationDelay: `${200 + i * 40}ms` }}>
                <div className="flex items-start gap-3">
                  <span className="text-xl text-gold/60 group-hover:text-gold transition-colors">{a.icon}</span>
                  <div>
                    <div className="text-ivory/90 font-medium text-sm mb-0.5">{a.label}</div>
                    <div className="text-ivory/40 text-xs leading-relaxed">{a.desc}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-4 animate-slide-up" style={{ animationDelay: '300ms' }}>
          {/* Daily Tip */}
          <div className="card border-l-2 border-l-gold">
            <div className="section-label mb-2 text-gold/60">◈ Counselor's Tip</div>
            <p className="text-ivory/70 text-sm leading-relaxed font-sans italic">"{tip}"</p>
          </div>

          {/* Profile completion */}
          <div className="card">
            <div className="section-label mb-3">Profile Strength</div>
            <div className="space-y-2">
              {[
                { label: 'Personal Info', done: !!profile?.personal?.name },
                { label: 'Academic Records', done: !!profile?.academic?.gpa },
                { label: 'Test Scores', done: !!(profile?.academic?.ielts || profile?.academic?.toefl) },
                { label: 'Goals Set', done: !!(profile?.goals?.fields?.length > 0) },
                { label: 'Resume Uploaded', done: !!profile?.rawText },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className={`text-xs ${item.done ? 'text-emerald-400' : 'text-ivory/20'}`}>
                    {item.done ? '✓' : '○'}
                  </span>
                  <span className={`text-xs ${item.done ? 'text-ivory/70' : 'text-ivory/30'}`}>{item.label}</span>
                </div>
              ))}
            </div>
            <button className="btn-ghost w-full mt-4 text-xs" onClick={() => setRoute('profile')}>
              Complete Profile →
            </button>
          </div>

          {/* Recent activity */}
          {logs.length > 0 && (
            <div className="card">
              <div className="section-label mb-3">Recent Activity</div>
              <div className="space-y-2">
                {logs.map((log, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-gold/40 text-xs mt-0.5">◦</span>
                    <div>
                      <div className="text-ivory/60 text-xs">{log.action}</div>
                      <div className="text-ivory/25 text-[10px]">
                        {new Date(log.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ollama status */}
          {!ollamaStatus.online && (
            <div className="card border-gold/20 bg-gold/5">
              <div className="section-label text-gold mb-2 flex items-center gap-2">
                <span className="animate-pulse-gold">◈</span>
                {window.ivory ? 'Starting AI Engine...' : '⚠ Ollama Offline'}
              </div>
              <p className="text-ivory/50 text-xs leading-relaxed">
                {window.ivory
                  ? 'Ollama is starting automatically. AI features will be ready in a few seconds.'
                  : <>Run <code className="text-gold/80 font-mono">ollama serve</code> to enable AI.</>}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
