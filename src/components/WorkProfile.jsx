import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { saveProfile, getProfile } from '../utils/profileMemory';
import { logsClient } from '../utils/dataClient';

// ─── Generic List Editor ─────────────────────────────────────────────────────
function ListEditor({ title, items, fields, onAdd, onUpdate, onDelete, icon }) {
  const [adding, setAdding] = useState(false);
  const [editingIdx, setEditingIdx] = useState(null);
  const [form, setForm] = useState({});

  const startAdd = () => {
    setForm(Object.fromEntries(fields.map(f => [f.key, ''])));
    setAdding(true); setEditingIdx(null);
  };
  const startEdit = (i) => {
    setForm({ ...items[i] });
    setEditingIdx(i); setAdding(false);
  };
  const save = () => {
    if (editingIdx !== null) { onUpdate(editingIdx, form); setEditingIdx(null); }
    else { onAdd(form); setAdding(false); }
    setForm({});
  };
  const cancel = () => { setAdding(false); setEditingIdx(null); setForm({}); };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl text-gold/60">{icon}</span>
          <div>
            <div className="section-label text-gold/70">{title}</div>
            <div className="text-[10px] text-ivory/30">{items.length} entr{items.length === 1 ? 'y' : 'ies'}</div>
          </div>
        </div>
        {!adding && editingIdx === null && (
          <button onClick={startAdd} className="btn-ghost text-xs px-3 py-1.5">+ Add</button>
        )}
      </div>

      {/* List */}
      {!adding && editingIdx === null && (
        <div className="space-y-2">
          {items.length === 0 ? (
            <div className="text-center py-6 text-ivory/20 text-xs">No entries yet — click +Add to start</div>
          ) : items.map((item, i) => (
            <div key={i} className="group p-3 bg-white/[0.02] hover:bg-white/[0.04] rounded-sm border border-white/5 transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-ivory/90 text-sm font-medium">{item[fields[0].key] || '(no title)'}</div>
                  {fields[1] && item[fields[1].key] && (
                    <div className="text-gold/70 text-xs mt-0.5">{item[fields[1].key]}</div>
                  )}
                  {fields.find(f => f.key === 'duration') && item.duration && (
                    <div className="text-ivory/40 text-[11px] mt-0.5">{item.duration}</div>
                  )}
                  {fields.find(f => f.key === 'description') && item.description && (
                    <div className="text-ivory/50 text-xs mt-2 leading-relaxed line-clamp-2">{item.description}</div>
                  )}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button onClick={() => startEdit(i)} className="text-xs text-gold/50 hover:text-gold px-2 py-1">Edit</button>
                  <button onClick={() => { if (confirm('Delete this entry?')) onDelete(i); }} className="text-xs text-red-400/50 hover:text-red-400 px-2 py-1">×</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit form */}
      {(adding || editingIdx !== null) && (
        <div className="space-y-3 animate-fade-in">
          {fields.map(f => (
            <div key={f.key}>
              <label className="section-label text-[10px] block mb-1.5">{f.label}{f.required && ' *'}</label>
              {f.type === 'textarea' ? (
                <textarea
                  className="input-field resize-none text-sm h-20"
                  value={form[f.key] || ''}
                  onChange={e => setForm(f2 => ({ ...f2, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              ) : (
                <input
                  className="input-field text-sm"
                  type={f.type || 'text'}
                  value={form[f.key] || ''}
                  onChange={e => setForm(f2 => ({ ...f2, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                />
              )}
            </div>
          ))}
          <div className="flex gap-2 justify-end">
            <button onClick={cancel} className="btn-ghost text-xs">Cancel</button>
            <button onClick={save} className="btn-gold text-xs">{editingIdx !== null ? 'Update' : 'Add'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
const TABS = [
  { id: 'education',       label: 'Education',       icon: '🎓' },
  { id: 'work',            label: 'Work Experience', icon: '💼' },
  { id: 'internships',     label: 'Internships',     icon: '◈' },
  { id: 'projects',        label: 'Projects',        icon: '⚙' },
  { id: 'research',        label: 'Research',        icon: '🔬' },
  { id: 'publications',    label: 'Publications',    icon: '📄' },
  { id: 'awards',          label: 'Awards & Honors', icon: '🏆' },
  { id: 'certifications',  label: 'Certifications',  icon: '◆' },
  { id: 'volunteer',       label: 'Volunteer Work',  icon: '🤝' },
  { id: 'extracurriculars',label: 'Extracurriculars',icon: '✦' },
  { id: 'leadership',      label: 'Leadership',      icon: '◐' },
  { id: 'languages',       label: 'Languages',       icon: '🌐' },
];

const SCHEMAS = {
  education: [
    { key: 'school', label: 'Institution Name', required: true, placeholder: 'University of XYZ' },
    { key: 'degree', label: 'Degree / Program', placeholder: 'B.Tech in Computer Science' },
    { key: 'duration', label: 'Duration', placeholder: '2022 – 2026' },
    { key: 'gpa', label: 'GPA / %', placeholder: '3.9/4.0 or 92%' },
    { key: 'description', label: 'Notable coursework / highlights', type: 'textarea', placeholder: 'Relevant courses, honors, thesis...' },
  ],
  work: [
    { key: 'role', label: 'Job Title', required: true, placeholder: 'Software Engineer' },
    { key: 'company', label: 'Company', required: true, placeholder: 'Acme Corp' },
    { key: 'location', label: 'Location', placeholder: 'San Francisco, CA' },
    { key: 'duration', label: 'Duration', placeholder: 'Jun 2024 – Present' },
    { key: 'description', label: 'Achievements & responsibilities', type: 'textarea', placeholder: '• Led 5-person team that built X\n• Reduced latency by 40%\n• Shipped Y feature used by 100k users' },
  ],
  internships: [
    { key: 'role', label: 'Role', required: true, placeholder: 'Software Engineering Intern' },
    { key: 'company', label: 'Organization', required: true },
    { key: 'duration', label: 'Duration', placeholder: 'Summer 2024' },
    { key: 'description', label: 'What you did + impact', type: 'textarea' },
  ],
  projects: [
    { key: 'name', label: 'Project Name', required: true, placeholder: 'IVORY - AI Admissions Counselor' },
    { key: 'tech', label: 'Tech Stack', placeholder: 'React, Node.js, Ollama, PostgreSQL' },
    { key: 'duration', label: 'Timeline', placeholder: '3 months' },
    { key: 'link', label: 'Link / GitHub URL', placeholder: 'github.com/...' },
    { key: 'description', label: 'Description + your role', type: 'textarea', placeholder: 'What it does, what you built, what makes it impressive' },
  ],
  research: [
    { key: 'title', label: 'Research Title / Topic', required: true },
    { key: 'lab', label: 'Lab / Advisor', placeholder: 'Prof. X, Y Lab' },
    { key: 'duration', label: 'Duration' },
    { key: 'description', label: 'Methodology, findings, contribution', type: 'textarea' },
  ],
  publications: [
    { key: 'title', label: 'Paper Title', required: true },
    { key: 'venue', label: 'Venue / Journal', placeholder: 'NeurIPS 2025' },
    { key: 'authors', label: 'Co-authors', placeholder: 'You, Prof X, Y' },
    { key: 'duration', label: 'Date', placeholder: 'Dec 2025' },
    { key: 'link', label: 'DOI / URL' },
    { key: 'description', label: 'Abstract / brief', type: 'textarea' },
  ],
  awards: [
    { key: 'name', label: 'Award Name', required: true, placeholder: 'Dean\'s List' },
    { key: 'org', label: 'Awarding Body', placeholder: 'University of X' },
    { key: 'duration', label: 'Date', placeholder: 'Fall 2024' },
    { key: 'description', label: 'Significance / criteria', type: 'textarea' },
  ],
  certifications: [
    { key: 'name', label: 'Certification', required: true, placeholder: 'AWS Solutions Architect' },
    { key: 'org', label: 'Issuing Org', placeholder: 'Amazon Web Services' },
    { key: 'duration', label: 'Date Obtained' },
    { key: 'link', label: 'Credential URL' },
  ],
  volunteer: [
    { key: 'role', label: 'Role', required: true },
    { key: 'org', label: 'Organization', required: true },
    { key: 'duration', label: 'Duration', placeholder: 'Jan 2023 – present' },
    { key: 'description', label: 'Impact + responsibilities', type: 'textarea' },
  ],
  extracurriculars: [
    { key: 'activity', label: 'Activity / Club', required: true, placeholder: 'Debate Society' },
    { key: 'role', label: 'Your Role', placeholder: 'President' },
    { key: 'duration', label: 'Duration', placeholder: '2 years' },
    { key: 'description', label: 'What you did + achievements', type: 'textarea' },
  ],
  leadership: [
    { key: 'role', label: 'Leadership Role', required: true },
    { key: 'org', label: 'Organization' },
    { key: 'duration', label: 'Duration' },
    { key: 'description', label: 'Team size, scope, outcomes', type: 'textarea' },
  ],
  languages: [
    { key: 'language', label: 'Language', required: true, placeholder: 'Mandarin' },
    { key: 'proficiency', label: 'Proficiency', placeholder: 'Conversational / Fluent / Native' },
    { key: 'duration', label: 'Years studied' },
  ],
};

export default function WorkProfile() {
  const { profile, refreshProfile } = useApp();
  const [activeTab, setActiveTab] = useState('education');
  const [data, setData] = useState({});

  useEffect(() => {
    // Load data from profile.experience
    const exp = profile?.experience || {};
    setData({
      education: profile?.educationList || [],
      work: exp.work || [],
      internships: exp.internships || [],
      projects: exp.projects || [],
      research: exp.research || [],
      publications: exp.publications || [],
      awards: exp.awards || [],
      certifications: exp.certifications || [],
      volunteer: exp.volunteer || [],
      extracurriculars: exp.extracurriculars || [],
      leadership: exp.leadership || [],
      languages: profile?.languagesList || [],
    });
  }, [profile]);

  const saveCategory = async (category, newList) => {
    const updated = { ...data, [category]: newList };
    setData(updated);
    // Persist to profile.experience
    const update = {};
    if (category === 'education') update.educationList = newList;
    else if (category === 'languages') update.languagesList = newList;
    else {
      update.experience = { ...(profile?.experience || {}), [category]: newList };
    }
    await saveProfile(update);
    await refreshProfile();
    logsClient.add({ action: 'Profile Updated', detail: `${category}: ${newList.length} entries` });
  };

  const items = data[activeTab] || [];
  const totalEntries = Object.values(data).reduce((acc, arr) => acc + (arr?.length || 0), 0);

  return (
    <div className="h-full flex bg-obsidian">
      {/* Sidebar */}
      <div className="w-60 bg-navy/40 border-r border-gold/10 flex flex-col shrink-0 overflow-y-auto scrollable">
        <div className="p-5 border-b border-gold/10">
          <h1 className="font-serif text-xl text-ivory font-light">Work Profile</h1>
          <div className="gold-divider mt-2" />
          <div className="text-[10px] text-ivory/40 mt-2">
            Complete CV builder · {totalEntries} total entries
          </div>
        </div>
        <nav className="flex-1 p-2">
          {TABS.map(tab => {
            const count = data[tab.id]?.length || 0;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`w-full text-left px-3 py-2.5 rounded-sm text-sm flex items-center justify-between transition-all duration-150
                  ${activeTab === tab.id ? 'bg-gold/10 border border-gold/30 text-gold' : 'text-ivory/50 hover:bg-white/5 hover:text-ivory/80 border border-transparent'}`}>
                <span className="flex items-center gap-2.5">
                  <span className="text-base">{tab.icon}</span>
                  <span>{tab.label}</span>
                </span>
                {count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-gold/20 text-gold' : 'bg-white/5 text-ivory/40'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gold/10 text-[10px] text-ivory/30 text-center">
          All entries auto-saved · Used by AI when writing essays & resume
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto scrollable p-8">
        <div className="max-w-3xl">
          <ListEditor
            title={TABS.find(t => t.id === activeTab)?.label}
            icon={TABS.find(t => t.id === activeTab)?.icon}
            items={items}
            fields={SCHEMAS[activeTab]}
            onAdd={(entry) => saveCategory(activeTab, [...items, entry])}
            onUpdate={(idx, entry) => saveCategory(activeTab, items.map((it, i) => i === idx ? entry : it))}
            onDelete={(idx) => saveCategory(activeTab, items.filter((_, i) => i !== idx))}
          />

          {/* AI tip */}
          <div className="mt-6 card border-gold/20 bg-gold/5">
            <div className="section-label text-gold/70 mb-2">◈ How this helps</div>
            <p className="text-ivory/60 text-sm leading-relaxed">
              Every entry here is automatically used by THE IVORY when writing your essays, SOPs, scholarship applications, and resume — so your stories sound specific and credible, not generic. The more detailed your descriptions (numbers, impact, scope), the better the AI output.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
