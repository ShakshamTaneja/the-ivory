import React, { useState, useEffect } from 'react';
import { getUniversities, addUniversity, deleteUniversity } from '../utils/universityDB';
import { useApp } from '../App';

const BLANK_UNI = { name: '', shortName: '', country: 'USA', ranking: '', acceptanceRate: '', tuition: '', programs: '', deadlines: { fall: '', spring: '' }, gre: '', ielts: '', toefl: '', notes: '', website: '', logo: '🏛️' };

function UniCard({ uni, selected, onSelect, onDelete, compare, onToggleCompare }) {
  return (
    <div className={`card cursor-pointer group transition-all duration-200 ${selected ? 'border-gold/70 bg-gold/5' : ''} ${compare ? 'border-emerald-400/40' : ''}`}
      onClick={() => onSelect(uni)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className="text-2xl">{uni.logo}</span>
          <div className="flex-1 min-w-0">
            <div className="text-ivory/90 font-medium text-sm leading-tight">{uni.name}</div>
            <div className="text-ivory/40 text-xs mt-0.5">{uni.country} · Rank #{uni.ranking}</div>
          </div>
        </div>
        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={e => { e.stopPropagation(); onToggleCompare(uni); }}
            className={`text-xs px-2 py-0.5 border rounded-sm transition-all ${compare ? 'border-emerald-400/60 text-emerald-400' : 'border-white/20 text-ivory/30'}`}>
            {compare ? '✓' : '+'}
          </button>
          {uni.id?.startsWith('custom_') && (
            <button onClick={e => { e.stopPropagation(); onDelete(uni.id); }}
              className="text-xs px-2 py-0.5 border border-red-500/30 text-red-400/60 rounded-sm hover:border-red-500/60">✕</button>
          )}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="text-[11px] text-ivory/40"><span className="text-gold/60">Acceptance</span> {uni.acceptanceRate}%</div>
        <div className="text-[11px] text-ivory/40"><span className="text-gold/60">Tuition</span> ${Number(uni.tuition).toLocaleString()}/yr</div>
        {uni.ielts && <div className="text-[11px] text-ivory/40"><span className="text-gold/60">IELTS</span> {uni.ielts}+</div>}
        {uni.gre && <div className="text-[11px] text-ivory/40"><span className="text-gold/60">GRE</span> {typeof uni.gre === 'object' ? `${uni.gre.verbal}V/${uni.gre.quant}Q` : uni.gre}</div>}
      </div>
    </div>
  );
}

function UniDetail({ uni, onClose }) {
  if (!uni) return null;
  const programs = Array.isArray(uni.programs) ? uni.programs : (uni.programs || '').split(',').map(s => s.trim()).filter(Boolean);
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between p-6 border-b border-gold/10">
        <div className="flex items-center gap-4">
          <span className="text-4xl">{uni.logo}</span>
          <div>
            <h2 className="font-serif text-2xl text-ivory font-light">{uni.name}</h2>
            <div className="section-label text-gold/50 mt-1">{uni.country} · Ranked #{uni.ranking}</div>
          </div>
        </div>
        <button onClick={onClose} className="text-ivory/30 hover:text-ivory/70 text-lg">✕</button>
      </div>
      <div className="flex-1 overflow-y-auto scrollable p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Acceptance Rate', value: `${uni.acceptanceRate}%` },
            { label: 'Annual Tuition', value: `$${Number(uni.tuition).toLocaleString()}` },
            { label: 'IELTS Minimum', value: uni.ielts ? `${uni.ielts}` : 'N/A' },
            { label: 'TOEFL Minimum', value: uni.toefl ? `${uni.toefl}` : 'N/A' },
            { label: 'GRE Required', value: uni.gre ? (typeof uni.gre === 'object' ? `${uni.gre.verbal}V / ${uni.gre.quant}Q` : uni.gre) : 'Not Required' },
            { label: 'Fall Deadline', value: uni.deadlines?.fall || 'N/A' },
          ].map(item => (
            <div key={item.label} className="card">
              <div className="section-label mb-1">{item.label}</div>
              <div className="font-serif text-lg text-gold font-light">{item.value}</div>
            </div>
          ))}
        </div>
        <div>
          <div className="section-label mb-3">Programs Available</div>
          <div className="flex flex-wrap gap-2">
            {programs.map(p => <span key={p} className="tag-gold">{p}</span>)}
          </div>
        </div>
        {uni.notes && (
          <div className="card border-l-2 border-l-gold/40">
            <div className="section-label mb-2">About</div>
            <p className="text-ivory/60 text-sm leading-relaxed whitespace-pre-line">{uni.notes}</p>
          </div>
        )}
        {uni.fees && (
          <div className="card">
            <div className="section-label mb-2">Fees Breakdown</div>
            <p className="text-ivory/60 text-sm leading-relaxed whitespace-pre-line">{uni.fees}</p>
          </div>
        )}
        {uni.scholarships && (
          <div className="card">
            <div className="section-label mb-2">Scholarships & Financial Aid</div>
            <p className="text-ivory/60 text-sm leading-relaxed">{uni.scholarships}</p>
          </div>
        )}
        {uni.reviews && (
          <div className="card border-l-2 border-l-emerald-400/30">
            <div className="section-label mb-2">Reviews & Reputation</div>
            <p className="text-ivory/60 text-sm leading-relaxed">{uni.reviews}</p>
          </div>
        )}
        {uni.campusLife && (
          <div className="card">
            <div className="section-label mb-2">Campus Life</div>
            <p className="text-ivory/60 text-sm leading-relaxed">{uni.campusLife}</p>
          </div>
        )}
        {uni.researchAreas && (
          <div className="card">
            <div className="section-label mb-2">Research Strengths</div>
            <p className="text-ivory/60 text-sm leading-relaxed">{uni.researchAreas}</p>
          </div>
        )}
        {(uni.notableAlumni || uni.accreditation) && (
          <div className="grid grid-cols-2 gap-4">
            {uni.notableAlumni && <div className="card"><div className="section-label mb-1">Notable Alumni</div><p className="text-ivory/60 text-xs">{uni.notableAlumni}</p></div>}
            {uni.accreditation && <div className="card"><div className="section-label mb-1">Accreditation</div><p className="text-ivory/60 text-xs">{uni.accreditation}</p></div>}
          </div>
        )}
        {uni.website && (
          <a href={uni.website} target="_blank" rel="noopener noreferrer" className="btn-ghost inline-block text-xs">
            Visit Website ↗
          </a>
        )}
      </div>
    </div>
  );
}

