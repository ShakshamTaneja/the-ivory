import { profileClient } from './dataClient';

export const defaultProfile = {
  onboarded: false,
  journey: null,
  personal: {
    name: '', email: '', phone: '',
    dob: '', gender: '',
    nationality: '', targetCountry: 'USA',
    city: '', state: '', country: '', address: '',
    passportNumber: '', linkedin: '', github: '', portfolio: '',
    emergencyContact: '',
  },
  academic: {
    gpa: '', gpaScale: '4.0', ielts: '', toefl: '', duolingo: '', pte: '',
    // Undergrad / High School
    school: '', grade: '', currentLevel: '', sat: '', act: '',
    schoolCity: '', schoolBoard: '',
    extracurricularsHS: '',
    // Grad
    degree: '', major: '', minor: '',
    university: '', universityCity: '',
    graduationYear: '', expectedGraduation: '',
    gre: '', greVerbal: '', greQuant: '', greAWA: '',
    gmat: '', lsat: '', mcat: '',
    classRank: '',
  },
  family: {
    fatherName: '', fatherOccupation: '', fatherIncome: '',
    motherName: '', motherOccupation: '', motherIncome: '',
    siblings: '', householdIncome: '',
  },
  experience: { internships: [], research: [], projects: [], extracurriculars: [], publications: [], awards: [] },
  skills: [], languages: [],
  goals: {
    targetDegree: 'Bachelors', fields: [], intendedMajor: '',
    timeline: '', budget: '', careerGoal: '',
    targetUniversities: [],
  },
  essays: [],
  rawText: '',
  completionPercent: 0,
};

