import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';
import { vaultClient, logsClient } from '../utils/dataClient';

const MODES = [
  { id: 'university', label: 'University Admissions', icon: '◉', desc: 'Grad school admissions interview',
    persona: 'You are a senior admissions committee member at a top-10 university. You have read 5,000+ applications. You can spot generic answers in 3 words.' },
  { id: 'visa', label: 'F1 Visa Interview', icon: '⬡', desc: 'US consulate officer simulation',
    persona: 'You are a US visa consular officer at the embassy. Your job is to detect immigrant intent. You have rejected 40% of applicants this week. You are NOT here to be polite.' },
  { id: 'scholarship', label: 'Scholarship Committee', icon: '◆', desc: 'Chevening / Fulbright / Gates panel',
    persona: 'You are on a Chevening/Fulbright/Gates Cambridge scholarship panel. You have $50M to allocate and 10,000 applicants. You select only the most exceptional.' },
  { id: 'professor', label: 'Professor / Advisor Meeting', icon: '◈', desc: 'PhD advisor fit conversation',
    persona: 'You are a tenured professor at a top research university with 5 open PhD spots and 200 applicants. You only take students who can publish at NeurIPS or equivalent within 2 years.' },
  { id: 'mba', label: 'MBA Interview (HBS/GSB)', icon: '◐', desc: 'Behavioral + case style',
    persona: 'You are an HBS / Stanford GSB admissions interviewer. You\'ve done 800+ interviews. You want to see leadership impact, intellectual horsepower, and authentic self-awareness — not rehearsed answers.' },
  { id: 'tech', label: 'Tech Internship', icon: '⚙', desc: 'Behavioral round for SWE/PM roles',
    persona: 'You are a senior engineering manager at a FAANG company conducting a behavioral interview. You\'re looking for ownership, impact, and clarity of thought. You\'ll dig into vague answers.' },
];

const SESSION_LENGTHS = [3, 5, 7, 10];

