import React, { useState } from 'react';
import { saveProfile } from '../utils/profileMemory';

const STEPS = ['Welcome', 'Personal', 'Academic', 'Goals', 'Complete'];

const JOURNEY_OPTIONS = [
  {
    id: 'undergrad',
    icon: '🎓',
    title: "I'm in High School",
    subtitle: '10th / 11th / 12th Grade',
    desc: 'Applying for Bachelor\'s programs — SAT/ACT, Common App, university shortlisting',
    color: 'border-gold/50 bg-gold/5',
  },
  {
    id: 'grad',
    icon: '◈',
    title: "I'm in University",
    subtitle: 'Bachelor\'s / Diploma',
    desc: 'Applying for Masters, PhD, MBA — GRE, SOP, research, scholarship hunt',
    color: 'border-emerald-400/50 bg-emerald-400/5',
  },
];

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [journey, setJourney] = useState(null); // 'undergrad' | 'grad'
  const [data, setData] = useState({
    personal: { name: '', email: '', nationality: '', targetCountry: 'USA' },
    academic: {
      // Shared
      currentLevel: '', school: '', grade: '', gpa: '', gpaScale: '4.0',
      // Undergrad specific
      sat: '', act: '', ielts: '', toefl: '',
      // Grad specific
      degree: "Bachelor's", major: '', university: '', graduationYear: '',
      gre: '', greVerbal: '', greQuant: '',
    },
    goals: {
      targetDegree: 'Bachelors', fields: '', timeline: 'Fall 2026', budget: '',
      intendedMajor: '', // for undergrad
    },
  });

  const set = (section, field, val) =>
    setData(d => ({ ...d, [section]: { ...d[section], [field]: val } }));

  const handleComplete = async () => {
    const fields = data.goals.fields.split(',').map(s => s.trim()).filter(Boolean);
    await saveProfile({
      ...data,
      journey,
      goals: { ...data.goals, fields },
      academic: {
        ...data.academic,
        // normalise so system prompt always works
        degree: journey === 'undergrad' ? data.academic.grade : data.academic.degree,
        major: journey === 'undergrad' ? data.academic.intendedMajor || data.goals.fields : data.academic.major,
        university: journey === 'undergrad' ? data.academic.school : data.academic.university,
      },
    });
    onComplete();
  };

  const isUndergrad = journey === 'undergrad';

  return (
    <div className="h-screen w-screen bg-obsidian flex items-center justify-center p-8">
      <div className="fixed inset-0 opacity-[0.03]"
        style={{ backgroundImage: 'repeating-linear-gradient(45deg, #C9A227 0, #C9A227 1px, transparent 0, transparent 50%)', backgroundSize: '20px 20px' }} />

      <div className="relative w-full max-w-xl animate-slide-up">
        {/* Header */}
        <div className="text-center mb-6">
          <img
            src="/src/assets/logo.png"
            alt="THE IVORY INDEX"
            className="mx-auto mb-2"
            style={{ maxHeight: '180px', width: 'auto', objectFit: 'contain' }}
            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
          />
          <div style={{ display: 'none' }}>
            <div className="font-serif text-4xl tracking-[0.3em] shimmer-text mb-1">THE IVORY INDEX</div>
            <div className="section-label text-gold/40 tracking-[0.25em]">Strategic Education & Admissions Research Division</div>
            <div className="text-[10px] text-gold/30 tracking-[0.2em] mt-1 uppercase">A Division of Adarose</div>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-1.5 ${i === step ? 'text-gold' : i < step ? 'text-emerald-400' : 'text-ivory/20'}`}>
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-mono
                  ${i === step ? 'border-gold bg-gold/10' : i < step ? 'border-emerald-400 bg-emerald-400/10' : 'border-white/10'}`}>
                  {i < step ? '✓' : i + 1}
                </div>
                <span className="text-xs tracking-wide hidden sm:block">{s}</span>
              </div>
              {i < STEPS.length - 1 && <div className={`flex-1 h-px ${i < step ? 'bg-emerald-400/40' : 'bg-white/10'} max-w-8`} />}
            </React.Fragment>
          ))}
        </div>

        <div className="card-navy p-8 border border-gold/20 rounded-sm">

          {/* ── STEP 0: Welcome + Journey picker ─────────────────────────── */}
          {step === 0 && (
            <div className="animate-fade-in">
              <div className="text-center mb-6">
                <div className="text-4xl mb-4">◈</div>
                <h2 className="font-serif text-3xl text-gold mb-3 font-light">Welcome, Scholar</h2>
                <p className="text-ivory/50 text-sm leading-relaxed">
                  THE IVORY is your elite AI admissions counselor — from 12th grade to PhD. Where are you in your journey?
                </p>
              </div>
              <div className="space-y-3 mt-6">
                {JOURNEY_OPTIONS.map(opt => (
                  <button key={opt.id} onClick={() => setJourney(opt.id)}
                    className={`w-full text-left p-4 rounded-sm border-2 transition-all duration-200
                      ${journey === opt.id ? opt.color + ' border-2' : 'border-white/10 hover:border-white/20'}`}>
                    <div className="flex items-start gap-4">
                      <span className="text-2xl">{opt.icon}</span>
                      <div>
                        <div className="font-medium text-ivory/90">{opt.title}</div>
                        <div className="text-xs text-gold/60 mb-1">{opt.subtitle}</div>
                        <div className="text-xs text-ivory/40 leading-relaxed">{opt.desc}</div>
                      </div>
                      {journey === opt.id && <span className="ml-auto text-emerald-400 text-lg">✓</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── STEP 1: Personal ─────────────────────────────────────────── */}
          {step === 1 && (
            <div className="animate-fade-in space-y-5">
              <h2 className="font-serif text-2xl text-gold font-light mb-1">Personal Information</h2>
              <div className="gold-divider" />
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="section-label block mb-2">Full Name</label>
                  <input className="input-field" placeholder="Your full name" value={data.personal.name} onChange={e => set('personal', 'name', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">Nationality</label>
                  <input className="input-field" placeholder="e.g. Indian" value={data.personal.nationality} onChange={e => set('personal', 'nationality', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">Target Country</label>
                  <select className="select-field" value={data.personal.targetCountry} onChange={e => set('personal', 'targetCountry', e.target.value)}>
                    {['USA', 'UK', 'Canada', 'Germany', 'Australia', 'Singapore', 'Switzerland', 'Netherlands', 'Other'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="section-label block mb-2">Email</label>
                  <input className="input-field" placeholder="your@email.com" type="email" value={data.personal.email} onChange={e => set('personal', 'email', e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Academic (branches by journey) ────────────────────── */}
          {step === 2 && isUndergrad && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="font-serif text-2xl text-gold font-light">High School Details</h2>
                <span className="tag-gold text-[10px]">Undergrad Track</span>
              </div>
              <div className="gold-divider" />
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="section-label block mb-2">School Name</label>
                  <input className="input-field" placeholder="Your high school name" value={data.academic.school} onChange={e => set('academic', 'school', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">Current Grade</label>
                  <select className="select-field" value={data.academic.grade} onChange={e => set('academic', 'grade', e.target.value)}>
                    <option value="">Select grade</option>
                    {['9th Grade', '10th Grade', '11th Grade', '12th Grade', 'Gap Year'].map(g => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">Curriculum</label>
                  <select className="select-field" value={data.academic.currentLevel} onChange={e => set('academic', 'currentLevel', e.target.value)}>
                    <option value="">Select board</option>
                    {['CBSE', 'ICSE', 'IB (International Baccalaureate)', 'A-Levels', 'AP Courses', 'State Board', 'Other'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">GPA / Percentage</label>
                  <input className="input-field" placeholder="e.g. 3.9 or 95%" value={data.academic.gpa} onChange={e => set('academic', 'gpa', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">Scale</label>
                  <select className="select-field" value={data.academic.gpaScale} onChange={e => set('academic', 'gpaScale', e.target.value)}>
                    {['4.0', '5.0', '10.0', '100%', 'Other'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">SAT Score</label>
                  <input className="input-field" placeholder="e.g. 1480 (optional)" value={data.academic.sat} onChange={e => set('academic', 'sat', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">ACT Score</label>
                  <input className="input-field" placeholder="e.g. 32 (optional)" value={data.academic.act} onChange={e => set('academic', 'act', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">IELTS Score</label>
                  <input className="input-field" placeholder="e.g. 7.5 (if taken)" value={data.academic.ielts} onChange={e => set('academic', 'ielts', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">TOEFL Score</label>
                  <input className="input-field" placeholder="e.g. 105 (if taken)" value={data.academic.toefl} onChange={e => set('academic', 'toefl', e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {step === 2 && !isUndergrad && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="font-serif text-2xl text-gold font-light">Academic Background</h2>
                <span className="tag-emerald text-[10px]">Grad Track</span>
              </div>
              <div className="gold-divider" />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="section-label block mb-2">Current Degree</label>
                  <select className="select-field" value={data.academic.degree} onChange={e => set('academic', 'degree', e.target.value)}>
                    {["Bachelor's", "Master's", "Diploma", "Other"].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">Major / Field</label>
                  <input className="input-field" placeholder="e.g. Computer Science" value={data.academic.major} onChange={e => set('academic', 'major', e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="section-label block mb-2">Current University</label>
                  <input className="input-field" placeholder="University name" value={data.academic.university} onChange={e => set('academic', 'university', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">GPA</label>
                  <input className="input-field" placeholder="e.g. 3.8" value={data.academic.gpa} onChange={e => set('academic', 'gpa', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">GPA Scale</label>
                  <select className="select-field" value={data.academic.gpaScale} onChange={e => set('academic', 'gpaScale', e.target.value)}>
                    {['4.0', '5.0', '10.0', '100%', 'Other'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">IELTS Score</label>
                  <input className="input-field" placeholder="e.g. 7.5" value={data.academic.ielts} onChange={e => set('academic', 'ielts', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">TOEFL Score</label>
                  <input className="input-field" placeholder="e.g. 105" value={data.academic.toefl} onChange={e => set('academic', 'toefl', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">GRE Verbal</label>
                  <input className="input-field" placeholder="e.g. 162" value={data.academic.greVerbal} onChange={e => set('academic', 'greVerbal', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">GRE Quant</label>
                  <input className="input-field" placeholder="e.g. 167" value={data.academic.greQuant} onChange={e => set('academic', 'greQuant', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">Graduation Year</label>
                  <input className="input-field" placeholder="e.g. 2025" value={data.academic.graduationYear} onChange={e => set('academic', 'graduationYear', e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: Goals (branches by journey) ──────────────────────── */}
          {step === 3 && isUndergrad && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="font-serif text-2xl text-gold font-light">Your University Goals</h2>
                <span className="tag-gold text-[10px]">Undergrad Track</span>
              </div>
              <div className="gold-divider" />
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="section-label block mb-2">Intended Major / Field of Study</label>
                  <input className="input-field" placeholder="e.g. Computer Science, Business, Engineering" value={data.goals.intendedMajor} onChange={e => set('goals', 'intendedMajor', e.target.value)} />
                </div>
                <div>
                  <label className="section-label block mb-2">Target Intake</label>
                  <select className="select-field" value={data.goals.timeline} onChange={e => set('goals', 'timeline', e.target.value)}>
                    {['Fall 2025', 'Spring 2026', 'Fall 2026', 'Fall 2027'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">Annual Budget</label>
                  <select className="select-field" value={data.goals.budget} onChange={e => set('goals', 'budget', e.target.value)}>
                    <option value="">Select range</option>
                    {['Under $20,000', '$20,000–$40,000', '$40,000–$60,000', 'Over $60,000', 'Scholarship dependent'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="section-label block mb-2">Dream Universities (comma separated)</label>
                  <input className="input-field" placeholder="e.g. MIT, Stanford, UC Berkeley, University of Toronto" value={data.goals.fields} onChange={e => set('goals', 'fields', e.target.value)} />
                </div>
                <div className="col-span-2 p-3 rounded-sm bg-gold/5 border border-gold/15">
                  <div className="text-xs text-gold/70 font-medium mb-1">What THE IVORY will help you with:</div>
                  <div className="text-xs text-ivory/50 grid grid-cols-2 gap-1">
                    {['Common App essays', 'College shortlisting', 'Scholarship search', 'SAT/ACT prep tips', 'Financial aid guidance', 'F1 student visa', 'Resume for college apps', 'Interview prep'].map(i => (
                      <div key={i} className="flex items-center gap-1.5"><span className="text-emerald-400 text-[10px]">✓</span>{i}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && !isUndergrad && (
            <div className="animate-fade-in space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="font-serif text-2xl text-gold font-light">Graduate Goals</h2>
                <span className="tag-emerald text-[10px]">Grad Track</span>
              </div>
              <div className="gold-divider" />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="section-label block mb-2">Target Degree</label>
                  <select className="select-field" value={data.goals.targetDegree} onChange={e => set('goals', 'targetDegree', e.target.value)}>
                    {['Masters', 'PhD', 'MBA', 'LLM', 'MFA', 'MPS', 'Other'].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="section-label block mb-2">Target Intake</label>
                  <select className="select-field" value={data.goals.timeline} onChange={e => set('goals', 'timeline', e.target.value)}>
                    {['Fall 2025', 'Spring 2026', 'Fall 2026', 'Spring 2027', 'Fall 2027'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="section-label block mb-2">Target Fields (comma separated)</label>
                  <input className="input-field" placeholder="e.g. Computer Science, AI, Data Science" value={data.goals.fields} onChange={e => set('goals', 'fields', e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="section-label block mb-2">Annual Budget (USD)</label>
                  <select className="select-field" value={data.goals.budget} onChange={e => set('goals', 'budget', e.target.value)}>
                    <option value="">Select budget range</option>
                    {['Under $20,000', '$20,000–$40,000', '$40,000–$60,000', '$60,000–$80,000', 'Over $80,000', 'Scholarship dependent'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: Complete ──────────────────────────────────────────── */}
          {step === 4 && (
            <div className="text-center animate-fade-in">
              <div className="text-5xl mb-6 text-emerald-400">✦</div>
              <h2 className="font-serif text-3xl text-gold mb-4 font-light">You're All Set</h2>
              <p className="text-ivory/60 text-sm leading-relaxed mb-4">
                {data.personal.name ? `Welcome, ${data.personal.name.split(' ')[0]}.` : 'Welcome.'}{' '}
                {isUndergrad
                  ? "THE IVORY will guide your entire undergraduate journey — from shortlisting colleges to cracking that Common App essay."
                  : "THE IVORY will personalize every SOP, scholarship match, and admissions strategy specifically for you."}
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs text-left mt-4">
                {(isUndergrad
                  ? ['Common App essay guidance', 'College match & shortlist', 'SAT/ACT strategy', 'Scholarship hunting', 'F1 visa prep', 'Financial aid navigation']
                  : ['Personalized SOPs', 'Scholarship matching', 'F1 visa simulation', 'Resume rebuilding', 'University comparison', 'AI interview coaching']
                ).map(f => (
                  <div key={f} className="flex items-center gap-2 text-ivory/50">
                    <span className="text-emerald-400">◈</span>{f}
                  </div>
                ))}
              </div>
              <p className="text-ivory/25 text-xs mt-6">Update your profile anytime from the Profile Analyzer section.</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-8 justify-between">
            {step > 0 && step < 4 && (
              <button onClick={() => setStep(s => s - 1)} className="btn-ghost">← Back</button>
            )}
            <div className="flex-1" />
            {step === 0 && (
              <button onClick={() => journey && setStep(1)} className={`btn-gold ${!journey ? 'opacity-40 cursor-not-allowed' : ''}`}>
                Continue →
              </button>
            )}
            {step === 1 && <button onClick={() => setStep(2)} className="btn-gold">Continue →</button>}
            {step === 2 && <button onClick={() => setStep(3)} className="btn-gold">Continue →</button>}
            {step === 3 && <button onClick={() => setStep(4)} className="btn-gold">Review →</button>}
            {step === 4 && <button onClick={handleComplete} className="btn-gold">Enter THE IVORY →</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
