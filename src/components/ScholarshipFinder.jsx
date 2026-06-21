import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';
import { scholarshipsClient } from '../utils/dataClient';

const SEED_SCHOLARSHIPS = [
  { id: 's1', name: 'Fulbright Foreign Student Program', amount: 'Full funding', deadline: 'Oct 15', country: 'USA', level: ['Masters', 'PhD'], field: 'All fields', eligibility: 'International students', description: 'Prestigious US government scholarship covering tuition, living allowance, health insurance.', url: 'https://foreign.fulbrightonline.org', tags: ['Government', 'Full Funding', 'USA'] },
  { id: 's2', name: 'Chevening Scholarship', amount: '£18,000+', deadline: 'Nov 1', country: 'UK', level: ['Masters'], field: 'All fields', eligibility: 'Commonwealth citizens, 2 years work exp', description: 'UK government scholarship for future leaders. Covers tuition, living costs, travel.', url: 'https://chevening.org', tags: ['Government', 'UK', 'Leadership'] },
  { id: 's3', name: 'DAAD Scholarships', amount: '€934/month', deadline: 'Various', country: 'Germany', level: ['Masters', 'PhD'], field: 'All fields', eligibility: 'International students with good academic record', description: 'German Academic Exchange Service scholarships for study in Germany.', url: 'https://daad.de', tags: ['Government', 'Germany', 'Monthly Stipend'] },
  { id: 's4', name: 'Gates Cambridge Scholarship', amount: 'Full funding', deadline: 'Oct 12', country: 'UK', level: ['Masters', 'PhD'], field: 'All fields', eligibility: 'Non-UK citizens applying to Cambridge', description: 'Full scholarship to study at University of Cambridge. Extremely competitive.', url: 'https://gatescambridge.org', tags: ['Full Funding', 'Cambridge', 'Prestigious'] },
  { id: 's5', name: 'Commonwealth Scholarship', amount: 'Full funding', deadline: 'Dec 15', country: 'UK', level: ['Masters', 'PhD'], field: 'Development-related', eligibility: 'Commonwealth citizens from developing countries', description: 'For students from low and middle income Commonwealth countries to study in the UK.', url: 'https://cscuk.fcdo.gov.uk', tags: ['Commonwealth', 'Development', 'Full Funding'] },
  { id: 's6', name: 'Erasmus Mundus Joint Masters', amount: '€1,400/month', deadline: 'Jan - Mar', country: 'Europe', level: ['Masters'], field: 'Various', eligibility: 'International students', description: 'EU-funded joint masters across multiple European universities.', url: 'https://erasmus-mundus.eu', tags: ['EU', 'Multi-country', 'Monthly Stipend'] },
  { id: 's7', name: 'MasterCard Foundation Scholars', amount: 'Full funding', deadline: 'Varies', country: 'Multiple', level: ['Masters'], field: 'Development, STEM', eligibility: 'African students with demonstrated leadership', description: 'For African students with talent but lack financial resources.', url: 'https://mastercardfdn.org/scholars', tags: ['Africa', 'Leadership', 'Full Funding'] },
  { id: 's8', name: 'QS Leadership Scholarship', amount: '$5,000', deadline: 'Rolling', country: 'Multiple', level: ['Masters', 'MBA'], field: 'Business, Leadership', eligibility: 'Open to all', description: 'Merit-based scholarship for demonstrated leadership potential.', tags: ['Merit', 'MBA', 'Leadership'] },
];

const BLANK = { name: '', amount: '', deadline: '', country: '', level: ['Masters'], field: '', eligibility: '', description: '', url: '', tags: '' };

