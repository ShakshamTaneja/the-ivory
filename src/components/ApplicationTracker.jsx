import React, { useState, useEffect } from 'react';
import { trackerClient } from '../utils/dataClient';

const COLUMNS = [
  { id: 'applied', label: 'Applied', color: 'border-gold/40 text-gold' },
  { id: 'interview', label: 'Interview', color: 'border-blue-400/40 text-blue-400' },
  { id: 'decision', label: 'Decision Pending', color: 'border-ivory/30 text-ivory/60' },
  { id: 'accepted', label: 'Accepted ✓', color: 'border-emerald-400/40 text-emerald-400' },
  { id: 'rejected', label: 'Rejected', color: 'border-red-400/40 text-red-400' },
];

const BLANK = { university: '', program: '', deadline: '', notes: '', priority: 'Medium' };

const PRIORITIES = { High: 'text-red-400', Medium: 'text-gold', Low: 'text-ivory/40' };

export default function ApplicationTracker() {
  const [columns, setColumns] = useState({ applied: [], interview: [], decision: [], accepted: [], rejected: [] });
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  useEffect(() => {
    trackerClient.get().then(data => { if (data?.columns) setColumns(data.columns); });
  }, []);

  const save = async (cols) => {
    setColumns(cols);
    await trackerClient.save({ columns: cols });
  };

  const addCard = async () => {
    if (!form.university) return;
    const card = { ...form, id: `app_${Date.now()}`, createdAt: new Date().toISOString() };
    const updated = { ...columns, applied: [...columns.applied, card] };
    await save(updated);
    setShowAdd(false);
    setForm(BLANK);
  };

  const deleteCard = async (colId, cardId) => {
    const updated = { ...columns, [colId]: columns[colId].filter(c => c.id !== cardId) };
    await save(updated);
  };

  const moveCard = async (fromCol, toCol, cardId) => {
    if (fromCol === toCol) return;
    const card = columns[fromCol].find(c => c.id === cardId);
    if (!card) return;
    const updated = {
      ...columns,
      [fromCol]: columns[fromCol].filter(c => c.id !== cardId),
      [toCol]: [...columns[toCol], { ...card, movedAt: new Date().toISOString() }],
    };
    await save(updated);
  };

  const totalApps = Object.values(columns).flat().length;
  const accepted = columns.accepted.length;
  const pending = (columns.applied.length + columns.interview.length + columns.decision.length);

  return (
    <div className="h-full flex flex-col bg-obsidian">
      {/* Header */}
      <div className="px-8 py-6 border-b border-gold/10 shrink-0 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl text-ivory font-light">Application Tracker</h1>
          <div className="flex gap-6 mt-2">
            <span className="text-xs text-ivory/40">{totalApps} Total Applications</span>
            <span className="text-xs text-emerald-400">{accepted} Accepted</span>
            <span className="text-xs text-gold/60">{pending} Pending</span>
            <span className="text-xs text-red-400/60">{columns.rejected.length} Rejected</span>
          </div>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-gold">+ Add Application</button>
      </div>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-navy border border-gold/20 rounded-sm w-full max-w-md animate-slide-up p-6">
            <h2 className="font-serif text-xl text-gold font-light mb-5">Add Application</h2>
            <div className="space-y-4">
              <div><label className="section-label block mb-1.5">University *</label><input className="input-field" value={form.university} onChange={e => setForm(f => ({ ...f, university: e.target.value }))} placeholder="University name" /></div>
              <div><label className="section-label block mb-1.5">Program</label><input className="input-field" value={form.program} onChange={e => setForm(f => ({ ...f, program: e.target.value }))} placeholder="MS Computer Science" /></div>
              <div><label className="section-label block mb-1.5">Application Deadline</label><input className="input-field" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></div>
              <div>
                <label className="section-label block mb-1.5">Priority</label>
                <select className="select-field" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                  {['High', 'Medium', 'Low'].map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div><label className="section-label block mb-1.5">Notes</label><textarea className="input-field resize-none h-16 text-sm" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Scholarship info, contact person, etc." /></div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={() => setShowAdd(false)} className="btn-ghost">Cancel</button>
              <button onClick={addCard} className="btn-gold">Add to Tracker</button>
            </div>
          </div>
        </div>
      )}

      {/* Kanban board */}
      <div className="flex-1 overflow-x-auto scrollable p-6">
        <div className="flex gap-4 h-full min-w-max">
          {COLUMNS.map(col => (
            <div key={col.id} className="w-60 flex flex-col"
              onDragOver={e => { e.preventDefault(); setDragOver(col.id); }}
              onDrop={() => { if (dragging) { moveCard(dragging.colId, col.id, dragging.cardId); setDragging(null); setDragOver(null); } }}>
              {/* Column header */}
              <div className={`flex items-center justify-between mb-3 pb-2 border-b ${col.color.includes('gold') ? 'border-gold/20' : 'border-white/10'}`}>
                <span className={`section-label ${col.color}`}>{col.label}</span>
                <span className="text-xs text-ivory/30 bg-white/5 px-2 py-0.5 rounded-full">{columns[col.id].length}</span>
              </div>
              {/* Cards */}
              <div className={`flex-1 space-y-3 min-h-[200px] rounded-sm transition-colors ${dragOver === col.id ? 'bg-white/[0.03] outline outline-1 outline-gold/20' : ''}`}>
                {columns[col.id].map(card => (
                  <div key={card.id}
                    draggable
                    onDragStart={() => setDragging({ colId: col.id, cardId: card.id })}
                    onDragEnd={() => { setDragging(null); setDragOver(null); }}
                    className="kanban-card group relative">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="text-ivory/90 text-sm font-medium leading-tight truncate">{card.university}</div>
                        {card.program && <div className="text-ivory/40 text-xs mt-0.5 truncate">{card.program}</div>}
                      </div>
                      <button onClick={() => deleteCard(col.id, card.id)}
                        className="opacity-0 group-hover:opacity-100 text-ivory/20 hover:text-red-400 text-xs ml-2 shrink-0 transition-all">✕</button>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      <span className={`text-[10px] font-medium ${PRIORITIES[card.priority] || 'text-gold'}`}>● {card.priority}</span>
                      {card.deadline && (
                        <span className="text-[10px] text-ivory/30">
                          {new Date(card.deadline) < new Date() ? '⚠ ' : ''}
                          {new Date(card.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                    {card.notes && <div className="text-[10px] text-ivory/30 mt-2 leading-relaxed line-clamp-2">{card.notes}</div>}
                    {/* Move buttons */}
                    <div className="mt-3 opacity-0 group-hover:opacity-100 flex gap-1 transition-all">
                      {COLUMNS.filter(c => c.id !== col.id).map(c => (
                        <button key={c.id} onClick={() => moveCard(col.id, c.id, card.id)}
                          className="text-[9px] px-1.5 py-0.5 border border-white/10 rounded-sm text-ivory/30 hover:border-gold/30 hover:text-ivory/60 transition-all truncate max-w-[48px]">
                          → {c.label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {columns[col.id].length === 0 && (
                  <div className="text-center py-8 text-ivory/15 text-xs border border-dashed border-white/5 rounded-sm">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
