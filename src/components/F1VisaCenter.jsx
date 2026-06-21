import React, { useState } from 'react';
import { useApp } from '../App';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';

const CHECKLIST = [
  { id: 'i20', label: 'I-20 Form from university', desc: 'Original I-20 signed by DSO' },
  { id: 'sevis', label: 'SEVIS I-901 Fee Receipt', desc: 'Pay $350 SEVIS fee, keep receipt' },
  { id: 'ds160', label: 'DS-160 Confirmation Page', desc: 'Print confirmation with barcode' },
  { id: 'passport', label: 'Valid Passport', desc: 'Valid for at least 6 months beyond intended stay' },
  { id: 'photo', label: 'Visa Photo', desc: '2x2 inch, white background, recent' },
  { id: 'financial', label: 'Financial Evidence', desc: 'Bank statements, affidavit of support, sponsor letter' },
  { id: 'admission', label: 'University Admission Letter', desc: 'Official letter from institution' },
  { id: 'transcripts', label: 'Academic Transcripts', desc: 'All previous degrees and transcripts' },
  { id: 'gre_scores', label: 'GRE/GMAT Score Report', desc: 'If submitted to university' },
  { id: 'english', label: 'English Test Scores', desc: 'IELTS or TOEFL scores' },
  { id: 'resume_cv', label: 'Resume/CV', desc: 'Updated academic/professional resume' },
  { id: 'ties', label: 'Home Country Ties Evidence', desc: 'Property, family, employment offers, return ticket' },
  { id: 'appointment', label: 'Visa Appointment Confirmation', desc: 'Print embassy appointment letter' },
];

const INTERVIEW_QUESTIONS = [
  { q: 'Why do you want to study in the US?', category: 'Purpose' },
  { q: 'Why did you choose this particular university?', category: 'University' },
  { q: 'What will you study?', category: 'Program' },
  { q: 'How will you fund your education?', category: 'Finance' },
  { q: 'Do you have any relatives in the US?', category: 'Ties' },
  { q: 'What will you do after completing your studies?', category: 'Return Intent' },
  { q: 'Why didn\'t you choose a university in your home country?', category: 'Purpose' },
  { q: 'What is your CGPA/GPA?', category: 'Academic' },
  { q: 'Who is sponsoring your education?', category: 'Finance' },
  { q: 'Do you intend to work in the US after graduation?', category: 'Return Intent' },
  { q: 'Have you applied to other universities?', category: 'University' },
  { q: 'What job do you expect to get after graduation?', category: 'Career' },
];

const DS160_SECTIONS = [
  { id: 'personal', label: 'Personal Information', fields: ['Full legal name (as in passport)', 'Other names used', 'Date of birth', 'Place of birth', 'Nationality', 'National ID number'] },
  { id: 'travel', label: 'Travel Information', fields: ['Purpose of trip: Student (F-1)', 'Specific travel plans', 'US address (university address)', 'Duration of stay'] },
  { id: 'contacts', label: 'US Contact Information', fields: ['Contact person name (DSO)', 'Organization (University)', 'Phone and address of university'] },
  { id: 'family', label: 'Family Information', fields: ['Parent names', 'Spouse info (if applicable)', 'Relatives in US (if any)'] },
  { id: 'work', label: 'Work/Education/Training', fields: ['Current employer/school', 'Previous employment history', 'Educational history (last 5 years)'] },
  { id: 'security', label: 'Security Questions', fields: ['Criminal history (answer honestly)', 'Medical conditions', 'Prior visa refusals'] },
];

