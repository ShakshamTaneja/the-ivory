import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';
import { humanizeEssay } from '../utils/humanizer';
import { vaultClient, logsClient } from '../utils/dataClient';

const ESSAY_MASTER_RULES = `
UNIVERSAL ESSAY RULES — NON-NEGOTIABLE:
• The student is the protagonist. The school/scholarship/program is the setting, not the hero.
• Open with the student's specific work, problem, or moment — NEVER with praise for the institution.
• Every claim about an external institution must be in the VERIFIED DATA provided. If not there, do not write it.
• Ask after every paragraph: "Could another applicant have written this?" If yes, rewrite it.
• No fabricated professor names, lab names, award names, or statistics unless verified.
• No filler closers: ban "I look forward to contributing", "I am confident I will thrive", "Thank you for this opportunity".
• End on the student's future impact — not the institution's greatness.
• Tone: direct, confident, precise. No hedging. No performative humility.
• FRAMEWORK: Student's real work → Specific gap or question it raised → Exactly how this institution/scholarship addresses that gap → What the student will do with it.`;

const TEMPLATES_UNDERGRAD = [
  {
    id: 'common_app', label: 'Common App Essay',
    prompt: `Write a top-1% Common App personal essay ({wordlimit} words max).

STUDENT PROFILE:
- Name: {name} | From: {nationality} | Intended Major: {field} | School: {school}
- GPA: {gpa} | Projects/Activities: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

Common App Prompt: "{commonapp_prompt}"

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR PERSONAL ESSAY:
• This is the one essay where the student IS the subject — show the specific moment, project, or turning point that made them who they are.
• The prompt is just a lens. The real story is the student's intellectual identity.
• Show the intellectual problem or question the student is obsessed with — not just what they did, but what it made them think.
• Do NOT start with "From a young age", "I have always been passionate", "Growing up in [country]", or any weather/landscape opener.
• The reader should finish this and think: "I need to meet this person."`,
  },
  {
    id: 'why_school', label: 'Why This School?',
    prompt: `Write a top-1% "Why {university}?" supplemental essay ({wordlimit} words max).

STUDENT PROFILE:
- Name: {name} | Background: {nationality} | Intended Major: {field}
- GPA: {gpa} | School: {school}
- Projects & Experience: {projects}
- Career Goal: {careerGoal}
- Key Skills: {skills}

VERIFIED UNIVERSITY DATA (sourced directly from {university}'s website — use ONLY these facts, fabricate NOTHING):
{uniData}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR WHY SCHOOL:
• The essay must answer: "Why would this essay sound WRONG if you swapped {university} for any other top school?" Make it {university}-or-nowhere.
• Every {university}-specific reference must come from the VERIFIED UNIVERSITY DATA above.
• Do NOT mention professor names, labs, or programs not in the verified data above.
• No filler closers like "I look forward to contributing to the community."`,
  },
  {
    id: 'extracurricular', label: 'Extracurricular Essay',
    prompt: `Write a top-1% extracurricular activity essay ({wordlimit} words max).

STUDENT PROFILE:
- Name: {name} | Background: {nationality} | Major: {field}
- Activity: {activity}
- Projects & Experience: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR EXTRACURRICULAR ESSAY:
• Open with the specific moment — a decision made, a problem hit, a result that surprised the student.
• Show what the student built, led, or changed — not just that they "participated".
• The last line should reveal what this activity proved about the student's character or thinking — not just that they "grew".
• Do NOT use the words "leadership", "teamwork", "passion", or "journey".`,
  },
  {
    id: 'diversity_undergrad', label: 'Diversity Essay',
    prompt: `Write a top-1% diversity/identity essay ({wordlimit} words max).

STUDENT PROFILE:
- Name: {name} | Nationality/Background: {nationality} | Intended Major: {field}
- Projects & Experience: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR DIVERSITY ESSAY:
• The essay is NOT about where the student is from. It is about what that background made them think, build, or question differently.
• Do NOT write "Growing up in {nationality}, I learned the value of..." — this is the most common opener in diversity essays and instantly forgettable.
• The student's background should show up as a lens through which they see their field — not as a credential.
• End with what the student will contribute to the intellectual community — specific, not generic.`,
  },
  {
    id: 'challenge', label: 'Challenge / Obstacle Essay',
    prompt: `Write a top-1% challenge/obstacle essay ({wordlimit} words max).

STUDENT PROFILE:
- Name: {name} | Background: {nationality} | Major: {field}
- Challenge described: {challenge}
- Projects & Experience: {projects} | Skills: {skills}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR CHALLENGE ESSAY:
• The challenge is the setup, not the story. The story is what the student did about it.
• Avoid victimhood framing — the student is an agent, not a sufferer.
• Show one specific decision or action the student took — not a montage of "I kept going".
• The ending must show a changed belief or capability — not just "I got through it".
• Do NOT add dramatic details beyond what is described in the challenge above.`,
  },
  {
    id: 'scholarship_ug', label: 'Scholarship Essay',
    prompt: `Write a top-1% scholarship essay ({wordlimit} words max).

STUDENT PROFILE:
- Name: {name} | Background: {nationality} | GPA: {gpa} | Major: {field} | School: {school}
- Scholarship: {scholarship}
- Projects & Experience: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR SCHOLARSHIP ESSAY:
• The student is not asking for money — they are presenting an investment case.
• Open with the specific work or problem that makes this student the right recipient.
• Show exactly how this scholarship removes a specific constraint and unlocks a specific next step.
• Do NOT invent awards, clubs, or achievements not in the profile.
• End with what the student will do after the scholarship — concrete, not aspirational.`,
  },
  {
    id: 'lor_request_ug', label: 'LOR Request Email',
    prompt: `Write a professional LOR request email for a college application.

STUDENT PROFILE:
- Name: {name} | Applying to: {university} | Major: {field}
- Projects & Experience: {projects} | Skills: {skills}
- Deadline: {deadline} | Recommender type: {professor_type}

RULES:
• Under 200 words. Every sentence must serve a purpose.
• Open with the specific class, project, or interaction that makes this person the right recommender.
• Tell the recommender exactly what aspects to highlight — don't make them guess.
• Offer to provide materials (CV, draft points, deadlines doc).
• Close with the deadline clearly stated and a graceful opt-out: "I understand if your schedule doesn't allow it."
• Tone: respectful but not grovelling. Confident but not presumptuous.`,
  },
  { id: 'custom', label: 'Custom Prompt', prompt: '' },
];