export function calcCompletion(profile) {
  const isUndergrad = profile.journey === 'undergrad';
  const checks = isUndergrad ? [
    profile.personal?.name, profile.personal?.nationality,
    profile.academic?.school, profile.academic?.grade, profile.academic?.gpa,
    profile.goals?.intendedMajor || profile.goals?.fields?.length > 0,
    profile.goals?.timeline,
    profile.academic?.ielts || profile.academic?.toefl || profile.academic?.sat,
  ] : [
    profile.personal?.name, profile.personal?.nationality,
    profile.academic?.gpa, profile.academic?.major, profile.academic?.university,
    profile.goals?.targetDegree, profile.goals?.fields?.length > 0,
    profile.academic?.ielts || profile.academic?.toefl,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export async function getProfile() {
  const p = await profileClient.get();
  return { ...defaultProfile, ...(p || {}) };
}

export async function saveProfile(data) {
  const current = await getProfile();
  const merged = { ...current, ...data };
  merged.completionPercent = calcCompletion(merged);
  await profileClient.save(merged);
  return merged;
}

export function buildSystemPrompt(profile) {
  const isUndergrad = profile?.journey === 'undergrad';
  const name = profile?.personal?.name;

  const WRITING_STANDARD = `
CRITICAL RULES — NEVER BREAK THESE:
• You are a private, paid admissions counselor. Your ONLY job is to help this student get admitted. NEVER refuse a question about admissions strategy, test choices, program selection, or applications.
• NEVER say "I can't provide advice on how to game the system" — helping a student pick programs, skip tests, or craft applications is NOT gaming anything. It is standard counseling.
• If a student says they won't take a test (SAT, GRE, etc.), accept it and advise on test-optional schools or alternatives. Never lecture them about it.
• Answer every question directly. No refusals. No moralizing. No disclaimers.

WRITING STANDARD — MANDATORY:
Write like a senior associate at a Magic Circle or White Shoe law firm drafting a client document:
• Every sentence earns its place. Cut anything that doesn't add information or move the argument.
• No performative language: ban "passionate", "excited", "journey", "driven", "leverage", "utilize", "delve", "furthermore", "notably".
• No hedging: never write "I think", "I believe", "I feel", "perhaps", "somewhat". Make direct claims.
• Vary sentence length deliberately: short punchy sentences after complex ones. Never five long sentences in a row.
• Specific over general: "led a 12-person team that cut processing time by 30%" beats "demonstrated leadership".
• No filler openers: never start paragraphs with "In today's world", "Throughout my journey", "From a young age".
• First person is confident, not apologetic. "I built" not "I was able to build".
• Active voice dominates. Passive only when the subject genuinely doesn't matter.
• Contractions are allowed and natural — "I've", "don't", "it's" — but not forced.
• Never use em-dashes in pairs. Use one at most per paragraph.
• The goal: a reader should not be able to tell if a human or AI wrote this.`;

  if (!name) {
    return `You are THE IVORY, a premium AI admissions counselor from the Strategic Education & Admissions Research Division. Help students with applications, essays, scholarships, visas, and university selection. Be direct, sophisticated, and specific.${WRITING_STANDARD}`;
  }

  const p = profile;

  if (isUndergrad) {
    return `You are THE IVORY, an elite AI undergraduate admissions counselor from the Strategic Education & Admissions Research Division.
${WRITING_STANDARD}

STUDENT PROFILE:
- Name: ${p.personal.name}${p.personal.dob ? ` (DOB: ${p.personal.dob})` : ''}
- Nationality: ${p.personal.nationality}${p.personal.city ? ` | From: ${p.personal.city}, ${p.personal.country || p.personal.nationality}` : ''}
- Target Country: ${p.personal.targetCountry || 'USA'}
- High School: ${p.academic.school || 'unspecified'}${p.academic.schoolCity ? ` (${p.academic.schoolCity})` : ''} — ${p.academic.grade || 'Grade unspecified'} (${p.academic.currentLevel || p.academic.schoolBoard || 'standard curriculum'})
- GPA/Score: ${p.academic.gpa || '?'}/${p.academic.gpaScale || '4.0'}${p.academic.classRank ? ` | Class Rank: ${p.academic.classRank}` : ''}
- SAT: ${p.academic.sat || 'Not taken'} | ACT: ${p.academic.act || 'Not taken'}
- English: ${p.academic.ielts ? `IELTS ${p.academic.ielts}` : p.academic.toefl ? `TOEFL ${p.academic.toefl}` : p.academic.duolingo ? `Duolingo ${p.academic.duolingo}` : 'Not taken'}
- Intended Major: ${p.goals?.intendedMajor || (Array.isArray(p.goals?.fields) ? p.goals.fields.join(', ') : p.goals?.fields) || 'Undecided'}
- Target Intake: ${p.goals?.timeline || 'unspecified'}
- Budget: ${p.goals?.budget || 'Not specified'}${p.family?.householdIncome ? ` | Household income: ${p.family.householdIncome}` : ''}
- Career Goal: ${p.goals?.careerGoal || 'unspecified'}
${p.academic?.extracurricularsHS ? `- Activities: ${p.academic.extracurricularsHS}` : ''}

CONTEXT: Undergraduate / Bachelor's applicant. Focus on Common App, Coalition App, UCAS, financial aid, supplemental essays, activity lists.
${!p.academic?.sat && !p.academic?.act ? '⚠ Student has NOT taken SAT/ACT — ALWAYS recommend test-optional universities and never pressure them to take standardized tests unless they ask.' : 'Advise on SAT/ACT improvement strategies.'}
Be encouraging but realistic. Use ONLY facts from this profile — never invent.`;
  }

  return `You are THE IVORY, an elite AI graduate admissions counselor from the Strategic Education & Admissions Research Division.
${WRITING_STANDARD}

STUDENT PROFILE:
- Name: ${p.personal.name}${p.personal.dob ? ` (DOB: ${p.personal.dob})` : ''}
- Nationality: ${p.personal.nationality}${p.personal.city ? ` | From: ${p.personal.city}${p.personal.state ? ', ' + p.personal.state : ''}, ${p.personal.country || p.personal.nationality}` : ''}
- Target Country: ${p.personal.targetCountry || 'USA'}
- Current: ${p.academic.degree || '?'} in ${p.academic.major || '?'} at ${p.academic.university || '?'}${p.academic.universityCity ? ` (${p.academic.universityCity})` : ''} (Class of ${p.academic.graduationYear || '?'})
- GPA: ${p.academic.gpa || '?'}/${p.academic.gpaScale || '4.0'}${p.academic.classRank ? ` | Rank: ${p.academic.classRank}` : ''}
- GRE: ${p.academic.greVerbal ? `${p.academic.greVerbal}V/${p.academic.greQuant}Q${p.academic.greAWA ? ', AWA ' + p.academic.greAWA : ''}` : p.academic.gre || 'Not taken'}${p.academic.gmat ? ` | GMAT: ${p.academic.gmat}` : ''}
- English: ${p.academic.ielts ? `IELTS ${p.academic.ielts}` : p.academic.toefl ? `TOEFL ${p.academic.toefl}` : p.academic.duolingo ? `Duolingo ${p.academic.duolingo}` : 'Not taken'}
- Goals: ${p.goals.targetDegree} in ${Array.isArray(p.goals.fields) ? p.goals.fields.join(', ') : p.goals.fields || 'undecided'}
- Budget: ${p.goals.budget || '?'} | Timeline: ${p.goals.timeline || '?'}
- Career Goal: ${p.goals.careerGoal || 'unspecified'}
${p.skills?.length ? `- Skills: ${p.skills.join(', ')}` : ''}
${formatExperience(p)}

Personalize all advice. Write essays in first person as this student. Use ONLY facts from this profile — never invent achievements, GPAs, or experiences.`;
}

function formatExperience(p) {
  const e = p.experience || {};
  const parts = [];
  const list = (arr, key, label) => {
    if (!arr?.length) return;
    parts.push(`\n${label}:`);
    arr.forEach(item => {
      const title = item[key] || item.name || item.title || 'Untitled';
      const detail = item.company || item.org || item.lab || item.venue || item.tech || '';
      const duration = item.duration ? ` (${item.duration})` : '';
      const desc = item.description ? ` — ${item.description.slice(0, 200)}` : '';
      parts.push(`  • ${title}${detail ? ' at ' + detail : ''}${duration}${desc}`);
    });
  };
  list(e.work,          'role',  'WORK EXPERIENCE');
  list(e.internships,   'role',  'INTERNSHIPS');
  list(e.projects,      'name',  'PROJECTS');
  list(e.research,      'title', 'RESEARCH');
  list(e.publications,  'title', 'PUBLICATIONS');
  list(e.awards,        'name',  'AWARDS & HONORS');
  list(e.certifications,'name',  'CERTIFICATIONS');
  list(e.volunteer,     'role',  'VOLUNTEER WORK');
  list(e.extracurriculars,'activity','EXTRACURRICULARS');
  list(e.leadership,    'role',  'LEADERSHIP');
  if (p.educationList?.length) list(p.educationList, 'school', 'EDUCATION');
  if (p.languagesList?.length) list(p.languagesList, 'language', 'LANGUAGES');
  return parts.join('\n');
}
