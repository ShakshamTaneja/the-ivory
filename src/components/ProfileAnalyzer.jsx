import React, { useState } from 'react';
import { useApp } from '../App';
import { saveProfile, getProfile } from '../utils/profileMemory';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';

export default function ProfileAnalyzer() {
  const { profile, refreshProfile, settings, ollamaStatus } = useApp();
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(null);
  const [analysis, setAnalysis] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [tab, setTab] = useState('overview');

  const p = profile || {};

  const handleEdit = () => {
    setForm(JSON.parse(JSON.stringify(p)));
    setEditMode(true);
  };

  const handleSave = async () => {
    await saveProfile(form);
    await refreshProfile();
    setEditMode(false);
  };

  const handleFileUpload = async () => {
    const { pickFile, extractText } = await import('../utils/fileExtractor');
    const file = await pickFile();
    if (!file) return;
    setUploadStatus(`Reading ${typeof file === 'string' ? file.split('/').pop() : file.name}...`);
    const result = await extractText(file);
    if (result.error) { setUploadStatus(`Error: ${result.error}`); return; }
    if (!result.text || result.text.length < 50) {
      setUploadStatus('⚠ File extracted but has very little text. Try a different file or upload a scanned-text PDF.');
      return;
    }
    setUploadStatus(`Extracted ${result.text.split(/\s+/).length} words from ${result.type?.toUpperCase()}. Asking AI to structure the data...`);
    let accum = '';
    streamChat({
      url: settings.ollamaUrl, model: settings.model, humanize: false,
      messages: [
        { role: 'system', content: 'Extract structured information from this resume/CV text. Return JSON with keys: name, email, phone, education (array of {degree, major, university, year, gpa}), experience (array of {role, org, duration, description}), skills (array of strings), publications, awards. Return ONLY the JSON.' },
        { role: 'user', content: result.text.slice(0, 6000) },
      ],
      onChunk: c => { accum += c; },
      onDone: async () => {
        try {
          const jsonMatch = accum.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const updates = {};
            if (parsed.name) updates['personal'] = { ...(p.personal || {}), name: parsed.name, email: parsed.email || p.personal?.email, phone: parsed.phone || '' };
            if (parsed.education?.[0]) updates['academic'] = { ...(p.academic || {}), degree: parsed.education[0].degree || p.academic?.degree, major: parsed.education[0].major || p.academic?.major, university: parsed.education[0].university || p.academic?.university, gpa: parsed.education[0].gpa || p.academic?.gpa };
            if (parsed.skills) updates['skills'] = parsed.skills;
            if (parsed.experience) updates['experience'] = { ...p.experience, internships: parsed.experience };
            updates['rawText'] = result.text;
            await saveProfile(updates);
            await refreshProfile();
            setUploadStatus(`✓ Profile updated with extracted data`);
            import('../utils/dataClient').then(({ logsClient }) => logsClient.add({ action: 'Profile Parsed from Document', detail: 'Auto-extracted fields' }));
          } else {
            await saveProfile({ rawText: result.text });
            await refreshProfile();
            setUploadStatus('✓ Document stored. Could not auto-parse — manual entry needed.');
          }
        } catch {
          await saveProfile({ rawText: result.text });
          await refreshProfile();
          setUploadStatus('✓ Document stored in profile memory.');
        }
      },
      onError: () => setUploadStatus('Error extracting data.'),
    });
  };

  const analyzeProfile = () => {
    setAnalyzing(true);
    setAnalysis('');
    let accum = '';
    streamChat({
      url: settings.ollamaUrl, model: settings.model, humanize: false,
      messages: [
        { role: 'system', content: buildSystemPrompt(p) },
        { role: 'user', content: 'Do a comprehensive analysis of my profile for graduate school admissions. Include: 1) Profile Strengths (3-4 points), 2) Critical Gaps (3-4 points), 3) Competitive Assessment for my target programs, 4) Admission Chances (High/Medium/Low) with reasoning for 3 tiers of schools, 5) Specific Action Plan with timeline to strengthen my application. Be honest and direct.' },
      ],
      onChunk: c => { accum += c; setAnalysis(accum); },
      onDone: () => setAnalyzing(false),
      onError: () => setAnalyzing(false),
    });
  };

  const setF = (section, field, val) => setForm(f => ({ ...f, [section]: { ...f[section], [field]: val } }));

  return (
    <div className="h-full flex flex-col bg-obsidian">
      <div className="px-8 py-6 border-b border-gold/10 flex items-center justify-between shrink-0">
        <div>
          <h1 className="font-serif text-3xl text-ivory font-light">Profile Analyzer</h1>
          <div className="section-label text-gold/40 mt-1">Your Academic Memory · Admissions Intelligence</div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleFileUpload} className="btn-ghost text-xs">Upload Document</button>
          <button onClick={editMode ? handleSave : handleEdit} className="btn-gold text-xs">
            {editMode ? 'Save Profile' : 'Edit Profile'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-8 border-b border-gold/10 flex gap-1 shrink-0">
        {[['overview', 'Overview'], ['analysis', 'AI Analysis'], ['memory', 'Raw Memory']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-3 text-sm border-b-2 transition-all ${tab === id ? 'border-gold text-gold' : 'border-transparent text-ivory/40 hover:text-ivory/70'}`}>
            {label}
          </button>
        ))}
      </div>

      {uploadStatus && (
        <div className={`px-8 py-2 text-xs ${uploadStatus.startsWith('✓') ? 'bg-emerald-400/10 text-emerald-400' : uploadStatus.startsWith('Error') ? 'bg-burgundy/20 text-red-400' : 'bg-gold/10 text-gold'}`}>
          {uploadStatus}
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollable p-8">
        {tab === 'overview' && !editMode && (
          <div className="max-w-3xl space-y-6 animate-fade-in">
            {/* Journey Switcher */}
            <div className="card border-gold/30 bg-gold/5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="section-label text-gold mb-1">Application Track</div>
                  <div className="text-ivory/70 text-sm">
                    You're set as: <span className="text-gold font-semibold">{p.journey === 'undergrad' ? '🎓 High School → Bachelor\'s' : '◈ University → Master\'s/PhD/MBA'}</span>
                  </div>
                  <div className="text-ivory/40 text-xs mt-1">
                    Wrong track? Switch instantly — your data is preserved.
                  </div>
                </div>
                <button
                  onClick={async () => {
                    const newJourney = p.journey === 'undergrad' ? 'grad' : 'undergrad';
                    const newTargetDegree = newJourney === 'undergrad' ? 'Bachelors' : 'Masters';
                    await saveProfile({
                      journey: newJourney,
                      goals: { ...(p.goals || {}), targetDegree: newTargetDegree }
                    });
                    await refreshProfile();
                  }}
                  className="btn-gold text-xs whitespace-nowrap">
                  Switch to {p.journey === 'undergrad' ? 'University Track' : 'High School Track'}
                </button>
              </div>
            </div>

            {/* Completion */}
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <div className="section-label">Profile Completion</div>
                <div className="font-serif text-2xl text-gold font-light">{p.completionPercent || 0}%</div>
              </div>
              <div className="h-2 bg-obsidian rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-gold to-gold-light rounded-full transition-all duration-700" style={{ width: `${p.completionPercent || 0}%` }} />
              </div>
            </div>

            {/* Personal */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Personal Information</div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ['Name', p.personal?.name],
                  ['DOB', p.personal?.dob],
                  ['Gender', p.personal?.gender],
                  ['Email', p.personal?.email],
                  ['Phone', p.personal?.phone],
                  ['Nationality', p.personal?.nationality],
                  ['City', p.personal?.city],
                  ['State', p.personal?.state],
                  ['Country', p.personal?.country],
                  ['Target Country', p.personal?.targetCountry],
                  ['Passport', p.personal?.passportNumber],
                  ['LinkedIn', p.personal?.linkedin],
                ].map(([l, v]) => (
                  <div key={l}><div className="text-[10px] text-ivory/30 uppercase tracking-wide mb-0.5">{l}</div><div className="text-ivory/80 text-sm truncate">{v || '—'}</div></div>
                ))}
              </div>
            </div>

            {/* Academic */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Academic Record</div>
              <div className="grid grid-cols-3 gap-3">
                {[['Degree', p.academic?.degree], ['Major', p.academic?.major], ['University', p.academic?.university], ['GPA', p.academic?.gpa ? `${p.academic.gpa}/${p.academic.gpaScale || '4.0'}` : '—'], ['GRE', p.academic?.gre || '—'], ['IELTS', p.academic?.ielts || '—'], ['TOEFL', p.academic?.toefl || '—'], ['Grad Year', p.academic?.graduationYear || '—']].map(([l, v]) => (
                  <div key={l}><div className="text-[10px] text-ivory/30 uppercase tracking-wide mb-0.5">{l}</div><div className="text-ivory/80 text-sm">{v || '—'}</div></div>
                ))}
              </div>
            </div>

            {/* Goals */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Goals & Targets</div>
              <div className="grid grid-cols-2 gap-3">
                {[['Target Degree', p.goals?.targetDegree], ['Timeline', p.goals?.timeline], ['Budget', p.goals?.budget], ['Fields', p.goals?.fields?.join(', ') || '—']].map(([l, v]) => (
                  <div key={l}><div className="text-[10px] text-ivory/30 uppercase tracking-wide mb-0.5">{l}</div><div className="text-ivory/80 text-sm">{v || '—'}</div></div>
                ))}
              </div>
            </div>

            {/* Skills */}
            {p.skills?.length > 0 && (
              <div className="card">
                <div className="section-label mb-3 text-gold/60">Skills</div>
                <div className="flex flex-wrap gap-2">
                  {p.skills.map(s => <span key={s} className="tag-gold">{s}</span>)}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'overview' && editMode && form && (
          <div className="max-w-3xl space-y-6 animate-fade-in">
            {/* Personal Information */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Personal Information</div>
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">Full Name *</label><input className="input-field" value={form.personal?.name || ''} onChange={e => setF('personal', 'name', e.target.value)} placeholder="As on passport" /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Date of Birth</label><input className="input-field" type="date" value={form.personal?.dob || ''} onChange={e => setF('personal', 'dob', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Gender</label><select className="select-field" value={form.personal?.gender || ''} onChange={e => setF('personal', 'gender', e.target.value)}><option value="">Select</option>{['Male','Female','Non-binary','Prefer not to say'].map(g=><option key={g}>{g}</option>)}</select></div>
                <div><label className="section-label text-[10px] block mb-1.5">Nationality</label><input className="input-field" value={form.personal?.nationality || ''} onChange={e => setF('personal', 'nationality', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Phone</label><input className="input-field" value={form.personal?.phone || ''} onChange={e => setF('personal', 'phone', e.target.value)} placeholder="+91..." /></div>
                <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">Email</label><input className="input-field" value={form.personal?.email || ''} onChange={e => setF('personal', 'email', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Target Country</label><input className="input-field" value={form.personal?.targetCountry || ''} onChange={e => setF('personal', 'targetCountry', e.target.value)} /></div>
              </div>
            </div>

            {/* Address */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Location & Contact</div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="section-label text-[10px] block mb-1.5">City</label><input className="input-field" value={form.personal?.city || ''} onChange={e => setF('personal', 'city', e.target.value)} placeholder="e.g. Mumbai" /></div>
                <div><label className="section-label text-[10px] block mb-1.5">State / Region</label><input className="input-field" value={form.personal?.state || ''} onChange={e => setF('personal', 'state', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Country</label><input className="input-field" value={form.personal?.country || ''} onChange={e => setF('personal', 'country', e.target.value)} placeholder="e.g. India" /></div>
                <div className="col-span-3"><label className="section-label text-[10px] block mb-1.5">Full Address</label><input className="input-field" value={form.personal?.address || ''} onChange={e => setF('personal', 'address', e.target.value)} placeholder="Street, building, postal code" /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Passport No.</label><input className="input-field" value={form.personal?.passportNumber || ''} onChange={e => setF('personal', 'passportNumber', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">LinkedIn</label><input className="input-field" value={form.personal?.linkedin || ''} onChange={e => setF('personal', 'linkedin', e.target.value)} placeholder="linkedin.com/in/..." /></div>
                <div><label className="section-label text-[10px] block mb-1.5">GitHub / Portfolio</label><input className="input-field" value={form.personal?.github || ''} onChange={e => setF('personal', 'github', e.target.value)} /></div>
              </div>
            </div>

            {/* Academic — different for undergrad vs grad */}
            {form.journey === 'undergrad' ? (
              <div className="card">
                <div className="section-label mb-4 text-gold/60">High School Record</div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">School Name</label><input className="input-field" value={form.academic?.school || ''} onChange={e => setF('academic', 'school', e.target.value)} placeholder="Full school name" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">School City</label><input className="input-field" value={form.academic?.schoolCity || ''} onChange={e => setF('academic', 'schoolCity', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Current Grade</label><select className="select-field" value={form.academic?.grade || ''} onChange={e => setF('academic', 'grade', e.target.value)}><option value="">Select</option>{['9th Grade','10th Grade','11th Grade','12th Grade','Gap Year'].map(g=><option key={g}>{g}</option>)}</select></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Board / Curriculum</label><select className="select-field" value={form.academic?.schoolBoard || form.academic?.currentLevel || ''} onChange={e => setF('academic', 'schoolBoard', e.target.value)}><option value="">Select</option>{['CBSE','ICSE','IB','A-Levels','AP Courses','State Board','Other'].map(b=><option key={b}>{b}</option>)}</select></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Expected Graduation</label><input className="input-field" type="number" placeholder="2026" value={form.academic?.expectedGraduation || form.academic?.graduationYear || ''} onChange={e => setF('academic', 'expectedGraduation', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">GPA / %</label><input className="input-field" value={form.academic?.gpa || ''} onChange={e => setF('academic', 'gpa', e.target.value)} placeholder="e.g. 3.9 or 95" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Scale</label><select className="select-field" value={form.academic?.gpaScale || '4.0'} onChange={e => setF('academic', 'gpaScale', e.target.value)}>{['4.0','5.0','10.0','100%'].map(s=><option key={s}>{s}</option>)}</select></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Class Rank</label><input className="input-field" value={form.academic?.classRank || ''} onChange={e => setF('academic', 'classRank', e.target.value)} placeholder="e.g. 5/200" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">SAT</label><input className="input-field" value={form.academic?.sat || ''} onChange={e => setF('academic', 'sat', e.target.value)} placeholder="e.g. 1480" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">ACT</label><input className="input-field" value={form.academic?.act || ''} onChange={e => setF('academic', 'act', e.target.value)} placeholder="e.g. 32" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">IELTS</label><input className="input-field" value={form.academic?.ielts || ''} onChange={e => setF('academic', 'ielts', e.target.value)} placeholder="e.g. 7.5" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">TOEFL</label><input className="input-field" value={form.academic?.toefl || ''} onChange={e => setF('academic', 'toefl', e.target.value)} placeholder="e.g. 105" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Duolingo</label><input className="input-field" value={form.academic?.duolingo || ''} onChange={e => setF('academic', 'duolingo', e.target.value)} /></div>
                  <div className="col-span-3"><label className="section-label text-[10px] block mb-1.5">Extracurriculars (brief list)</label><textarea className="input-field resize-none h-20 text-sm" value={form.academic?.extracurricularsHS || ''} onChange={e => setF('academic', 'extracurricularsHS', e.target.value)} placeholder="e.g. Debate Club president (2 yrs), MUN delegate, Coding club founder..." /></div>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="section-label mb-4 text-gold/60">University Record</div>
                <div className="grid grid-cols-3 gap-4">
                  <div><label className="section-label text-[10px] block mb-1.5">Degree</label><input className="input-field" value={form.academic?.degree || ''} onChange={e => setF('academic', 'degree', e.target.value)} placeholder="e.g. B.Tech" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Major</label><input className="input-field" value={form.academic?.major || ''} onChange={e => setF('academic', 'major', e.target.value)} placeholder="Computer Science" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Minor</label><input className="input-field" value={form.academic?.minor || ''} onChange={e => setF('academic', 'minor', e.target.value)} /></div>
                  <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">University</label><input className="input-field" value={form.academic?.university || ''} onChange={e => setF('academic', 'university', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">University City</label><input className="input-field" value={form.academic?.universityCity || ''} onChange={e => setF('academic', 'universityCity', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">GPA</label><input className="input-field" value={form.academic?.gpa || ''} onChange={e => setF('academic', 'gpa', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Scale</label><select className="select-field" value={form.academic?.gpaScale || '4.0'} onChange={e => setF('academic', 'gpaScale', e.target.value)}>{['4.0','5.0','10.0','100%'].map(s=><option key={s}>{s}</option>)}</select></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Class Rank</label><input className="input-field" value={form.academic?.classRank || ''} onChange={e => setF('academic', 'classRank', e.target.value)} placeholder="Top 5%" /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">Graduation Year</label><input className="input-field" type="number" value={form.academic?.graduationYear || ''} onChange={e => setF('academic', 'graduationYear', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">GRE Verbal</label><input className="input-field" value={form.academic?.greVerbal || ''} onChange={e => setF('academic', 'greVerbal', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">GRE Quant</label><input className="input-field" value={form.academic?.greQuant || ''} onChange={e => setF('academic', 'greQuant', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">GRE AWA</label><input className="input-field" value={form.academic?.greAWA || ''} onChange={e => setF('academic', 'greAWA', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">GMAT</label><input className="input-field" value={form.academic?.gmat || ''} onChange={e => setF('academic', 'gmat', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">IELTS</label><input className="input-field" value={form.academic?.ielts || ''} onChange={e => setF('academic', 'ielts', e.target.value)} /></div>
                  <div><label className="section-label text-[10px] block mb-1.5">TOEFL</label><input className="input-field" value={form.academic?.toefl || ''} onChange={e => setF('academic', 'toefl', e.target.value)} /></div>
                </div>
              </div>
            )}

            {/* Family / Financial */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Family & Financial</div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="section-label text-[10px] block mb-1.5">Father's Name</label><input className="input-field" value={form.family?.fatherName || ''} onChange={e => setF('family', 'fatherName', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Father's Occupation</label><input className="input-field" value={form.family?.fatherOccupation || ''} onChange={e => setF('family', 'fatherOccupation', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Mother's Name</label><input className="input-field" value={form.family?.motherName || ''} onChange={e => setF('family', 'motherName', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Mother's Occupation</label><input className="input-field" value={form.family?.motherOccupation || ''} onChange={e => setF('family', 'motherOccupation', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Siblings</label><input className="input-field" value={form.family?.siblings || ''} onChange={e => setF('family', 'siblings', e.target.value)} placeholder="e.g. 1 younger sister" /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Annual Household Income (USD)</label><input className="input-field" value={form.family?.householdIncome || ''} onChange={e => setF('family', 'householdIncome', e.target.value)} placeholder="For financial aid forms" /></div>
              </div>
            </div>

            {/* Goals */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Goals & Targets</div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="section-label text-[10px] block mb-1.5">Target Degree</label><select className="select-field" value={form.goals?.targetDegree || 'Bachelors'} onChange={e => setF('goals', 'targetDegree', e.target.value)}>{['Bachelors','Masters','PhD','MBA','LLM','Other'].map(d=><option key={d}>{d}</option>)}</select></div>
                <div><label className="section-label text-[10px] block mb-1.5">Timeline</label><input className="input-field" value={form.goals?.timeline || ''} onChange={e => setF('goals', 'timeline', e.target.value)} placeholder="Fall 2026" /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Intended Major</label><input className="input-field" value={form.goals?.intendedMajor || ''} onChange={e => setF('goals', 'intendedMajor', e.target.value)} /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Budget</label><input className="input-field" value={form.goals?.budget || ''} onChange={e => setF('goals', 'budget', e.target.value)} /></div>
                <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">Target Fields (comma separated)</label><input className="input-field" value={Array.isArray(form.goals?.fields) ? form.goals.fields.join(', ') : (form.goals?.fields || '')} onChange={e => setF('goals', 'fields', e.target.value.split(',').map(s=>s.trim()).filter(Boolean))} /></div>
                <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">Career Goal (1 sentence)</label><input className="input-field" value={form.goals?.careerGoal || ''} onChange={e => setF('goals', 'careerGoal', e.target.value)} placeholder="e.g. Become a research scientist in computer vision" /></div>
                <div className="col-span-2"><label className="section-label text-[10px] block mb-1.5">Target Universities (comma separated)</label><input className="input-field" value={Array.isArray(form.goals?.targetUniversities) ? form.goals.targetUniversities.join(', ') : (form.goals?.targetUniversities || '')} onChange={e => setF('goals', 'targetUniversities', e.target.value.split(',').map(s=>s.trim()).filter(Boolean))} placeholder="MIT, Stanford, CMU..." /></div>
              </div>
            </div>

            {/* Skills */}
            <div className="card">
              <div className="section-label mb-4 text-gold/60">Skills & Languages</div>
              <div className="space-y-3">
                <div><label className="section-label text-[10px] block mb-1.5">Skills (comma separated)</label><input className="input-field" value={Array.isArray(form.skills) ? form.skills.join(', ') : (form.skills || '')} onChange={e => setForm(f => ({ ...f, skills: e.target.value.split(',').map(s=>s.trim()).filter(Boolean) }))} placeholder="Python, React, machine learning, public speaking..." /></div>
                <div><label className="section-label text-[10px] block mb-1.5">Languages (comma separated)</label><input className="input-field" value={Array.isArray(form.languages) ? form.languages.join(', ') : (form.languages || '')} onChange={e => setForm(f => ({ ...f, languages: e.target.value.split(',').map(s=>s.trim()).filter(Boolean) }))} placeholder="English (Native), Hindi, Mandarin (Basic)..." /></div>
              </div>
            </div>

            <div className="flex gap-3 sticky bottom-0 bg-obsidian py-3">
              <button onClick={() => setEditMode(false)} className="btn-ghost">Cancel</button>
              <button onClick={handleSave} className="btn-gold">Save All Changes</button>
            </div>
          </div>
        )}

        {tab === 'analysis' && (
          <div className="max-w-3xl animate-fade-in">
            <div className="flex items-center gap-4 mb-6">
              <button onClick={analyzeProfile} disabled={analyzing || !ollamaStatus.online} className="btn-gold disabled:opacity-30">
                {analyzing ? 'Analyzing Profile...' : 'Run AI Analysis'}
              </button>
              <div className="text-xs text-ivory/30">Powered by {settings.model}</div>
            </div>
            {!ollamaStatus.online && <div className="card border-burgundy/30 mb-4 text-sm text-ivory/50">Start Ollama to run analysis.</div>}
            {analysis ? (
              <div className="card">
                <div className="section-label text-gold/60 mb-4">◈ THE IVORY — Profile Intelligence Report</div>
                <div className="prose-ivory whitespace-pre-wrap text-sm leading-7">{analysis}{analyzing && <span className="typing-cursor" />}</div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-24 text-center">
                <div>
                  <div className="text-4xl text-gold/10 mb-4">◐</div>
                  <div className="font-serif text-xl text-ivory/20">Click "Run AI Analysis" for a comprehensive admissions assessment</div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'memory' && (
          <div className="max-w-3xl animate-fade-in">
            <div className="section-label mb-4">Stored Profile Data (JSON)</div>
            <div className="card font-mono text-xs text-ivory/50 bg-obsidian/50 overflow-x-auto whitespace-pre leading-relaxed">
              {JSON.stringify(p, null, 2)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
