import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { checkOllama, getModels } from '../utils/ollamaClient';
import { logsClient } from '../utils/dataClient';
import { saveProfile } from '../utils/profileMemory';

export default function Settings() {
  const { settings, updateSettings, ollamaStatus, profile, refreshProfile } = useApp();
  const [form, setForm] = useState(settings);
  const [models, setModels] = useState(ollamaStatus.models || []);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saved, setSaved] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Local editable profile state
  const [profileForm, setProfileForm] = useState({
    name:          profile?.personal?.name || '',
    email:         profile?.personal?.email || '',
    nationality:   profile?.personal?.nationality || '',
    city:          profile?.personal?.city || '',
    state:         profile?.personal?.state || '',
    country:       profile?.personal?.country || '',
    targetCountry: profile?.personal?.targetCountry || 'USA',
    dob:           profile?.personal?.dob || '',
    careerGoal:    profile?.goals?.careerGoal || '',
  });

  const handleProfileSave = async () => {
    await saveProfile({
      personal: {
        ...profile?.personal,
        name:          profileForm.name,
        email:         profileForm.email,
        nationality:   profileForm.nationality,
        city:          profileForm.city,
        state:         profileForm.state,
        country:       profileForm.country,
        targetCountry: profileForm.targetCountry,
        dob:           profileForm.dob,
      },
      goals: { ...profile?.goals, careerGoal: profileForm.careerGoal },
    });
    await refreshProfile();
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  useEffect(() => { setForm(settings); }, [settings]);

  // Auto-load models on mount so the dropdown is always populated
  useEffect(() => {
    if (ollamaStatus.models?.length > 0) {
      setModels(ollamaStatus.models);
    } else {
      getModels(settings.ollamaUrl).then(m => { if (m.length > 0) setModels(m); });
    }
  }, []);

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await checkOllama(form.ollamaUrl);
    setTestResult(result);
    if (result.online) setModels(result.models);
    setTesting(false);
  };

  const refreshModels = async () => {
    const m = await getModels(form.ollamaUrl);
    setModels(m);
  };

  const handleSave = async () => {
    await updateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    logsClient.add({ action: 'Settings Updated', detail: `Model: ${form.model}` });
  };

  const [resetting, setResetting] = useState(false);
  const [resetType, setResetType] = useState(null);

  const resetData = async (type) => {
    const confirmMsgs = {
      'all': '⚠ FULL RESET — This will delete EVERYTHING: profile, chat history, essays vault, scholarships, application tracker, custom universities, and all logs.\n\nThis cannot be undone. Continue?',
      'profile': 'Reset your profile? You\'ll go through onboarding again. Other data (essays, tracker) is preserved.',
      'history': 'Clear all chat sessions? Your profile and essay vault are preserved.',
      'vault': 'Clear all saved essays and documents? Chat history and profile are preserved.',
      'tracker': 'Clear application tracker? Profile, essays, and history are preserved.',
      'logs': 'Clear activity logs only? Nothing else affected.',
    };
    if (!confirm(confirmMsgs[type])) return;

    setResetting(true);
    setResetType(type);

    const { resetAll, resetCategory, historyClient, logsClient: lc } = await import('../utils/dataClient');

    try {
      if (type === 'all') {
        await resetAll();
      } else if (type === 'history') {
        await historyClient.clear();
      } else if (type === 'vault') {
        // Vault entries are inside logs.json (with vault:true flag) — clear all logs
        await lc.clear();
      } else {
        await resetCategory(type);
      }
      // Hard reload so all React state resets
      setTimeout(() => window.location.reload(), 500);
    } catch (e) {
      setResetting(false);
      alert('Reset failed: ' + e.message);
    }
  };

  return (
    <div className="h-full overflow-y-auto scrollable bg-obsidian p-8">
      <div className="max-w-2xl">
        <div className="mb-8">
          <h1 className="font-serif text-3xl text-ivory font-light">Settings</h1>
          <div className="gold-divider mt-3" />
        </div>

        {/* Profile Editing */}
        <div className="card mb-6">
          <div className="section-label mb-4 text-gold/60">Profile — Personal Details</div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'name',          label: 'Full Name',         placeholder: 'Shaksham Taneja' },
              { key: 'email',         label: 'Email',             placeholder: 'you@email.com' },
              { key: 'nationality',   label: 'Nationality',       placeholder: 'India' },
              { key: 'city',          label: 'City',              placeholder: 'New Delhi' },
              { key: 'state',         label: 'State / Province',  placeholder: 'Delhi' },
              { key: 'country',       label: 'Country',           placeholder: 'India' },
              { key: 'targetCountry', label: 'Target Country',    placeholder: 'USA' },
              { key: 'dob',           label: 'Date of Birth',     placeholder: 'YYYY-MM-DD' },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="section-label text-[10px] block mb-1.5">{label}</label>
                <input className="input-field text-sm w-full"
                  value={profileForm[key]}
                  onChange={e => setProfileForm(f => ({ ...f, [key]: e.target.value }))}
                  placeholder={placeholder} />
              </div>
            ))}
          </div>
          <div className="mt-4">
            <label className="section-label text-[10px] block mb-1.5">Career Goal</label>
            <input className="input-field text-sm w-full"
              value={profileForm.careerGoal}
              onChange={e => setProfileForm(f => ({ ...f, careerGoal: e.target.value }))}
              placeholder="e.g. Cybersecurity researcher at a top policy institute" />
          </div>
          <div className="mt-4 flex justify-end">
            <button onClick={handleProfileSave}
              className={`btn-gold text-sm transition-all ${profileSaved ? 'bg-emerald-400 text-obsidian' : ''}`}>
              {profileSaved ? '✓ Profile Saved' : 'Save Profile'}
            </button>
          </div>
        </div>

        {/* Ollama Config */}
        <div className="card mb-6">
          <div className="section-label mb-4 text-gold/60">Ollama Configuration</div>
          <div className="space-y-4">
            <div>
              <label className="section-label text-[10px] block mb-2">Ollama Server URL</label>
              <div className="flex gap-2">
                <input className="input-field flex-1" value={form.ollamaUrl} onChange={e => setForm(f => ({ ...f, ollamaUrl: e.target.value }))} placeholder="http://localhost:11434" />
                <button onClick={testConnection} disabled={testing} className="btn-ghost text-xs px-4 whitespace-nowrap disabled:opacity-50">
                  {testing ? 'Testing...' : 'Test'}
                </button>
              </div>
              {testResult && (
                <div className={`mt-2 text-xs flex items-center gap-2 ${testResult.online ? 'text-emerald-400' : 'text-red-400'}`}>
                  <span className={`status-dot ${testResult.online ? 'bg-emerald-400' : 'bg-red-500'}`} />
                  {testResult.online ? `Connected · ${testResult.models?.length} model(s) available` : 'Connection failed — is Ollama running?'}
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="section-label text-[10px]">Active Model</label>
                <button onClick={refreshModels} className="text-[10px] text-gold/50 hover:text-gold">↻ Refresh</button>
              </div>
              <select className="select-field" value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))}>
                {models.length > 0 ? models.map(m => (
                  <option key={m} value={m}>
                    {m}{['qwen2.5:14b','qwen3.5:27b','mistral','llama3.1'].some(p => m.includes(p.split(':')[0])) ? ' ⭐' : ''}
                  </option>
                )) : <option value={form.model}>{form.model}</option>}
              </select>
              <div className="text-[10px] text-gold/50 mt-1.5">
                ⭐ = Recommended for essay quality. You have: {models.filter(m => ['qwen2.5','qwen3','mistral','llama3.1','deepseek-r1'].some(p => m.includes(p))).join(', ') || 'none detected'}
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-obsidian/50 rounded-sm text-xs text-ivory/30 leading-relaxed">
            <strong className="text-ivory/50">Best for essays:</strong> qwen2.5:14b · mistral:latest · qwen3.5:27b<br/>
            Pull with: <code className="text-gold/70 font-mono">ollama pull qwen2.5:14b</code>
          </div>
        </div>

        {/* AI Preferences */}
        <div className="card mb-6">
          <div className="section-label mb-4 text-gold/60">AI Preferences</div>
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-ivory/80 text-sm font-medium">Anti-AI Detection Layer</div>
                <div className="text-ivory/40 text-xs mt-0.5">Humanizes output — undetectable by Turnitin, GPTZero, Originality.ai</div>
              </div>
              <button onClick={() => setForm(f => ({ ...f, humanize: !f.humanize }))}
                className={`w-12 h-6 rounded-full border-2 relative transition-all duration-200 ${form.humanize ? 'bg-emerald-400/20 border-emerald-400' : 'bg-charcoal border-white/20'}`}>
                <div className={`w-4 h-4 rounded-full absolute top-0.5 transition-all duration-200 ${form.humanize ? 'bg-emerald-400 left-6' : 'bg-ivory/20 left-0.5'}`} />
              </button>
            </div>
            {/* Model Parameters */}
            <div className="border-t border-white/5 pt-4">
              <div className="section-label mb-3 text-gold/60">Model Parameters</div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="section-label text-[10px] block mb-1.5">Temperature <span className="text-ivory/30">({form.temperature ?? 0.35})</span></label>
                  <input type="range" min="0" max="1" step="0.05" value={form.temperature ?? 0.35}
                    onChange={e => setForm(f => ({ ...f, temperature: parseFloat(e.target.value) }))}
                    className="w-full accent-gold" />
                  <div className="flex justify-between text-[10px] text-ivory/25 mt-0.5"><span>Precise</span><span>Creative</span></div>
                </div>
                <div>
                  <label className="section-label text-[10px] block mb-1.5">Top P <span className="text-ivory/30">({form.topP ?? 0.9})</span></label>
                  <input type="range" min="0.5" max="1" step="0.05" value={form.topP ?? 0.9}
                    onChange={e => setForm(f => ({ ...f, topP: parseFloat(e.target.value) }))}
                    className="w-full accent-gold" />
                  <div className="flex justify-between text-[10px] text-ivory/25 mt-0.5"><span>Focused</span><span>Diverse</span></div>
                </div>
                <div>
                  <label className="section-label text-[10px] block mb-1.5">Repeat Penalty <span className="text-ivory/30">({form.repeatPenalty ?? 1.1})</span></label>
                  <input type="range" min="1" max="1.5" step="0.05" value={form.repeatPenalty ?? 1.1}
                    onChange={e => setForm(f => ({ ...f, repeatPenalty: parseFloat(e.target.value) }))}
                    className="w-full accent-gold" />
                  <div className="flex justify-between text-[10px] text-ivory/25 mt-0.5"><span>Allow repeats</span><span>No repeats</span></div>
                </div>
                <div>
                  <label className="section-label text-[10px] block mb-1.5">Context Window</label>
                  <select className="select-field text-xs" value={form.numCtx ?? 8192}
                    onChange={e => setForm(f => ({ ...f, numCtx: parseInt(e.target.value) }))}>
                    {[2048, 4096, 8192, 16384, 32768].map(n => <option key={n} value={n}>{n.toLocaleString()} tokens{n === 8192 ? ' (recommended)' : ''}</option>)}
                  </select>
                </div>
              </div>
              <div className="mt-3 p-2 bg-gold/5 border border-gold/15 rounded-sm text-xs text-gold/60">
                ◈ Optimal for essays: Temp 0.3–0.5 · Top P 0.9 · Repeat Penalty 1.1 · Context 8192
              </div>
              <button onClick={() => setForm(f => ({ ...f, temperature: 0.35, topP: 0.9, topK: 40, repeatPenalty: 1.1, numCtx: 8192, numPredict: -1 }))}
                className="btn-ghost text-xs mt-2">Reset to Optimal</button>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="card mb-6">
          <div className="section-label mb-4 text-gold/60">About THE IVORY INDEX</div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-ivory/40">Product</span><span className="text-ivory/70">THE IVORY INDEX v1.0.0</span></div>
            <div className="flex justify-between"><span className="text-ivory/40">Motto</span><span className="text-ivory/70 italic">Scientia · Disciplina · Impactus</span></div>
            <div className="flex justify-between"><span className="text-ivory/40">Division</span><span className="text-ivory/70">Strategic Education & Admissions Research</span></div>
            <div className="flex justify-between"><span className="text-ivory/40">Parent Org</span><span className="text-gold/80 font-semibold">Adarose</span></div>
            <div className="flex justify-between"><span className="text-ivory/40">Established</span><span className="text-ivory/70">MMXXV (2025)</span></div>
            <div className="flex justify-between"><span className="text-ivory/40">Data Storage</span><span className="text-ivory/70">Local · No cloud · Your device</span></div>
            <div className="flex justify-between"><span className="text-ivory/40">LLM Provider</span><span className="text-ivory/70">Ollama (local)</span></div>
          </div>
        </div>

        {/* Reset Center */}
        <div className="card border-burgundy/30">
          <div className="section-label mb-1 text-red-400/70">⚠ Reset Center</div>
          <div className="text-ivory/40 text-xs mb-5">Granular controls to wipe specific data, or nuke everything and start fresh.</div>

          {/* Granular resets */}
          <div className="space-y-2 mb-5">
            {[
              { key: 'profile',  label: 'Reset Profile Only',         desc: 'Re-trigger onboarding. Everything else stays.' },
              { key: 'history',  label: 'Clear Chat History',         desc: 'Remove all AI Counselor sessions.' },
              { key: 'vault',    label: 'Clear Essay Vault & Logs',   desc: 'Remove all generated essays, SOPs, and activity logs.' },
              { key: 'tracker',  label: 'Clear Application Tracker',  desc: 'Empty all Kanban columns.' },
              { key: 'scholarships', label: 'Clear Custom Scholarships', desc: 'Remove user-added scholarships (seed list returns).' },
              { key: 'universities', label: 'Clear Custom Universities', desc: 'Remove user-added universities (seed list returns).' },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between py-2.5 px-3 bg-white/[0.02] rounded-sm hover:bg-white/[0.04] transition-colors">
                <div className="flex-1">
                  <div className="text-ivory/80 text-sm">{item.label}</div>
                  <div className="text-ivory/30 text-[10px] mt-0.5">{item.desc}</div>
                </div>
                <button
                  onClick={() => resetData(item.key)}
                  disabled={resetting}
                  className="text-xs px-3 py-1.5 border border-red-500/30 text-red-400/70 rounded-sm hover:border-red-400/60 hover:text-red-400 transition-all disabled:opacity-30 ml-3">
                  {resetting && resetType === item.key ? 'Resetting...' : 'Reset'}
                </button>
              </div>
            ))}
          </div>

          {/* Nuclear option */}
          <div className="border-t border-burgundy/30 pt-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-red-400 text-sm font-semibold">💥 Full Reset — Nuke Everything</div>
                <div className="text-ivory/40 text-xs mt-1 leading-relaxed">
                  Deletes profile, chat history, essay vault, tracker, scholarships, universities, settings, and all logs. App restarts to fresh onboarding.<br/>
                  <span className="text-red-400/60">This cannot be undone.</span>
                </div>
              </div>
              <button
                onClick={() => resetData('all')}
                disabled={resetting}
                className="btn-danger whitespace-nowrap disabled:opacity-30">
                {resetting && resetType === 'all' ? 'Resetting...' : 'Reset Everything'}
              </button>
            </div>
          </div>

          <div className="mt-4 text-[10px] text-ivory/30 text-center">
            Data lives at <code className="text-gold/50 font-mono">~/.theivorry/</code> — you can also delete that folder manually.
          </div>
        </div>

        {/* Save */}
        <div className="flex justify-end mt-6">
          <button onClick={handleSave} className={`btn-gold transition-all ${saved ? 'bg-emerald-400 text-obsidian' : ''}`}>
            {saved ? '✓ Saved' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