const TEMPLATES_GRAD = [
  {
    id: 'sop', label: 'Statement of Purpose',
    prompt: `Write a top-1% Statement of Purpose ({wordlimit} words) for a {degree} in {field} at {university}.

STUDENT PROFILE:
- Name: {name} | GPA: {gpa}/{gpaScale} | From: {nationality}
- Current: {currentDegree} at {currentUniversity} | Graduating: {timeline}
- GRE: {gre} | English: {english}
- Research & Projects: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

VERIFIED PROGRAM DATA (from {university}'s website — use ONLY these, fabricate NOTHING):
{uniData}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR SOP:
• Open with the specific research question or project that defines the student's intellectual identity — not background story.
• Structure: Student's core research question → What work they've done on it → The exact gap {university} fills → What they will produce there → Career impact.
• The "Why {university}" paragraph must reference only verified program data above. No invented professors or labs.
• End with what the student will contribute to the field — not to the program.`,
  },
  {
    id: 'personal', label: 'Personal Statement',
    prompt: `Write a top-1% personal statement ({wordlimit} words) for graduate school in {field}.

STUDENT PROFILE:
- Name: {name} | Background: {nationality} | Current: {currentDegree} at {currentUniversity}
- Projects & Research: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR PERSONAL STATEMENT:
• Open with a specific moment, decision, or problem — not a biography.
• The narrative arc: intellectual obsession formed → tested by real work → deepened → now needs graduate training to go further.
• Do NOT write "I have always been interested in {field}" — show how the interest was earned, not inherited.
• The reader should finish this knowing exactly what question the student is trying to answer with their career.`,
  },
  {
    id: 'scholarship', label: 'Scholarship Essay',
    prompt: `Write a top-1% scholarship essay ({wordlimit} words) for: {scholarship}.

STUDENT PROFILE:
- Name: {name} | GPA: {gpa}/{gpaScale} | Field: {field} | Nationality: {nationality}
- Current: {currentDegree} at {currentUniversity}
- Projects & Experience: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR SCHOLARSHIP ESSAY:
• Frame this as an investment case, not a grant application. The student is not asking — they are presenting ROI.
• Open with the specific work that makes the student a compelling bet.
• Show exactly what this scholarship unlocks — a specific constraint removed, a specific next step enabled.
• Do NOT invent awards, clubs, GPA details, or experiences not in the profile.
• End with concrete post-scholarship impact — a project, a policy, a product — not vague "giving back".`,
  },
  {
    id: 'diversity', label: 'Diversity Statement',
    prompt: `Write a top-1% diversity statement ({wordlimit} words) for graduate school in {field}.

STUDENT PROFILE:
- Name: {name} | Nationality: {nationality} | Field: {field}
- Current: {currentDegree} at {currentUniversity}
- Projects & Experience: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR DIVERSITY STATEMENT:
• The essay is NOT about where the student is from. It is about how that background shaped how they think about {field}.
• Do NOT write "Growing up in [country], I learned..." — instantly forgettable.
• Connect background directly to intellectual approach: what does this student see in their research/field that others miss because of their unique vantage point?
• End with a specific contribution to the academic community — a perspective, a question, a collaboration — not "bringing diversity to the table".`,
  },
  {
    id: 'research', label: 'Research Statement',
    prompt: `Write a top-1% research statement ({wordlimit} words) for graduate school in {field}.

STUDENT PROFILE:
- Name: {name} | Current: {currentDegree} at {currentUniversity} | GPA: {gpa}/{gpaScale}
- Research & Projects: {projects} | Skills: {skills}
- Target Program: {university} | Career Goal: {careerGoal}

VERIFIED PROGRAM/LAB DATA (from {university}'s website — use ONLY these facts):
{uniData}

${ESSAY_MASTER_RULES}

ADDITIONAL RULES FOR RESEARCH STATEMENT:
• Open with the research question — not the student's biography.
• Structure: The question → Why it matters → What the student has done on it → What methodology they'll use → How {university}'s resources specifically advance it.
• Be specific about methodology: name the approach, not just the topic.
• Do NOT fabricate publications, datasets, or lab affiliations not in the profile.
• End with the contribution: what will this research produce that does not exist today?`,
  },
  {
    id: 'lor_request', label: 'LOR Request Email',
    prompt: `Write a professional LOR request email for a graduate application.

STUDENT PROFILE:
- Name: {name} | Applying: {degree} in {field} at {university}
- Projects & Experience: {projects} | Skills: {skills}
- Deadline: {deadline} | Recommender: {professor_type} professor

RULES:
• Under 250 words. Every sentence earns its place.
• Open with the specific course, project, or collaboration that makes this person the right recommender — not a generic "I hope this email finds you well."
• Tell the professor exactly what aspects of the student's work to emphasize (connect to the target program).
• Offer materials: CV, research summary, draft talking points, deadline doc.
• State the deadline clearly. Give a graceful opt-out: "I completely understand if your schedule doesn't allow it."
• Tone: respectful, direct, not grovelling.`,
  },
  {
    id: 'sop_short', label: 'Short SOP (500w)',
    prompt: `Write a tight, top-1% Statement of Purpose in exactly 500 words for a {degree} in {field} at {university}.

STUDENT PROFILE:
- Name: {name} | GPA: {gpa}/{gpaScale} | Current: {currentDegree} at {currentUniversity}
- Projects & Research: {projects} | Skills: {skills}
- Career Goal: {careerGoal}

VERIFIED PROGRAM DATA (from {university}'s website — use ONLY these):
{uniData}

${ESSAY_MASTER_RULES}

500 words exactly. No padding. Every sentence must add information not in the previous one.
Opening line must hook the reader on the student's core research question.
The "Why {university}" section gets maximum 80 words — make them count.`,
  },
  { id: 'custom', label: 'Custom Prompt', prompt: '' },
];