export default function F1VisaCenter() {
  const { settings, profile, ollamaStatus } = useApp();
  const [tab, setTab] = useState('checklist');
  const [checked, setChecked] = useState({});
  const [mockMode, setMockMode] = useState(false);
  const [currentQ, setCurrentQ] = useState(null);
  const [myAnswer, setMyAnswer] = useState('');
  const [aiFeedback, setAiFeedback] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [expandedDs, setExpandedDs] = useState(null);

  const checkedCount = Object.values(checked).filter(Boolean).length;
  const progress = Math.round((checkedCount / CHECKLIST.length) * 100);

  const getMockFeedback = (question, answer) => {
    if (!answer.trim()) return;
    setFeedbackLoading(true);
    setAiFeedback('');
    let accum = '';
    streamChat({
      url: settings.ollamaUrl, model: settings.model, humanize: true,
      messages: [
        { role: 'system', content: buildSystemPrompt(profile) },
        { role: 'user', content: `You are a US visa officer evaluating my answer to an F1 visa interview question. Give me specific, honest feedback — what worked, what's risky, and how to improve.\n\nQuestion: "${question}"\nMy Answer: "${answer}"\n\nProvide: 1) Quick assessment (Strong/Weak/Needs Work), 2) What the officer notices, 3) Red flags if any, 4) Improved answer suggestion` },
      ],
      onChunk: c => { accum += c; setAiFeedback(accum); },
      onDone: () => setFeedbackLoading(false),
      onError: () => setFeedbackLoading(false),
    });
  };

  return (
    <div className="h-full flex flex-col bg-obsidian">
      {/* Header */}
      <div className="px-8 pt-8 pb-0 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="font-serif text-3xl text-ivory font-light">F1 Visa Command Center</h1>
            <div className="section-label text-gold/40 mt-1">DS-160 · Document Checklist · Mock Interview</div>
          </div>
          <div className="text-right">
            <div className="font-serif text-2xl text-gold font-light">{progress}%</div>
            <div className="text-xs text-ivory/30">Documents ready</div>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-0.5 bg-charcoal rounded-full mt-4 mb-6">
          <div className="h-full bg-gold rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        {/* Tabs */}
        <div className="flex gap-1">
          {[['checklist', 'Document Checklist'], ['ds160', 'DS-160 Guide'], ['interview', 'Mock Interview']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`px-5 py-2.5 text-sm font-sans tracking-wide transition-all border-b-2
                ${tab === id ? 'text-gold border-gold' : 'text-ivory/40 border-transparent hover:text-ivory/70'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto scrollable px-8 py-6">
        {tab === 'checklist' && (
          <div className="max-w-2xl animate-fade-in">
            <div className="section-label mb-4 text-gold/50">{checkedCount} of {CHECKLIST.length} items ready</div>
            <div className="space-y-2">
              {CHECKLIST.map(item => (
                <div key={item.id} onClick={() => setChecked(c => ({ ...c, [item.id]: !c[item.id] }))}
                  className={`card cursor-pointer flex items-start gap-4 transition-all duration-150 ${checked[item.id] ? 'border-emerald-400/40 bg-emerald-400/5' : 'hover:border-gold/30'}`}>
                  <div className={`w-5 h-5 rounded-sm border mt-0.5 flex items-center justify-center shrink-0 transition-all
                    ${checked[item.id] ? 'bg-emerald-400 border-emerald-400' : 'border-gold/30'}`}>
                    {checked[item.id] && <span className="text-obsidian text-xs font-bold">✓</span>}
                  </div>
                  <div>
                    <div className={`text-sm font-medium ${checked[item.id] ? 'text-ivory/50 line-through' : 'text-ivory/90'}`}>{item.label}</div>
                    <div className="text-xs text-ivory/35 mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 card border-gold/20 bg-gold/5">
              <div className="section-label text-gold mb-2">◈ Pro Tips</div>
              <ul className="space-y-1.5 text-sm text-ivory/60">
                <li>• Carry originals AND photocopies of everything</li>
                <li>• Arrive at embassy 30 minutes early</li>
                <li>• Keep answers short, honest, and confident</li>
                <li>• Demonstrate strong ties to home country</li>
                <li>• Have financial documents clearly organized</li>
              </ul>
            </div>
          </div>
        )}

        {tab === 'ds160' && (
          <div className="max-w-2xl animate-fade-in">
            <div className="card border-gold/20 bg-gold/5 mb-6">
              <div className="section-label text-gold mb-2">About DS-160</div>
              <p className="text-ivory/60 text-sm leading-relaxed">The DS-160 is the online nonimmigrant visa application form. Complete it at ceac.state.gov. You'll need your passport, travel plans, and employment/education history. Save your application ID frequently.</p>
            </div>
            <div className="space-y-3">
              {DS160_SECTIONS.map(section => (
                <div key={section.id} className="card">
                  <button className="w-full flex items-center justify-between" onClick={() => setExpandedDs(expandedDs === section.id ? null : section.id)}>
                    <span className="text-ivory/80 font-medium text-sm">{section.label}</span>
                    <span className="text-gold/50 text-sm">{expandedDs === section.id ? '▲' : '▼'}</span>
                  </button>
                  {expandedDs === section.id && (
                    <ul className="mt-4 space-y-2">
                      {section.fields.map(f => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <span className="text-gold/40 mt-0.5">◦</span>
                          <span className="text-ivory/60">{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'interview' && (
          <div className="max-w-3xl animate-fade-in">
            {!mockMode ? (
              <>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {INTERVIEW_QUESTIONS.map((item, i) => (
                    <button key={i} onClick={() => { setCurrentQ(item); setMockMode(true); setMyAnswer(''); setAiFeedback(''); }}
                      className="card text-left hover:border-gold/50 transition-all">
                      <div className="tag-gold mb-2 text-[10px]">{item.category}</div>
                      <div className="text-ivory/80 text-sm leading-relaxed">"{item.q}"</div>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="animate-slide-up">
                <button onClick={() => { setMockMode(false); setCurrentQ(null); setAiFeedback(''); }} className="btn-ghost text-xs mb-6">← Back to Questions</button>
                <div className="card border-l-4 border-l-gold mb-6">
                  <div className="tag-gold mb-3">{currentQ.category}</div>
                  <div className="font-serif text-xl text-ivory font-light">"{currentQ.q}"</div>
                </div>
                <div className="mb-4">
                  <label className="section-label block mb-2">Your Answer</label>
                  <textarea className="input-field resize-none h-32 text-sm leading-relaxed" placeholder="Type your answer as you would say it in the interview..." value={myAnswer} onChange={e => setMyAnswer(e.target.value)} />
                </div>
                <div className="flex gap-3 mb-6">
                  <button onClick={() => getMockFeedback(currentQ.q, myAnswer)} disabled={!myAnswer.trim() || feedbackLoading || !ollamaStatus.online} className="btn-gold disabled:opacity-30">
                    {feedbackLoading ? 'Analyzing...' : 'Get AI Feedback'}
                  </button>
                  <button onClick={() => { setMyAnswer(''); setAiFeedback(''); }} className="btn-ghost">Clear</button>
                </div>
                {aiFeedback && (
                  <div className="card">
                    <div className="section-label mb-3 text-gold/60">◈ Visa Officer Simulation — AI Feedback</div>
                    <div className="prose-ivory whitespace-pre-wrap text-sm leading-7">{aiFeedback}{feedbackLoading && <span className="typing-cursor" />}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