export default function ScholarshipFinder() {
  const { settings, profile, ollamaStatus } = useApp();
  const [scholarships, setScholarships] = useState([]);
  const [search, setSearch] = useState('');
  const [filterLevel, setFilterLevel] = useState('All');
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [aiMatches, setAiMatches] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    scholarshipsClient.get().then(stored => setScholarships(stored?.length ? stored : SEED_SCHOLARSHIPS));
  }, []);

  const save = async (data) => {
    setScholarships(data);
    await scholarshipsClient.save(data);
  };

  const handleAdd = async () => {
    if (!form.name) return;
    const newS = { ...form, id: `custom_${Date.now()}`, level: Array.isArray(form.level) ? form.level : [form.level], tags: typeof form.tags === 'string' ? form.tags.split(',').map(s => s.trim()) : form.tags };
    await save([...scholarships, newS]);
    setShowAdd(false);
    setForm(BLANK);
  };

  const filtered = scholarships.filter(s => {
    const q = search.toLowerCase();
    return (filterLevel === 'All' || s.level?.includes(filterLevel)) && (!q || s.name.toLowerCase().includes(q) || s.field?.toLowerCase().includes(q) || s.country?.toLowerCase().includes(q));
  });

  const getAiMatches = () => {
    setAiLoading(true);
    setAiMatches('');
    let accum = '';
    streamChat({
      url: settings.ollamaUrl, model: settings.model, humanize: false,
      messages: [
        { role: 'system', content: buildSystemPrompt(profile) },
        { role: 'user', content: `Based on my profile, analyze these scholarships and tell me which 3-5 are my best matches and why. Rate my chances (High/Medium/Low) for each. Be specific about why I qualify or don't.\n\nScholarships:\n${scholarships.map(s => `- ${s.name}: ${s.eligibility}, Amount: ${s.amount}, Deadline: ${s.deadline}`).join('\n')}` },
      ],
      onChunk: (c) => { accum += c; setAiMatches(accum); },
      onDone: () => setAiLoading(false),
      onError: () => setAiLoading(false),
    });
  };

  return (
    <div className="h-full flex bg-obsidian">
      {/* List */}
      <div className="w-80 bg-navy/30 border-r border-gold/10 flex flex-col shrink-0">
        <div className="p-5 border-b border-gold/10 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-xl text-ivory font-light">Scholarships</h1>
            <button onClick={() => setShowAdd(!showAdd)} className="btn-gold text-xs px-3 py-1.5">+ Add</button>
          </div>
          <input className="input-field text-sm" placeholder="Search scholarships..." value={search} onChange={e => setSearch(e.target.value)} />
          <div className="flex gap-1.5">
            {['All', 'Masters', 'PhD', 'MBA'].map(l => (
              <button key={l} onClick={() => setFilterLevel(l)}
                className={`text-xs px-2.5 py-1 rounded-sm border transition-all ${filterLevel === l ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-ivory/40'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto scrollable p-3 space-y-2">
          {filtered.map(s => (
            <div key={s.id} onClick={() => setSelected(s)}
              className={`card cursor-pointer transition-all duration-150 ${selected?.id === s.id ? 'border-gold/60 bg-gold/5' : 'hover:border-gold/30'}`}>
              <div className="text-ivory/90 text-sm font-medium leading-tight">{s.name}</div>
              <div className="text-gold/60 text-xs mt-1 font-mono">{s.amount}</div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[10px] text-ivory/30">📅 {s.deadline}</span>
                <span className="text-[10px] text-ivory/30">🌍 {s.country}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {s.tags?.slice(0, 2).map(t => <span key={t} className="tag-gold text-[10px] px-1.5 py-0.5">{t}</span>)}
              </div>
            </div>
          ))}
        </div>
        <div className="p-3 border-t border-gold/10 text-center text-[10px] text-ivory/25">
          {scholarships.length} scholarships in database
        </div>
      </div>

      {/* Detail / Add / AI */}
      <div className="flex-1 overflow-y-auto scrollable">
        {showAdd ? (
          <div className="p-8 max-w-2xl animate-slide-up">
            <h2 className="font-serif text-2xl text-gold font-light mb-2">Add Scholarship</h2>
            <div className="gold-divider mb-6" />
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><label className="section-label block mb-1.5">Scholarship Name *</label><input className="input-field" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div><label className="section-label block mb-1.5">Amount / Award</label><input className="input-field" placeholder="e.g. Full funding / $10,000" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
              <div><label className="section-label block mb-1.5">Application Deadline</label><input className="input-field" placeholder="e.g. Nov 1" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></div>
              <div><label className="section-label block mb-1.5">Country</label><input className="input-field" value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} /></div>
              <div><label className="section-label block mb-1.5">Field of Study</label><input className="input-field" value={form.field} onChange={e => setForm(f => ({ ...f, field: e.target.value }))} /></div>
              <div className="col-span-2"><label className="section-label block mb-1.5">Eligibility Requirements</label><input className="input-field" value={form.eligibility} onChange={e => setForm(f => ({ ...f, eligibility: e.target.value }))} /></div>
              <div className="col-span-2"><label className="section-label block mb-1.5">Description</label><textarea className="input-field resize-none h-20" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div><label className="section-label block mb-1.5">Website URL</label><input className="input-field" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} /></div>
              <div><label className="section-label block mb-1.5">Tags (comma separated)</label><input className="input-field" placeholder="Merit, STEM, Leadership" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} /></div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowAdd(false)} className="btn-ghost">Cancel</button>
              <button onClick={handleAdd} className="btn-gold">Add Scholarship</button>
            </div>
          </div>
        ) : selected ? (
          <div className="p-8 max-w-2xl animate-fade-in">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="font-serif text-2xl text-ivory font-light">{selected.name}</h2>
                <div className="flex gap-2 mt-2">
                  {selected.tags?.map(t => <span key={t} className="tag-gold">{t}</span>)}
                </div>
              </div>
              <div className="text-right">
                <div className="font-serif text-2xl text-gold font-light">{selected.amount}</div>
                <div className="text-xs text-ivory/40 mt-0.5">Award value</div>
              </div>
            </div>
            <div className="gold-divider mb-6" />
            <div className="grid grid-cols-2 gap-4 mb-6">
              {[{ l: 'Deadline', v: selected.deadline }, { l: 'Country', v: selected.country }, { l: 'Level', v: selected.level?.join(', ') }, { l: 'Field', v: selected.field }].map(item => (
                <div key={item.l} className="card">
                  <div className="section-label mb-1">{item.l}</div>
                  <div className="text-ivory/80 text-sm">{item.v}</div>
                </div>
              ))}
            </div>
            <div className="card mb-4">
              <div className="section-label mb-2">Eligibility</div>
              <p className="text-ivory/70 text-sm">{selected.eligibility}</p>
            </div>
            <div className="card mb-6">
              <div className="section-label mb-2">Description</div>
              <p className="text-ivory/70 text-sm leading-relaxed">{selected.description}</p>
            </div>
            {selected.url && <a href={selected.url} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs">Apply Now ↗</a>}
          </div>
        ) : (
          <div className="p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-serif text-2xl text-ivory font-light">AI Match Analysis</h2>
                <div className="gold-divider mt-2" />
              </div>
              <button onClick={getAiMatches} disabled={!ollamaStatus.online || aiLoading || !profile?.personal?.name}
                className="btn-gold disabled:opacity-30">
                {aiLoading ? 'Analyzing...' : 'Analyze My Matches'}
              </button>
            </div>
            {!profile?.personal?.name && <div className="card border-burgundy/30 mb-4"><p className="text-ivory/50 text-sm">Complete your profile to get personalized scholarship matches.</p></div>}
            {aiMatches ? (
              <div className="card max-w-3xl">
                <div className="prose-ivory whitespace-pre-wrap text-sm leading-7">{aiMatches}{aiLoading && <span className="typing-cursor" />}</div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-20 text-center">
                <div>
                  <div className="text-4xl text-gold/10 mb-4">◆</div>
                  <div className="font-serif text-xl text-ivory/20 font-light">Click "Analyze My Matches" to get AI-powered scholarship recommendations</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