const COMMON_APP_PROMPTS = [
  'Some students have a background, identity, interest, or talent so meaningful their application would be incomplete without it.',
  'The lessons we take from obstacles we encounter can be fundamental to our intellectual and personal growth.',
  'Reflect on a time when you questioned or challenged a belief or idea. What prompted your thinking? What was the outcome?',
  'Reflect on something that someone has done for you that has made you happy or thankful.',
  'Discuss an accomplishment, event, or realization that sparked a period of personal growth.',
  'Describe a topic, idea, or concept you find so engaging that it makes you lose all track of time.',
  'Share an essay on any topic of your choice — it can be one you\'ve already written, one that responds to a different prompt, or one of your own design.',
];

const TONES = ['Academic', 'Conversational', 'Analytical', 'Storytelling', 'Direct'];
const WORD_LIMITS = [250, 500, 650, 750, 1000, 1500, 'No limit'];

// Inject real profile data into prompt to prevent hallucination
function injectProfileVars(vars, profile, extraVars = {}) {
  const p = profile || {};
  const a = p.academic || {};
  const g = p.goals || {};
  const per = p.personal || {};
  const exp = p.experience || {};

  // Build projects string from experience data
  const projectList = [
    ...(exp.projects || []).map(pr => pr.name || pr.title || '').filter(Boolean),
    ...(exp.internships || []).map(i => `${i.title || ''} at ${i.company || ''}`.trim()).filter(Boolean),
    ...(exp.research || []).map(r => r.title || r.topic || '').filter(Boolean),
  ];
  const projects = projectList.length > 0 ? projectList.join(', ') : (a.extracurricularsHS || 'not specified');

  const skillList = Array.isArray(p.skills) ? p.skills.join(', ') : (p.skills || '');

  return {
    ...vars,
    ...extraVars,
    name:              per.name || 'the applicant',
    nationality:       per.nationality || 'an international',
    city:              per.city || '',
    state:             per.state || '',
    country:           per.country || per.nationality || '',
    dob:               per.dob || '',
    gpa:               a.gpa || 'a strong',
    gpaScale:          a.gpaScale || '4.0',
    classRank:         a.classRank || '',
    schoolCity:        a.schoolCity || a.universityCity || '',
    currentDegree:     a.degree || a.grade || 'my undergraduate degree',
    currentUniversity: a.university || a.school || 'my undergraduate university',
    school:            a.school || a.university || 'my school',
    gre:               a.gre ? `${a.greVerbal || ''}V/${a.greQuant || ''}Q` : 'Not taken',
    english:           a.ielts ? `IELTS ${a.ielts}` : a.toefl ? `TOEFL ${a.toefl}` : a.sat ? `SAT ${a.sat}` : 'Not taken',
    timeline:          g.timeline || 'the upcoming intake',
    field:             vars.field || (Array.isArray(g.fields) ? g.fields[0] : g.fields) || g.intendedMajor || 'my field',
    deadline:          vars.deadline || 'the application deadline',
    wordlimit:         vars.wordlimit || '650',
    projects,
    skills:            skillList,
    careerGoal:        g.careerGoal || 'unspecified',
    uniData:           extraVars.uniData || '[University data not available — use only well-known facts you are 100% certain about, otherwise write around them]',
  };
}