async function fetchUniData(url, ollamaUrl, model) {
  const res = await fetch('http://127.0.0.1:11435/api/fetch-uni', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, ollamaUrl, model }),
  });
  return res.json();
}

const BLANK_RICH = {
  ...BLANK_UNI,
  reviews: '', fees: '', scholarships: '', campusLife: '', researchAreas: '', notableAlumni: '', accreditation: '', city: '',
};

function AutoField({ label, value, autoFilled }) {
  return (
    <div className={`relative transition-all duration-300 ${autoFilled ? 'ring-1 ring-emerald-400/30 rounded-sm' : ''}`}>
      <label className="section-label block mb-1.5 flex items-center gap-1.5">
        {label}
        {autoFilled && <span className="text-[9px] text-emerald-400/70 tracking-widest">AUTO</span>}
      </label>
    </div>
  );
}

function AddUniModal({ onClose, onAdd }) {
  const { settings } = useApp();
  const [form, setForm] = useState(BLANK_RICH);
  const [autoFilled, setAutoFilled] = useState({});
  const [fetching, setFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState(null);
  const [fetchLog, setFetchLog] = useState('');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleFetch = async () => {
    const url = form.website.trim();
    if (!url || !url.startsWith('http')) return;
    setFetching(true);
    setFetchStatus(null);
    setFetchLog('Scraping website pages...');
    try {
      setFetchLog('Fetching admissions, tuition, about pages...');
      const data = await fetchUniData(url, settings.ollamaUrl, settings.model);
      if (!data.ok) { setFetchStatus('error'); setFetchLog(data.error || 'Failed'); return; }

      setFetchLog('Filling fields...');
      const filled = {};
      const update = {};

      const tryFill = (formKey, val, transform) => {
        const v = transform ? transform(val) : val;
        if (v !== null && v !== undefined && v !== '' && String(v).trim() !== '') {
          update[formKey] = v;
          filled[formKey] = true;
        }
      };

      tryFill('name', data.name);
      tryFill('shortName', data.shortName);
      tryFill('country', data.country);
      tryFill('city', data.city);
      tryFill('ranking', data.ranking, v => Number(v) || '');
      tryFill('acceptanceRate', data.acceptanceRate, v => Number(v) || '');
      tryFill('tuition', data.tuition, v => Number(v) || '');
      tryFill('gre', data.gre);
      tryFill('ielts', data.ielts, v => Number(v) || '');
      tryFill('toefl', data.toefl, v => Number(v) || '');
      tryFill('programs', data.programs, v => Array.isArray(v) ? v.join(', ') : v);
      tryFill('deadlines', data.deadlines, v => ({ fall: v?.fall || '', spring: v?.spring || '' }));
      tryFill('reviews', data.reviews);
      tryFill('fees', data.fees);
      tryFill('scholarships', data.scholarships);
      tryFill('campusLife', data.campusLife);
      tryFill('researchAreas', data.researchAreas);
      tryFill('notableAlumni', data.notableAlumni);
      tryFill('accreditation', data.accreditation);

      // Build rich notes combining all narrative info
      const notesParts = [
        data.about,
        data.reviews ? `Reviews: ${data.reviews}` : '',
        data.scholarships ? `Scholarships: ${data.scholarships}` : '',
        data.campusLife ? `Campus: ${data.campusLife}` : '',
        data.researchAreas ? `Research: ${data.researchAreas}` : '',
      ].filter(Boolean);
      if (notesParts.length) { update.notes = notesParts.join('\n\n'); filled.notes = true; }
      if (data.fees) { update.fees = data.fees; filled.fees = true; }

      setForm(f => ({ ...f, ...update }));
      setAutoFilled(filled);
      setFetchStatus('ok');
      const count = Object.keys(filled).length;
      setFetchLog(`✓ Auto-filled ${count} fields using AI + web scraping`);
    } catch (e) {
      setFetchStatus('error');
      setFetchLog(e.message || 'Network error');
    } finally {
      setFetching(false);
    }
  };

  const handleWebsiteBlur = () => {
    if (form.website.startsWith('http') && fetchStatus === null) handleFetch();
  };

  const handleAdd = async () => {
    if (!form.name.trim()) return;
    const programs = typeof form.programs === 'string'
      ? form.programs.split(',').map(s => s.trim()).filter(Boolean)
      : form.programs;
    await onAdd({
      ...form, programs,
      ranking: Number(form.ranking) || 0,
      acceptanceRate: Number(form.acceptanceRate) || 0,
      tuition: Number(form.tuition) || 0,
      ielts: Number(form.ielts) || null,
      toefl: Number(form.toefl) || null,
    });
    onClose();
  };

  const af = (key) => autoFilled[key];
  const labelClass = (key) => `section-label block mb-1.5 flex items-center gap-1.5 ${af(key) ? 'text-emerald-400/80' : ''}`;
  const fieldClass = (key) => `input-field ${af(key) ? 'border-emerald-400/30 bg-emerald-400/5' : ''}`;
  const badge = (key) => af(key) ? <span className="text-[9px] text-emerald-400/60 tracking-widest font-mono">AI</span> : null;

  return (
    <div className="fixed inset-0 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-navy border border-gold/20 rounded-sm w-full max-w-3xl max-h-[92vh] overflow-y-auto scrollable animate-slide-up">

        {/* Header */}
        <div className="p-6 border-b border-gold/10 flex items-center justify-between sticky top-0 bg-navy z-10">
          <div>
            <h2 className="font-serif text-xl text-gold font-light">Add University</h2>
            <p className="text-[11px] text-ivory/30 mt-0.5">Enter website URL to auto-fill all fields with AI</p>
          </div>
          <button onClick={onClose} className="text-ivory/30 hover:text-ivory/70">✕</button>
        </div>

        {/* Website + Fetch bar — always visible at top */}
        <div className="p-6 pb-0">
          <label className="section-label block mb-1.5">Website URL — paste to auto-fill everything</label>
          <div className="flex gap-2">
            <input
              className="input-field flex-1"
              value={form.website}
              onChange={e => { set('website', e.target.value); setFetchStatus(null); setAutoFilled({}); setFetchLog(''); }}
              onBlur={handleWebsiteBlur}
              placeholder="https://mit.edu  or  https://stanford.edu"
            />
            <button
              onClick={handleFetch}
              disabled={fetching || !form.website.startsWith('http')}
              className={`px-4 py-1.5 text-xs border rounded-sm transition-all whitespace-nowrap font-medium ${
                fetching        ? 'border-gold/30 text-gold/40 cursor-wait animate-pulse' :
                fetchStatus === 'ok'    ? 'border-emerald-400/50 text-emerald-400 bg-emerald-400/5' :
                fetchStatus === 'error' ? 'border-red-400/50 text-red-400' :
                'border-gold/50 text-gold hover:bg-gold/10'
              }`}
            >
              {fetching ? '⟳ Scanning...' : fetchStatus === 'ok' ? '✓ Done' : fetchStatus === 'error' ? '✕ Retry' : '⚡ Auto-Fill'}
            </button>
          </div>

          {/* Status bar */}
          {(fetching || fetchLog) && (
            <div className={`mt-2 text-[11px] px-3 py-1.5 rounded-sm border ${
              fetching ? 'border-gold/20 text-gold/50 bg-gold/5 animate-pulse' :
              fetchStatus === 'ok' ? 'border-emerald-400/20 text-emerald-400/70 bg-emerald-400/5' :
              'border-red-400/20 text-red-400/70 bg-red-400/5'
            }`}>
              {fetchLog}
            </div>
          )}
        </div>

        <div className="p-6 grid grid-cols-2 gap-4">

          {/* ── Core Info ── */}
          <div className="col-span-2 border-t border-gold/10 pt-4">
            <div className="section-label text-gold/40 mb-3 tracking-widest text-[10px]">CORE INFORMATION</div>
          </div>

          <div className="col-span-2">
            <label className={labelClass('name')}>University Name * {badge('name')}</label>
            <input className={fieldClass('name')} value={form.name} onChange={e => set('name', e.target.value)} placeholder="Full university name" />
          </div>
          <div>
            <label className={labelClass('shortName')}>Short Name {badge('shortName')}</label>
            <input className={fieldClass('shortName')} value={form.shortName} onChange={e => set('shortName', e.target.value)} placeholder="e.g. MIT" />
          </div>
          <div>
            <label className={labelClass('country')}>Country {badge('country')}</label>
            <input className={fieldClass('country')} value={form.country} onChange={e => set('country', e.target.value)} placeholder="e.g. USA" />
          </div>
          <div>
            <label className={labelClass('city')}>City {badge('city')}</label>
            <input className={fieldClass('city')} value={form.city || ''} onChange={e => set('city', e.target.value)} placeholder="e.g. Cambridge" />
          </div>
          <div>
            <label className={labelClass('ranking')}>World Ranking {badge('ranking')}</label>
            <input className={fieldClass('ranking')} type="number" value={form.ranking} onChange={e => set('ranking', e.target.value)} placeholder="e.g. 25" />
          </div>

          {/* ── Admissions ── */}
          <div className="col-span-2 border-t border-gold/10 pt-4">
            <div className="section-label text-gold/40 mb-3 tracking-widest text-[10px]">ADMISSIONS & REQUIREMENTS</div>
          </div>

          <div>
            <label className={labelClass('acceptanceRate')}>Acceptance Rate % {badge('acceptanceRate')}</label>
            <input className={fieldClass('acceptanceRate')} type="number" value={form.acceptanceRate} onChange={e => set('acceptanceRate', e.target.value)} placeholder="e.g. 15" />
          </div>
          <div>
            <label className={labelClass('gre')}>GRE Required {badge('gre')}</label>
            <input className={fieldClass('gre')} value={form.gre} onChange={e => set('gre', e.target.value)} placeholder="e.g. 320 or Not Required" />
          </div>
          <div>
            <label className={labelClass('ielts')}>IELTS Minimum {badge('ielts')}</label>
            <input className={fieldClass('ielts')} type="number" step="0.5" value={form.ielts} onChange={e => set('ielts', e.target.value)} placeholder="e.g. 7.0" />
          </div>
          <div>
            <label className={labelClass('toefl')}>TOEFL Minimum {badge('toefl')}</label>
            <input className={fieldClass('toefl')} type="number" value={form.toefl} onChange={e => set('toefl', e.target.value)} placeholder="e.g. 100" />
          </div>
          <div>
            <label className={labelClass('deadlines')}>Fall Deadline {badge('deadlines')}</label>
            <input className={fieldClass('deadlines')} value={form.deadlines.fall} onChange={e => set('deadlines', { ...form.deadlines, fall: e.target.value })} placeholder="e.g. Dec 15" />
          </div>
          <div>
            <label className="section-label block mb-1.5">Spring Deadline</label>
            <input className="input-field" value={form.deadlines.spring} onChange={e => set('deadlines', { ...form.deadlines, spring: e.target.value })} placeholder="e.g. Oct 1" />
          </div>

          {/* ── Fees ── */}
          <div className="col-span-2 border-t border-gold/10 pt-4">
            <div className="section-label text-gold/40 mb-3 tracking-widest text-[10px]">FEES & FINANCES</div>
          </div>

          <div>
            <label className={labelClass('tuition')}>Annual Tuition USD {badge('tuition')}</label>
            <input className={fieldClass('tuition')} type="number" value={form.tuition} onChange={e => set('tuition', e.target.value)} placeholder="e.g. 55000" />
          </div>
          <div>
            <label className={labelClass('scholarships')}>Scholarships / Aid {badge('scholarships')}</label>
            <input className={fieldClass('scholarships')} value={form.scholarships || ''} onChange={e => set('scholarships', e.target.value)} placeholder="Merit aid, fellowships..." />
          </div>
          <div className="col-span-2">
            <label className={labelClass('fees')}>Full Fees Breakdown {badge('fees')}</label>
            <textarea className={`${fieldClass('fees')} resize-none h-16`} value={form.fees || ''} onChange={e => set('fees', e.target.value)} placeholder="Application fee, housing, meal plan, health insurance..." />
          </div>

          {/* ── Academics ── */}
          <div className="col-span-2 border-t border-gold/10 pt-4">
            <div className="section-label text-gold/40 mb-3 tracking-widest text-[10px]">ACADEMICS & PROGRAMS</div>
          </div>

          <div className="col-span-2">
            <label className={labelClass('programs')}>Programs Available {badge('programs')}</label>
            <input className={fieldClass('programs')} value={typeof form.programs === 'string' ? form.programs : (form.programs || []).join(', ')} onChange={e => set('programs', e.target.value)} placeholder="Computer Science, Data Science, AI..." />
          </div>
          <div className="col-span-2">
            <label className={labelClass('researchAreas')}>Research Strengths {badge('researchAreas')}</label>
            <textarea className={`${fieldClass('researchAreas')} resize-none h-16`} value={form.researchAreas || ''} onChange={e => set('researchAreas', e.target.value)} placeholder="Key research areas and strengths..." />
          </div>
          <div>
            <label className={labelClass('accreditation')}>Accreditation {badge('accreditation')}</label>
            <input className={fieldClass('accreditation')} value={form.accreditation || ''} onChange={e => set('accreditation', e.target.value)} placeholder="e.g. AACSB, ABET..." />
          </div>
          <div>
            <label className={labelClass('notableAlumni')}>Notable Alumni {badge('notableAlumni')}</label>
            <input className={fieldClass('notableAlumni')} value={form.notableAlumni || ''} onChange={e => set('notableAlumni', e.target.value)} placeholder="e.g. Elon Musk, Sundar Pichai..." />
          </div>

          {/* ── Life & Reviews ── */}
          <div className="col-span-2 border-t border-gold/10 pt-4">
            <div className="section-label text-gold/40 mb-3 tracking-widest text-[10px]">CAMPUS LIFE & REVIEWS</div>
          </div>

          <div className="col-span-2">
            <label className={labelClass('campusLife')}>Campus Life {badge('campusLife')}</label>
            <textarea className={`${fieldClass('campusLife')} resize-none h-16`} value={form.campusLife || ''} onChange={e => set('campusLife', e.target.value)} placeholder="Housing, clubs, activities, student life..." />
          </div>
          <div className="col-span-2">
            <label className={labelClass('reviews')}>Reviews & Reputation {badge('reviews')}</label>
            <textarea className={`${fieldClass('reviews')} resize-none h-16`} value={form.reviews || ''} onChange={e => set('reviews', e.target.value)} placeholder="Student reviews, ratings, reputation info..." />
          </div>
          <div className="col-span-2">
            <label className={labelClass('notes')}>About / Notes {badge('notes')}</label>
            <textarea className={`${fieldClass('notes')} resize-none h-20`} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="General description, counselor notes..." />
          </div>
        </div>

        <div className="p-6 border-t border-gold/10 flex items-center gap-3 justify-between sticky bottom-0 bg-navy">
          <div className="text-[11px] text-ivory/25">
            {Object.keys(autoFilled).length > 0 && `${Object.keys(autoFilled).length} fields auto-filled by AI`}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-ghost">Cancel</button>
            <button onClick={handleAdd} disabled={!form.name.trim()} className="btn-gold disabled:opacity-40">Add University</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UniversityHub() {
  const { profile } = useApp();
  const [unis, setUnis] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [filterCountry, setFilterCountry] = useState('All');
  const [compareList, setCompareList] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showCompare, setShowCompare] = useState(false);

  useEffect(() => { getUniversities().then(setUnis); }, []);

  const countries = ['All', ...new Set(unis.map(u => u.country))];
  const filtered = unis.filter(u => {
    const q = search.toLowerCase();
    return (filterCountry === 'All' || u.country === filterCountry) &&
      (!q || u.name.toLowerCase().includes(q) || u.shortName?.toLowerCase().includes(q) || u.programs?.some?.(p => p.toLowerCase().includes(q)));
  });

  const toggleCompare = (uni) => {
    setCompareList(prev => prev.find(u => u.id === uni.id) ? prev.filter(u => u.id !== uni.id) : prev.length < 4 ? [...prev, uni] : prev);
  };

  const handleAdd = async (uni) => { const updated = await addUniversity(uni); setUnis(updated); };
  const handleDelete = async (id) => { const updated = await deleteUniversity(id); setUnis(updated); if (selected?.id === id) setSelected(null); };

  return (
    <div className="h-full flex bg-obsidian">
      {showAdd && <AddUniModal onClose={() => setShowAdd(false)} onAdd={handleAdd} />}

      {/* List panel */}
      <div className="w-80 bg-navy/30 border-r border-gold/10 flex flex-col shrink-0">
        <div className="p-5 border-b border-gold/10 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-xl text-ivory font-light">University Hub</h1>
            <button onClick={() => setShowAdd(true)} className="btn-gold text-xs px-3 py-1.5">+ Add</button>
          </div>
          <input className="input-field text-sm" placeholder="Search universities or programs..." value={search} onChange={e => setSearch(e.target.value)} />
          <div className="flex gap-1.5 flex-wrap">
            {countries.map(c => (
              <button key={c} onClick={() => setFilterCountry(c)}
                className={`text-xs px-2.5 py-1 rounded-sm border transition-all ${filterCountry === c ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-ivory/40 hover:border-gold/30'}`}>
                {c}
              </button>
            ))}
          </div>
          {compareList.length > 0 && (
            <button onClick={() => setShowCompare(true)} className="btn-ghost w-full text-xs py-1.5">
              Compare {compareList.length} selected →
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto scrollable p-3 space-y-2">
          {filtered.map(uni => (
            <UniCard key={uni.id} uni={uni} selected={selected?.id === uni.id}
              compare={compareList.some(u => u.id === uni.id)}
              onSelect={setSelected} onDelete={handleDelete} onToggleCompare={toggleCompare} />
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-ivory/20 text-sm">No universities found</div>
          )}
        </div>
        <div className="p-3 border-t border-gold/10">
          <div className="text-[10px] text-ivory/25 text-center">{unis.length} universities · {unis.filter(u => u.id?.startsWith('custom_')).length} custom added</div>
        </div>
      </div>

      {/* Detail panel */}
      <div className="flex-1 overflow-hidden">
        {showCompare && compareList.length > 0 ? (
          <div className="h-full flex flex-col">
            <div className="p-5 border-b border-gold/10 flex items-center justify-between shrink-0">
              <h2 className="font-serif text-xl text-ivory font-light">Comparing {compareList.length} Universities</h2>
              <button onClick={() => setShowCompare(false)} className="btn-ghost text-xs">← Back</button>
            </div>
            <div className="flex-1 overflow-x-auto scrollable p-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gold/10">
                    <th className="section-label text-left py-3 pr-4 w-36">Criteria</th>
                    {compareList.map(u => (
                      <th key={u.id} className="text-left py-3 px-4 font-serif text-gold font-light">{u.shortName || u.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Ranking', key: u => `#${u.ranking}` },
                    { label: 'Country', key: u => u.country },
                    { label: 'Acceptance', key: u => `${u.acceptanceRate}%` },
                    { label: 'Tuition/yr', key: u => `$${Number(u.tuition).toLocaleString()}` },
                    { label: 'GRE', key: u => u.gre ? (typeof u.gre === 'object' ? `${u.gre.verbal}V/${u.gre.quant}Q` : u.gre) : 'Not Required' },
                    { label: 'IELTS', key: u => u.ielts ? `${u.ielts}+` : 'N/A' },
                    { label: 'Fall Deadline', key: u => u.deadlines?.fall || 'N/A' },
                    { label: 'Programs', key: u => Array.isArray(u.programs) ? u.programs.slice(0, 3).join(', ') + (u.programs.length > 3 ? '...' : '') : (u.programs || '').slice(0, 50) },
                  ].map(row => (
                    <tr key={row.label} className="border-b border-white/5">
                      <td className="section-label py-3 pr-4">{row.label}</td>
                      {compareList.map(u => (
                        <td key={u.id} className="py-3 px-4 text-ivory/70">{row.key(u)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : selected ? (
          <UniDetail uni={selected} onClose={() => setSelected(null)} />
        ) : (
          <div className="h-full flex items-center justify-center text-center animate-fade-in p-12">
            <div>
              <div className="text-5xl text-gold/10 mb-4">◉</div>
              <div className="font-serif text-2xl text-ivory/30 font-light mb-2">Select a university to view details</div>
              <p className="text-ivory/20 text-sm max-w-sm mx-auto">Or use the + button to add your own. Click the + button on any card to compare up to 4 universities side by side.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