export default function InterviewPrep() {
  const { settings, profile, ollamaStatus } = useApp();
  const [mode, setMode] = useState(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [questions, setQuestions] = useState([]); // AI-generated this session
  const [generating, setGenerating] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [feedback, setFeedback] = useState({}); // per-question feedback
  const [scores, setScores] = useState({}); // per-question 1-10 score
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [sessionFeedback, setSessionFeedback] = useState('');
  const [sessionScore, setSessionScore] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('Brutal'); // Real / Hard / Brutal

  const DIFFICULTY_LEVELS = {
    'Real':   'Realistic difficulty — what you\'d actually face in the interview.',
    'Hard':   'Harder than reality — pressure questions, edge cases, gotchas.',
    'Brutal': 'Maximum brutality — every weak point exposed, no mercy, ready-for-anything mode.',
  };

  // ─── Generate fresh questions every session ────────────────────────────────
  const generateQuestions = async (selectedMode) => {
    setGenerating(true);
    setQuestions([]);
    const profileSummary = profile?.personal?.name
      ? `Candidate: ${profile.personal.name} (${profile.personal.nationality || 'unknown'}), ${profile.academic?.degree || profile.academic?.grade || 'student'} in ${profile.academic?.major || profile.goals?.intendedMajor || 'unspecified field'}, GPA ${profile.academic?.gpa || '?'}, applying for ${profile.goals?.targetDegree || 'further study'} in ${Array.isArray(profile.goals?.fields) ? profile.goals.fields.join('/') : profile.goals?.fields || 'unspecified'}.`
      : 'Generic candidate';

    const prompt = `${selectedMode.persona}

You will generate exactly ${questionCount} UNIQUE interview questions for this specific candidate.
${profileSummary}

DIFFICULTY: ${difficulty} — ${DIFFICULTY_LEVELS[difficulty]}

Requirements:
- Questions must be DIFFERENT from each other (no overlap in theme).
- ${difficulty === 'Brutal' ? 'Include at least 2 hostile / trap questions designed to expose weaknesses (gaps in profile, contradictions, vague goals, weak why-this-school).' : ''}
- Each question must be specific to this candidate's profile (not generic).
- Include a mix: 1 opener, 2-3 deep-dives on background, 1 hostile/challenge, 1 closer.
- Format: Return ONLY a JSON array of strings. No markdown, no explanation. Example: ["Question 1?", "Question 2?", "Question 3?"]`;

    let accum = '';
    streamChat({
      url: settings.ollamaUrl, model: settings.model, settings, humanize: false,
      messages: [
        { role: 'system', content: 'You are a brutal, realistic interview question generator. Return ONLY valid JSON.' },
        { role: 'user', content: prompt },
      ],
      onChunk: c => { accum += c; },
      onDone: () => {
        try {
          // Extract JSON array
          const match = accum.match(/\[[\s\S]*\]/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setQuestions(parsed.slice(0, questionCount));
              setGenerating(false);
              return;
            }
          }
          // Fallback: split by newlines if not valid JSON
          const lines = accum.split('\n').filter(l => l.match(/[?]\s*$/));
          setQuestions(lines.length > 0 ? lines.slice(0, questionCount) : ['Tell me about yourself.']);
          setGenerating(false);
        } catch {
          setQuestions(['Tell me about yourself.', 'Why this program?', 'What\'s your greatest weakness?']);
          setGenerating(false);
        }
      },
      onError: () => { setQuestions(['Tell me about yourself.']); setGenerating(false); },
    });
  };

  const startSession = async (m) => {
    setMode(m);
    setSessionActive(true);
    setCurrentQ(0);
    setAnswers({});
    setFeedback({});
    setScores({});
    setCurrentAnswer('');
    setSessionFeedback('');
    setSessionScore(null);
    await generateQuestions(m);
    logsClient.add({ action: 'Interview Started', detail: `${m.label} · ${difficulty} · ${questionCount}Q` });
  };

  const regenerateQuestions = async () => {
    if (!mode) return;
    setCurrentQ(0);
    setAnswers({});
    setFeedback({});
    setScores({});
    setCurrentAnswer('');
    await generateQuestions(mode);
  };

  // ─── Brutal AI Rating ──────────────────────────────────────────────────────
  const getFeedback = (question, answer) => {
    if (!answer.trim()) return;
    setFeedbackLoading(true);
    setFeedback(f => ({ ...f, [currentQ]: '' }));
    let accum = '';

    const ratingPrompt = `${mode.persona}

QUESTION: "${question}"

CANDIDATE'S ANSWER: "${answer}"

Rate this answer using these BRUTAL, REAL-WORLD parameters:

1. SPECIFICITY (1-10): Did they give concrete details, numbers, names — or vague platitudes?
2. AUTHENTICITY (1-10): Does this sound like a real person or a rehearsed script?
3. STRATEGIC FIT (1-10): Does the answer align with what the interviewer ACTUALLY wants?
4. RED FLAGS (count): How many warning signs (gaps, evasion, contradictions, weak goals, immigrant intent for visa, etc)?
5. MEMORABILITY (1-10): Will this answer stand out among 500 other candidates?

Then give:
- OVERALL SCORE: X/10
- VERDICT: One sentence — would you advance this candidate? (PASS / BORDERLINE / REJECT)
- WHAT WORKED: 1-2 specific things (or "Nothing" if applicable)
- WHAT FAILED: 2-3 specific weaknesses — be direct, no sugarcoating
- HOW TO REWRITE: A model answer (max 80 words) that would actually impress you

Be brutally honest. If the answer is bad, say so. Top programs don't reward effort — they reward results.`;

    streamChat({
      url: settings.ollamaUrl, model: settings.model, settings, humanize: false,
      messages: [
        { role: 'system', content: 'You are a brutally honest interview evaluator. No politeness. Real-world standards.' },
        { role: 'user', content: ratingPrompt },
      ],
      onChunk: c => { accum += c; setFeedback(f => ({ ...f, [currentQ]: accum })); },
      onDone: () => {
        // Extract overall score from feedback
        const scoreMatch = accum.match(/OVERALL\s*SCORE[:\s]*(\d+(?:\.\d+)?)/i);
        if (scoreMatch) setScores(s => ({ ...s, [currentQ]: parseFloat(scoreMatch[1]) }));
        setFeedbackLoading(false);
      },
      onError: () => setFeedbackLoading(false),
    });
  };

  const saveAnswer = () => {
    setAnswers(a => ({ ...a, [currentQ]: currentAnswer }));
    if (currentAnswer.trim()) getFeedback(questions[currentQ], currentAnswer);
  };

  const next = () => {
    setAnswers(a => ({ ...a, [currentQ]: currentAnswer }));
    setCurrentAnswer('');
    if (currentQ < questions.length - 1) setCurrentQ(c => c + 1);
  };

  const prev = () => {
    setAnswers(a => ({ ...a, [currentQ]: currentAnswer }));
    setCurrentAnswer(answers[currentQ - 1] || '');
    setCurrentQ(c => c - 1);
  };

  // ─── Final Brutal Session Analysis ────────────────────────────────────────
  const getSessionAnalysis = () => {
    const answeredPairs = Object.entries(answers)
      .filter(([_, ans]) => ans?.trim())
      .map(([i, ans]) => `Q: ${questions[i]}\nA: ${ans}\nScore so far: ${scores[i] || 'N/A'}/10`)
      .join('\n\n');

    setSessionLoading(true);
    setSessionFeedback('');
    let accum = '';

    streamChat({
      url: settings.ollamaUrl, model: settings.model, settings, humanize: false,
      messages: [
        { role: 'system', content: 'You are a brutally honest interview coach.' },
        { role: 'user', content: `${mode.persona}

Analyze this candidate's FULL interview performance. Be ruthlessly honest.

${answeredPairs}

Provide:

## OVERALL READINESS SCORE: X/10
(Below 5: you'll get rejected. 5-7: borderline. 8+: competitive.)

## VERDICT
PASS / BORDERLINE / REJECT — one paragraph why.

## TOP 3 STRENGTHS
(Things that genuinely impressed me — be specific)

## TOP 5 WEAKNESSES
(What will cost you the offer — rank by severity. Be brutal.)

## PATTERN ANALYSIS
What's the meta-issue? (e.g., "Every answer is generic" or "You hide weaknesses instead of owning them")

## ACTION PLAN (next 7 days)
3 concrete things to do before your real interview.

## REJECTION PROBABILITY
What percentage of similar candidates with answers like this get rejected? Be honest.` },
      ],
      onChunk: c => { accum += c; setSessionFeedback(accum); },
      onDone: () => {
        setSessionLoading(false);
        // Extract overall score
        const m = accum.match(/READINESS\s*SCORE[:\s]*(\d+(?:\.\d+)?)/i);
        if (m) setSessionScore(parseFloat(m[1]));
        // Save the session report
        vaultClient.save({
          type: 'interview_report',
          title: `${mode.label} — ${difficulty} (${Object.keys(answers).length}Q)`,
          content: `# ${mode.label} Interview Analysis\n\n${accum}\n\n---\n\n## All Q&A:\n\n${answeredPairs}`,
          model: settings.model,
        });
      },
      onError: () => setSessionLoading(false),
    });
  };

  // ─── UI ─────────────────────────────────────────────────────────────────────
  if (!sessionActive) return (
    <div className="h-full overflow-y-auto scrollable bg-obsidian p-8">
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-ivory font-light">Interview Prep</h1>
        <div className="gold-divider mt-3" />
        <p className="text-ivory/40 text-sm mt-4 max-w-2xl">
          AI generates <span className="text-gold">fresh questions every session</span> tailored to your profile.
          Choose your interviewer below. Difficulty ranges from realistic to brutal.
        </p>
      </div>

      {/* Settings */}
      <div className="max-w-2xl mb-8 grid grid-cols-2 gap-4">
        <div className="card">
          <label className="section-label block mb-2">Questions per Session</label>
          <div className="flex gap-1.5">
            {SESSION_LENGTHS.map(n => (
              <button key={n} onClick={() => setQuestionCount(n)}
                className={`text-xs px-3 py-1.5 rounded-sm border transition-all
                  ${questionCount === n ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-ivory/40 hover:border-gold/30'}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="card">
          <label className="section-label block mb-2">Difficulty</label>
          <div className="flex gap-1.5">
            {Object.keys(DIFFICULTY_LEVELS).map(d => (
              <button key={d} onClick={() => setDifficulty(d)}
                className={`text-xs px-3 py-1.5 rounded-sm border transition-all
                  ${difficulty === d
                    ? d === 'Brutal' ? 'border-red-400 bg-red-400/10 text-red-400'
                      : d === 'Hard' ? 'border-gold bg-gold/10 text-gold'
                      : 'border-emerald-400 bg-emerald-400/10 text-emerald-400'
                    : 'border-white/10 text-ivory/40 hover:border-gold/30'}`}>
                {d}
              </button>
            ))}
          </div>
          <div className="text-[10px] text-ivory/40 mt-2 leading-relaxed">{DIFFICULTY_LEVELS[difficulty]}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 max-w-3xl animate-slide-up">
        {MODES.map((m, i) => (
          <button key={m.id} onClick={() => startSession(m)}
            disabled={!ollamaStatus.online}
            className="card text-left hover:border-gold/50 hover:bg-gold/5 group transition-all disabled:opacity-30"
            style={{ animationDelay: `${i * 60}ms` }}>
            <span className="text-3xl text-gold/50 group-hover:text-gold transition-colors">{m.icon}</span>
            <div className="mt-4">
              <div className="font-serif text-lg text-ivory font-light">{m.label}</div>
              <div className="text-ivory/40 text-xs mt-1">{m.desc}</div>
              <div className="text-gold/40 text-[10px] mt-3 italic line-clamp-2">"{m.persona.slice(0, 80)}..."</div>
            </div>
          </button>
        ))}
      </div>

      {!ollamaStatus.online && (
        <div className="mt-6 text-center text-red-400/60 text-sm">Start Ollama to begin interview prep</div>
      )}
    </div>
  );

  // SESSION ACTIVE
  if (generating) return (
    <div className="h-full flex items-center justify-center bg-obsidian">
      <div className="text-center animate-fade-in">
        <div className="text-5xl text-gold/40 mb-4 animate-pulse-gold">◈</div>
        <div className="font-serif text-2xl text-ivory/60 font-light mb-2">Generating Questions...</div>
        <div className="text-ivory/30 text-sm">{mode.label} · {difficulty} difficulty · {questionCount} questions</div>
        <div className="text-[10px] text-ivory/20 mt-4">{settings.model} is thinking about your specific profile</div>
        <button onClick={() => { setSessionActive(false); setMode(null); }} className="btn-ghost text-xs mt-6">Cancel</button>
      </div>
    </div>
  );

  const isLast = currentQ === questions.length - 1;
  const answeredCount = Object.values(answers).filter(a => a?.trim()).length;
  const q = questions[currentQ];

  return (
    <div className="h-full flex flex-col bg-obsidian">
      {/* Header */}
      <div className="px-8 py-5 border-b border-gold/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <span className="tag-gold">{mode.label}</span>
          <span className={`text-xs px-2 py-0.5 rounded-sm border ${difficulty === 'Brutal' ? 'border-red-400/40 text-red-400' : difficulty === 'Hard' ? 'border-gold/40 text-gold' : 'border-emerald-400/40 text-emerald-400'}`}>
            {difficulty}
          </span>
          <span className="text-xs text-ivory/30">{currentQ + 1} / {questions.length}</span>
        </div>
        <div className="flex gap-3">
          <button onClick={regenerateQuestions} className="btn-ghost text-xs" title="Generate new questions">
            ↻ New Questions
          </button>
          {answeredCount >= 2 && (
            <button onClick={getSessionAnalysis} disabled={sessionLoading || !ollamaStatus.online}
              className="btn-gold text-xs disabled:opacity-30">
              {sessionLoading ? 'Analyzing...' : '◈ Brutal Full Analysis'}
            </button>
          )}
          <button onClick={() => setSessionActive(false)} className="btn-ghost text-xs">End</button>
        </div>
      </div>

      {/* Progress */}
      <div className="h-0.5 bg-charcoal">
        <div className="h-full bg-gold transition-all duration-500" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main */}
        <div className="flex-1 overflow-y-auto scrollable p-8">
          {/* Question */}
          <div className="card border-l-4 border-l-gold mb-6 max-w-3xl">
            <div className="flex items-center justify-between mb-3">
              <div className="section-label text-gold/50">Question {currentQ + 1}</div>
              {scores[currentQ] && (
                <div className={`text-xs px-2 py-0.5 rounded-sm font-mono
                  ${scores[currentQ] >= 8 ? 'bg-emerald-400/10 text-emerald-400 border border-emerald-400/30'
                    : scores[currentQ] >= 5 ? 'bg-gold/10 text-gold border border-gold/30'
                    : 'bg-red-400/10 text-red-400 border border-red-400/30'}`}>
                  Score: {scores[currentQ]}/10
                </div>
              )}
            </div>
            <div className="font-serif text-2xl text-ivory font-light leading-relaxed">
              "{q}"
            </div>
          </div>

          {/* Answer */}
          <div className="max-w-3xl mb-6">
            <label className="section-label block mb-2">Your Answer</label>
            <textarea className="input-field resize-none h-36 text-sm leading-relaxed"
              placeholder="Answer as you would in the real interview. Be specific. Numbers, names, outcomes."
              value={currentAnswer}
              onChange={e => setCurrentAnswer(e.target.value)} />
            <div className="flex gap-3 mt-3">
              <button onClick={saveAnswer} disabled={!currentAnswer.trim() || !ollamaStatus.online || feedbackLoading}
                className="btn-gold disabled:opacity-30 text-sm">
                {feedbackLoading ? '◈ Evaluating...' : '◈ Get Brutal Rating'}
              </button>
              <div className="flex-1" />
              {currentQ > 0 && <button onClick={prev} className="btn-ghost text-sm">← Prev</button>}
              <button onClick={next} className="btn-ghost text-sm">{isLast ? 'Finish →' : 'Next →'}</button>
            </div>
            <div className="text-[10px] text-ivory/30 mt-2">
              {currentAnswer.split(/\s+/).filter(Boolean).length} words · Aim for 100-200 words for behavioral questions
            </div>
          </div>

          {/* Feedback */}
          {feedback[currentQ] && (
            <div className="card max-w-3xl animate-fade-in border-l-2 border-l-red-400/40">
              <div className="section-label text-red-400/80 mb-3">◈ BRUTAL EVALUATION</div>
              <div className="prose-ivory whitespace-pre-wrap text-sm leading-7">
                {feedback[currentQ]}{feedbackLoading && <span className="typing-cursor" />}
              </div>
            </div>
          )}

          {/* Session analysis */}
          {sessionFeedback && (
            <div className="card max-w-3xl mt-6 border-gold/40 bg-gold/5 animate-fade-in">
              <div className="flex items-center justify-between mb-3">
                <div className="section-label text-gold">◈ FULL SESSION ANALYSIS</div>
                {sessionScore && (
                  <div className={`text-sm px-3 py-1 rounded-sm font-mono font-bold
                    ${sessionScore >= 8 ? 'bg-emerald-400/20 text-emerald-400'
                      : sessionScore >= 5 ? 'bg-gold/20 text-gold'
                      : 'bg-red-400/20 text-red-400'}`}>
                    READINESS: {sessionScore}/10
                  </div>
                )}
              </div>
              <div className="prose-ivory whitespace-pre-wrap text-sm leading-7">
                {sessionFeedback}{sessionLoading && <span className="typing-cursor" />}
              </div>
              {!sessionLoading && (
                <div className="mt-4 text-[10px] text-emerald-400/60">✓ Saved to History & Logs vault</div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-64 bg-navy/30 border-l border-gold/10 shrink-0 p-4 overflow-y-auto scrollable">
          <div className="section-label mb-3">Questions ({questions.length})</div>
          {questions.map((qq, i) => (
            <button key={i} onClick={() => { setAnswers(a => ({ ...a, [currentQ]: currentAnswer })); setCurrentAnswer(answers[i] || ''); setCurrentQ(i); }}
              className={`w-full text-left px-3 py-2.5 rounded-sm mb-1 text-xs leading-relaxed transition-all
                ${i === currentQ ? 'bg-gold/10 border border-gold/20 text-gold' : answers[i]?.trim() ? 'text-ivory/60 hover:bg-white/5' : 'text-ivory/30 hover:bg-white/5'}`}>
              <div className="flex items-center gap-2">
                <span className={`shrink-0 ${answers[i]?.trim() ? 'text-emerald-400' : 'text-ivory/30'}`}>
                  {answers[i]?.trim() ? '✓' : `${i + 1}.`}
                </span>
                <span className="flex-1 line-clamp-2">{qq.slice(0, 80)}</span>
                {scores[i] && (
                  <span className={`text-[10px] ${scores[i] >= 7 ? 'text-emerald-400' : scores[i] >= 5 ? 'text-gold' : 'text-red-400'}`}>
                    {scores[i]}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