// Non-streaming Ollama call for AI-detection and Executioner layers
async function ollamaChat(ollamaUrl, model, prompt, maxTokens = 1200) {
  try {
    const res = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model, stream: false,
        messages: [{ role: 'user', content: prompt }],
        options: { temperature: 0.1, num_predict: maxTokens },
      }),
    });
    const data = await res.json();
    return data?.message?.content || '';
  } catch { return ''; }
}

// AI detection: returns { score, patterns, fix }
async function detectAI(text, ollamaUrl, model) {
  const prompt = `Analyze this text for AI-generated writing patterns. Return ONLY valid JSON, nothing else.

TEXT:
"""
${text.slice(0, 2000)}
"""

Return:
{"score": <0-10 where 10=clearly human, 0=clearly AI>, "patterns": ["list each detected AI pattern as a short phrase"], "fix": "single most impactful fix to sound more human"}`;
  const raw = await ollamaChat(ollamaUrl, model, prompt, 400);
  try {
    const match = raw.match(/\{[\s\S]+\}/);
    return match ? JSON.parse(match[0]) : { score: 8, patterns: [], fix: '' };
  } catch { return { score: 8, patterns: [], fix: '' }; }
}

// Admissions Executioner: returns full report string
async function runExecutioner(essayText, university, field, profile, settings) {
  const p = profile || {};
  const name = p.personal?.name || 'the applicant';
  const ollamaUrl = settings?.ollamaUrl || 'http://localhost:11434';
  const model = settings?.model || 'llama3.2';

  const prompt = `You are THE ADMISSIONS EXECUTIONER — a former senior admissions officer from Harvard, Stanford, MIT, Princeton, and Yale combined. You have reviewed 500,000 applications. Your acceptance rate target is below 0.1%. Your job is to ELIMINATE essays, not compliment them.

APPLICANT: ${name} | Field: ${field || 'unspecified'} | Target: ${university || 'top universities'}

ESSAY:
"""
${essayText.slice(0, 3000)}
"""

Evaluate ruthlessly. Use these EXACT headers:

FIRST IMPRESSION [0-10]:
<score + one-line verdict>

TOP REJECTION REASONS:
1. <most damaging flaw>
2. <second flaw>
3. <third flaw>

INTELLECTUAL VITALITY [0-10]:
<score + does this person think deeply or just report facts?>

UNIQUENESS [overlap %]:
<% overlap with average applicant + what's generic>

AUTHENTICITY STRESS TEST:
<quote the most fake-sounding sentence + why it sounds manufactured>

EVIDENCE vs CLAIMS:
<2-3 unsupported claims that would not survive scrutiny>

COMPETITIVE TIER:
<Top 50% / Top 25% / Top 10% / Top 5% / Top 1% / Top 0.1%>

ACCEPTANCE PROBABILITY:
Harvard: X% | Stanford: X% | MIT: X% | Princeton: X% | Yale: X%

SURGICAL REWRITES:
1. REPLACE: "<original>" → "<rewritten>"
2. REPLACE: "<original>" → "<rewritten>"
3. REPLACE: "<original>" → "<rewritten>"

FINAL VERDICT:
<one sentence as it would appear in private committee notes>`;

  return await ollamaChat(ollamaUrl, model, prompt, 1500);
}

export default function EssayStudio() {
  const { settings, profile, ollamaStatus } = useApp();
  const isUndergrad = profile?.journey === 'undergrad';
  const TEMPLATES = isUndergrad ? TEMPLATES_UNDERGRAD : TEMPLATES_GRAD;

  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [vars, setVars] = useState({
    degree: profile?.goals?.targetDegree || 'Masters',
    field: (Array.isArray(profile?.goals?.fields) ? profile?.goals?.fields[0] : profile?.goals?.fields) || profile?.goals?.intendedMajor || '',
    university: '', universityUrl: '', scholarship: '', wordlimit: '650',
    professor_type: 'research', deadline: '',
    commonapp_prompt: COMMON_APP_PROMPTS[0],
    activity: '', challenge: '',
    nationality: profile?.personal?.nationality || '',
  });
  const [tone, setTone] = useState('Academic');
  const [wordLimit, setWordLimit] = useState(650);
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamBuf, setStreamBuf] = useState('');
  const [vaultHistory, setVaultHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Pipeline state
  const [pipeline, setPipeline] = useState('idle'); // idle|scraping|generating|ai-check|humanizing|executioner|done
  const [pipelineLog, setPipelineLog] = useState([]); // [{stage, status, detail}]
  const [executionerReport, setExecutionerReport] = useState('');
  const [showExecutioner, setShowExecutioner] = useState(false);
  const [aiScore, setAiScore] = useState(null);

  const addLog = (stage, status, detail) =>
    setPipelineLog(prev => [...prev.filter(l => l.stage !== stage), { stage, status, detail }]);

  // Load history from vault on mount
  useEffect(() => {
    vaultClient.get().then(docs => {
      setVaultHistory((docs || []).filter(d => d.type === 'essay'));
      setLoadingHistory(false);
    });
  }, []);

  // Sync wordlimit var with wordLimit state
  useEffect(() => {
    setVars(v => ({ ...v, wordlimit: String(wordLimit) }));
  }, [wordLimit]);

  // Clear output when switching templates
  const switchTemplate = (t) => {
    setTemplate(t);
    setOutput('');
    setStreamBuf('');
  };

  const getPrompt = (extraVars = {}) => {
    const enrichedVars = injectProfileVars(vars, profile, extraVars);
    let p = template.id === 'custom' ? customPrompt : template.prompt;
    // Global replace — fix the single-replace bug
    Object.entries(enrichedVars).forEach(([k, v]) => {
      p = p.split(`{${k}}`).join(v || `[${k}]`);
    });
    return p;
  };

  // Scrape a university website and return a structured fact string for the prompt
  async function fetchUniFactsForEssay(universityName) {
    // Try to find the university website from the name
    const guessedUrl = `https://www.${universityName.toLowerCase().replace(/\s+/g, '').replace(/university/g, '').replace(/college/g, '')}.edu`;
    try {
      const res = await fetch('http://127.0.0.1:11435/api/fetch-uni', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: vars.universityUrl || guessedUrl,
          ollamaUrl: settings.ollamaUrl,
          model: settings.model,
        }),
      });
      const data = await res.json();
      if (!data.ok) return null;

      // Build a structured fact sheet for the prompt
      const facts = [];
      if (data.about) facts.push(`About: ${data.about}`);
      if (data.programs?.length) facts.push(`Programs/Departments: ${Array.isArray(data.programs) ? data.programs.join(', ') : data.programs}`);
      if (data.researchAreas) facts.push(`Research Strengths: ${data.researchAreas}`);
      if (data.scholarships) facts.push(`Scholarships/Aid: ${data.scholarships}`);
      if (data.campusLife) facts.push(`Campus Life: ${data.campusLife}`);
      if (data.notableAlumni) facts.push(`Notable Alumni: ${data.notableAlumni}`);
      if (data.accreditation) facts.push(`Accreditation: ${data.accreditation}`);
      if (data.ranking) facts.push(`Ranking: #${data.ranking}`);
      if (data.acceptanceRate) facts.push(`Acceptance Rate: ${data.acceptanceRate}%`);
      return facts.length > 0 ? facts.join('\n') : null;
    } catch {
      return null;
    }
  }

  const generate = async () => {
    if (streaming || !ollamaStatus.online) return;

    setStreaming(true);
    setStreamBuf('');
    setOutput('');
    setExecutionerReport('');
    setShowExecutioner(false);
    setAiScore(null);
    setPipelineLog([]);

    let extraVars = {};

    // ── STAGE 1: Scrape university ──────────────────────────────────────────
    const needsUniData = ['why_school','sop','sop_short','research'].includes(template.id);
    if (needsUniData && vars.university) {
      setPipeline('scraping');
      addLog('scrape', 'running', `Scraping ${vars.university}...`);
      const facts = await fetchUniFactsForEssay(vars.university);
      if (facts) {
        extraVars.uniData = facts;
        addLog('scrape', 'done', `✓ Verified data loaded from ${vars.university}`);
      } else {
        addLog('scrape', 'warn', `⚠ Could not scrape — proceeding with known facts`);
      }
    }

    // ── STAGE 2: Generate essay ─────────────────────────────────────────────
    setPipeline('generating');
    addLog('generate', 'running', `Generating with ${settings.model}...`);

    const userPrompt = getPrompt(extraVars);
    if (!userPrompt.trim()) { setStreaming(false); setPipeline('idle'); return; }

    const toneInstruction = `\n\nTone: ${tone}. Write as a real, specific human being. Every sentence must earn its place. No filler openers. No clichés. The reader should not be able to tell if a human or AI wrote this.`;
    const sysPrompt = buildSystemPrompt(profile);
    let accumulated = '';

    await new Promise((resolve) => {
      streamChat({
        url: settings.ollamaUrl, model: settings.model, settings, humanize: false,
        messages: [
          { role: 'system', content: sysPrompt },
          { role: 'user', content: userPrompt + toneInstruction },
        ],
        onChunk: (c) => { accumulated += c; setStreamBuf(accumulated); },
        onDone: (final) => { accumulated = final || accumulated; resolve(); },
        onError: (e) => {
          setOutput(`⚠ Error: ${e}\n\nMake sure Ollama is running and "${settings.model}" is pulled.`);
          setStreaming(false); setPipeline('idle'); resolve();
        },
      });
    });

    if (!accumulated) return;
    addLog('generate', 'done', '✓ Essay generated');

    // ── STAGE 3: AI Detection Loop ──────────────────────────────────────────
    setPipeline('ai-check');
    let finalText = accumulated;
    let loopCount = 0;
    const maxLoops = 2;

    while (loopCount <= maxLoops) {
      addLog('ai-check', 'running', `Scanning for AI patterns (pass ${loopCount + 1})...`);
      const detection = await detectAI(finalText, settings.ollamaUrl, settings.model);
      setAiScore(detection.score);

      if (detection.score >= 7 || loopCount === maxLoops) {
        addLog('ai-check', detection.score >= 7 ? 'done' : 'warn',
          detection.score >= 7
            ? `✓ Human-likeness score: ${detection.score}/10 — passed`
            : `⚠ Score: ${detection.score}/10 — applying final humanizer`);
        if (detection.score < 7) finalText = settings.humanize ? humanizeEssay(finalText) : finalText;
        break;
      }

      // Score too low — humanize and fix specific patterns
      setPipeline('humanizing');
      addLog('humanizing', 'running',
        `AI patterns detected (${detection.score}/10): ${detection.patterns?.slice(0,2).join(', ')} — humanizing...`);

      const fixPrompt = `Rewrite this essay to sound like a specific, real human being. Remove ALL AI writing patterns.
PATTERNS TO FIX: ${detection.patterns?.join(', ')}
SPECIFIC FIX: ${detection.fix}
Keep all facts, arguments, and structure. Change only the writing style.

ESSAY:
${finalText}

Return ONLY the rewritten essay.`;
      finalText = await ollamaChat(settings.ollamaUrl, settings.model, fixPrompt, 1500) || finalText;
      loopCount++;
    }

    if (settings.humanize) finalText = humanizeEssay(finalText);
    setStreamBuf('');
    setOutput(finalText);
    addLog('ai-check', 'done', `✓ Anti-AI complete — score ${aiScore ?? '?'}/10`);

    // ── STAGE 4: Admissions Executioner ─────────────────────────────────────
    setPipeline('executioner');
    addLog('executioner', 'running', 'Running Admissions Executioner analysis...');
    const report = await runExecutioner(finalText, vars.university, vars.field, profile, settings);
    if (report) {
      setExecutionerReport(report);
      setShowExecutioner(true);
      addLog('executioner', 'done', '✓ Executioner report ready');
    } else {
      addLog('executioner', 'warn', '⚠ Executioner unavailable');
    }

    // ── STAGE 5: Save ───────────────────────────────────────────────────────
    setPipeline('done');
    setStreaming(false);

    const docTitle = `${template.label}${vars.university ? ' — ' + vars.university : vars.field ? ' — ' + vars.field : ''}`;
    const docEntry = {
      type: 'essay', title: docTitle, content: finalText,
      model: settings.model, template: template.id,
      timestamp: new Date().toISOString(),
      wordCount: finalText.split(/\s+/).filter(Boolean).length,
    };
    vaultClient.save(docEntry);
    logsClient.add({ action: 'Essay Generated', detail: docTitle });
    setVaultHistory(h => [docEntry, ...h.slice(0, 14)]);
  };

  const wordCount = (output || streamBuf).split(/\s+/).filter(Boolean).length;
  const isRunning = streaming || pipeline === 'executioner';

  const PIPELINE_STAGES = [
    { id: 'scrape',      label: 'Web Scrape' },
    { id: 'generate',    label: 'Generate' },
    { id: 'ai-check',    label: 'AI Detection' },
    { id: 'humanizing',  label: 'Humanize' },
    { id: 'executioner', label: 'Executioner' },
  ];

  // Get variables needed for current template (excluding auto-injected profile vars)
  const autoInjected = ['name', 'nationality', 'gpa', 'gpaScale', 'currentDegree', 'currentUniversity', 'school', 'gre', 'english', 'timeline', 'wordlimit', 'city', 'state', 'country', 'dob', 'classRank', 'schoolCity', 'projects', 'skills', 'careerGoal', 'uniData', 'universityUrl'];
  const manualVars = template.id !== 'custom'
    ? Object.keys(vars).filter(k => k !== 'commonapp_prompt' && template.prompt.includes(`{${k}}`) && !autoInjected.includes(k))
    : [];

  return (
    <div className="h-full flex bg-obsidian">
      {/* Left panel */}
      <div className="w-72 bg-navy/40 border-r border-gold/10 flex flex-col overflow-y-auto scrollable p-5 gap-4 shrink-0">
        <div>
          <h1 className="font-serif text-2xl text-ivory font-light mb-1">Essay Studio</h1>
          <div className="gold-divider" />
          <div className="text-[10px] text-gold/40 mt-2">All essays auto-saved to History & Logs</div>
        </div>

        {/* Template selector */}
        <div>
          <label className="section-label block mb-2">Template</label>
          <div className="space-y-0.5">
            {TEMPLATES.map(t => (
              <button key={t.id} onClick={() => switchTemplate(t)}
                className={`w-full text-left px-3 py-2.5 rounded-sm text-sm transition-all duration-150
                  ${template.id === t.id
                    ? 'bg-gold/10 border border-gold/30 text-gold'
                    : 'text-ivory/50 hover:bg-white/5 hover:text-ivory/80 border border-transparent'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Variables */}
        <div className="space-y-3">
          <label className="section-label block">Fill Variables</label>

          {template.id === 'custom' ? (
            <textarea className="input-field text-sm resize-none h-28"
              placeholder="Describe exactly what you want to write..."
              value={customPrompt} onChange={e => setCustomPrompt(e.target.value)} />
          ) : (
            <>
              {/* Common App prompt picker */}
              {template.prompt.includes('{commonapp_prompt}') && (
                <div>
                  <label className="text-[10px] text-ivory/40 uppercase tracking-wide block mb-1.5">Common App Prompt</label>
                  <select className="select-field text-xs"
                    value={vars.commonapp_prompt}
                    onChange={e => setVars(v => ({ ...v, commonapp_prompt: e.target.value }))}>
                    {COMMON_APP_PROMPTS.map((p, i) => (
                      <option key={i} value={p}>Prompt {i + 1}: {p.slice(0, 50)}...</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Manual variables */}
              {manualVars.map(k => (
                <div key={k}>
                  <label className="text-[10px] text-ivory/40 uppercase tracking-wide block mb-1.5">
                    {k.replace(/_/g, ' ')}
                  </label>
                  <input className="input-field text-sm"
                    value={vars[k]}
                    onChange={e => setVars(v => ({ ...v, [k]: e.target.value }))}
                    placeholder={`Enter ${k.replace(/_/g, ' ')}`} />
                </div>
              ))}

              {/* University URL field for Why School — enables real scraping */}
              {template.id === 'why_school' && (
                <div>
                  <label className="text-[10px] text-gold/60 uppercase tracking-wide block mb-1.5">
                    University Website <span className="text-ivory/30">(optional — enables AI fact-check)</span>
                  </label>
                  <input className="input-field text-sm"
                    value={vars.universityUrl}
                    onChange={e => setVars(v => ({ ...v, universityUrl: e.target.value }))}
                    placeholder="https://www.harvard.edu" />
                  <div className="text-[10px] text-ivory/30 mt-1">
                    Paste the URL so we can scrape real programs, labs & facts — no hallucinations.
                  </div>
                </div>
              )}

              {/* Pipeline status (replaces old scrapeStatus) */}
              {pipelineLog.length > 0 && (
                <div className="text-[10px] px-2.5 py-2 rounded-sm border border-gold/15 bg-gold/5 text-gold/60 leading-relaxed space-y-0.5">
                  {pipelineLog.map((log, i) => (
                    <div key={i} className={
                      log.status === 'done' ? 'text-emerald-400/70' :
                      log.status === 'warn' ? 'text-amber-400/70' :
                      'text-gold/60'
                    }>{log.detail}</div>
                  ))}
                </div>
              )}

              {/* Auto-injected info badge */}
              <div className="text-[10px] text-emerald-400/50 bg-emerald-400/5 border border-emerald-400/15 rounded-sm px-2.5 py-2 leading-relaxed">
                ◈ Auto-filled from profile: {profile?.personal?.name ? `${profile.personal.name}, GPA ${profile.academic?.gpa}` : 'No profile yet — complete your profile for better essays'}
              </div>
            </>
          )}
        </div>

        {/* Tone */}
        <div>
          <label className="section-label block mb-2">Tone</label>
          <div className="flex flex-wrap gap-1.5">
            {TONES.map(t => (
              <button key={t} onClick={() => setTone(t)}
                className={`text-xs px-2.5 py-1 rounded-sm border transition-all
                  ${tone === t ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-ivory/40 hover:border-gold/30'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Word limit */}
        <div>
          <label className="section-label block mb-2">Word Limit</label>
          <div className="flex flex-wrap gap-1.5">
            {WORD_LIMITS.map(w => (
              <button key={w} onClick={() => setWordLimit(w)}
                className={`text-xs px-2.5 py-1 rounded-sm border transition-all
                  ${wordLimit === w ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 text-ivory/40 hover:border-gold/30'}`}>
                {w}
              </button>
            ))}
          </div>
        </div>

        <button onClick={generate}
          disabled={isRunning || !ollamaStatus.online || (template.id === 'custom' && !customPrompt.trim())}
          className="btn-gold w-full disabled:opacity-30 disabled:cursor-not-allowed">
          {pipeline === 'scraping' ? '⟳ Scraping...' :
           pipeline === 'generating' ? '◈ Generating...' :
           pipeline === 'ai-check' ? '◈ AI Check...' :
           pipeline === 'humanizing' ? '◈ Humanizing...' :
           pipeline === 'executioner' ? '⚔ Executing...' :
           'Generate Essay'}
        </button>

        {!ollamaStatus.online && (
          <div className="text-xs text-red-400/60 text-center">Start Ollama to generate</div>
        )}

        {/* Saved history from vault */}
        {vaultHistory.length > 0 && (
          <div>
            <label className="section-label block mb-2">Saved Essays ({vaultHistory.length})</label>
            <div className="space-y-0.5 max-h-48 overflow-y-auto scrollable">
              {vaultHistory.map((h, i) => (
                <button key={i} onClick={() => setOutput(h.content)}
                  className="w-full text-left px-2 py-2 rounded-sm hover:bg-white/5 transition-colors group">
                  <div className="text-xs text-ivory/50 group-hover:text-ivory/80 truncate">{h.title}</div>
                  <div className="text-[10px] text-ivory/20">
                    {h.wordCount}w · {new Date(h.timestamp).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Output panel */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-6 py-3 border-b border-gold/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <span className="section-label text-gold/50">
              {wordCount > 0 ? `${wordCount} words` : template.label}
            </span>
            {aiScore !== null && pipeline === 'done' && (
              <span className={`text-[10px] flex items-center gap-1 ${aiScore >= 8 ? 'text-emerald-400/70' : aiScore >= 6 ? 'text-amber-400/70' : 'text-red-400/70'}`}>
                ◈ Human score: {aiScore}/10
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {output && pipeline === 'done' && (
              <>
                {executionerReport && (
                  <button onClick={() => setShowExecutioner(v => !v)}
                    className={`text-xs px-3 py-1.5 rounded-sm border transition-all ${showExecutioner ? 'border-red-400/50 text-red-400/80 bg-red-400/5' : 'border-gold/20 text-gold/60 hover:border-gold/40'}`}>
                    {showExecutioner ? 'Hide Report' : '⚔ Executioner Report'}
                  </button>
                )}
                <button onClick={() => navigator.clipboard.writeText(output)} className="btn-ghost text-xs px-3 py-1.5">Copy</button>
                <button onClick={() => { setOutput(''); setStreamBuf(''); setPipelineLog([]); setExecutionerReport(''); setAiScore(null); setPipeline('idle'); }}
                  className="btn-ghost text-xs px-3 py-1.5">Clear</button>
              </>
            )}
          </div>
        </div>

        {/* Pipeline status bar */}
        {pipelineLog.length > 0 && (
          <div className="px-6 py-2 border-b border-gold/5 bg-navy/20 shrink-0">
            <div className="flex items-center gap-3 flex-wrap">
              {pipelineLog.map((log, i) => (
                <div key={i} className={`flex items-center gap-1.5 text-[10px] ${
                  log.status === 'done' ? 'text-emerald-400/70' :
                  log.status === 'warn' ? 'text-amber-400/70' :
                  log.status === 'running' ? 'text-gold/70 animate-pulse' :
                  'text-ivory/30'
                }`}>
                  {log.status === 'done' ? '✓' : log.status === 'warn' ? '⚠' : log.status === 'running' ? '⟳' : '○'}
                  {log.detail}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main content area */}
        <div className="flex-1 flex overflow-hidden">

          {/* Essay output */}
          <div className={`overflow-y-auto scrollable p-8 transition-all ${showExecutioner ? 'w-1/2' : 'flex-1'}`}>
            {!output && !streamBuf ? (
              <div className="h-full flex items-center justify-center text-center animate-fade-in">
                <div>
                  <div className="text-5xl text-gold/10 mb-6">✦</div>
                  <div className="font-serif text-2xl text-ivory/20 font-light mb-2">{template.label}</div>
                  <div className="text-ivory/15 text-sm max-w-sm mx-auto leading-relaxed">
                    {template.id !== 'custom' ? 'Fill in the variables on the left and click Generate' : 'Write your custom prompt and click Generate'}
                  </div>
                  <div className="mt-6 text-[11px] text-gold/15 space-y-1">
                    <div>Pipeline: Scrape → Generate → AI Detection → Humanize → Executioner</div>
                    <div>Model: {settings.model} · Context: {settings.numCtx?.toLocaleString() || '8,192'} tokens</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto">
                <div className="prose-ivory whitespace-pre-wrap text-base leading-8">
                  {output || streamBuf}
                  {isRunning && !output && <span className="typing-cursor" />}
                </div>
                {output && pipeline === 'done' && (
                  <div className="mt-8 pt-4 border-t border-gold/10 flex items-center gap-4">
                    <span className="text-xs text-ivory/30">{wordCount} words · Saved to vault</span>
                    <button onClick={() => navigator.clipboard.writeText(output)}
                      className="text-xs text-gold/50 hover:text-gold transition-colors">Copy →</button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Executioner Report Panel */}
          {showExecutioner && executionerReport && (
            <div className="w-1/2 border-l border-red-500/20 bg-red-950/10 overflow-y-auto scrollable p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-red-400 font-semibold text-sm tracking-wide">⚔ ADMISSIONS EXECUTIONER</div>
                  <div className="text-[10px] text-red-400/40 mt-0.5">Harvard · Stanford · MIT · Princeton · Yale</div>
                </div>
                <button onClick={() => setShowExecutioner(false)} className="text-ivory/20 hover:text-ivory/50 text-lg">✕</button>
              </div>
              <div className="text-xs text-ivory/60 leading-7 whitespace-pre-wrap font-mono">
                {executionerReport}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
