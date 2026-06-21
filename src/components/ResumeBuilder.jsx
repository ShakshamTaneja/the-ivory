import React, { useState } from 'react';
import { useApp } from '../App';
import { saveProfile } from '../utils/profileMemory';
import { streamChat } from '../utils/ollamaClient';
import { buildSystemPrompt } from '../utils/profileMemory';
import { humanizeDocument } from '../utils/humanizer';

export default function ResumeBuilder() {
  const { settings, profile, refreshProfile, ollamaStatus } = useApp();
  const [tab, setTab] = useState('upload');
  const [uploadStatus, setUploadStatus] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [generatedResume, setGeneratedResume] = useState('');
  const [resumeType, setResumeType] = useState('academic');
  const [streaming, setStreaming] = useState(false);
  const [streamBuf, setStreamBuf] = useState('');

  const handleFileUpload = async () => {
    const { pickFile, extractText } = await import('../utils/fileExtractor');
    const file = await pickFile();
    if (!file) return;
    const name = typeof file === 'string' ? file.split('/').pop() : file.name;
    setUploadStatus(`Reading ${name}...`);
    const result = await extractText(file);
    if (result.error) { setUploadStatus(`Error: ${result.error}`); return; }
    if (!result.text || result.text.length < 50) {
      setUploadStatus(`⚠ Extracted only ${result.text?.length || 0} chars. The PDF may be image-based (scanned). Try a text PDF.`);
      return;
    }
    setExtractedText(result.text);
    setUploadStatus(`✓ Extracted ${result.text.split(/\s+/).filter(Boolean).length} words from ${result.type?.toUpperCase() || 'file'} ${result.pages ? `(${result.pages} pages)` : ''}`);
    await saveProfile({ rawText: result.text });
    await refreshProfile();
    import('../utils/dataClient').then(({ logsClient }) => logsClient.add({ action: 'Resume Uploaded', detail: `${result.type} · ${result.pages || '?'} pages · ${name}` }));
  };

  const handleUrlScrape = async () => {
    if (!urlInput.trim()) return;
    setUploadStatus('Scraping URL...');
    const ipc = window.ivory;
    if (ipc) {
      const result = await ipc.url.scrape(urlInput);
      if (result.error) { setUploadStatus(`Error: ${result.error}`); return; }
      setExtractedText(result.text);
      setUploadStatus(`✓ Extracted content from URL (${result.text.split(/\s+/).length} words)`);
      await saveProfile({ rawText: result.text });
      await refreshProfile();
    } else {
      setUploadStatus('URL scraping requires the desktop app.');
    }
  };

  const generateResume = () => {
    if (streaming) return;
    const source = extractedText || profile?.rawText || '';
    const p = profile || {};
    const a = p.academic || {};
    const g = p.goals || {};
    const per = p.personal || {};
    const exp = p.experience || {};

    setStreaming(true);
    setStreamBuf('');
    setGeneratedResume('');

    const typeInstructions = {
      academic: `Format: Academic CV.
Sections in this order: EDUCATION → RESEARCH EXPERIENCE → PROJECTS → PUBLICATIONS & PRESENTATIONS (if any) → SKILLS & TECHNOLOGIES → AWARDS & HONORS → EXTRACURRICULARS.
Each experience bullet: start with a strong action verb, include a measurable outcome, and be specific (no vague "contributed to team"). Max 2 bullets per role.`,
      professional: `Format: Professional Resume (1 page target).
Sections in this order: PROFESSIONAL SUMMARY (3 lines max, no "passionate about" language) → EXPERIENCE (reverse chron, 2-3 bullets each, quantified results) → EDUCATION → SKILLS.
Every bullet follows: [Action Verb] + [What you did] + [Result/Impact]. Ban: "responsible for", "helped with", "worked on".`,
      ats: `Format: ATS-Optimized Resume.
Use standard headers only (Experience, Education, Skills, Projects). No tables, no columns, no special characters. Plain text.
Pack relevant keywords naturally. Include full spellings before abbreviations: "Machine Learning (ML)".
Every bullet starts with a past-tense action verb and ends with a measurable result.`,
    };

    const profileContext = [
      per.name ? `Name: ${per.name}` : '',
      per.email ? `Email: ${per.email}` : '',
      per.nationality ? `Nationality: ${per.nationality}` : '',
      a.gpa ? `GPA: ${a.gpa}/${a.gpaScale || '4.0'}` : '',
      (a.degree || a.grade) ? `Degree: ${a.degree || a.grade}` : '',
      (a.university || a.school) ? `Institution: ${a.university || a.school}` : '',
      g.careerGoal ? `Career Goal: ${g.careerGoal}` : '',
      Array.isArray(p.skills) && p.skills.length ? `Skills: ${p.skills.join(', ')}` : '',
      exp.internships?.length ? `Internships: ${exp.internships.map(i => `${i.title} at ${i.company} (${i.duration})`).join('; ')}` : '',
      exp.projects?.length ? `Projects: ${exp.projects.map(pr => `${pr.name}: ${pr.description?.slice(0,100)}`).join('; ')}` : '',
      exp.research?.length ? `Research: ${exp.research.map(r => `${r.title} at ${r.lab || r.org}`).join('; ')}` : '',
    ].filter(Boolean).join('\n');

    const prompt = `You are an elite resume writer who has helped students get into Harvard, Stanford, MIT, and land jobs at Google, McKinsey, and Goldman Sachs.

Create a COMPLETE, ELITE-LEVEL ${resumeType.toUpperCase()} resume/CV for this applicant.

${typeInstructions[resumeType]}

APPLICANT PROFILE:
${profileContext}

${source ? `UPLOADED RESUME CONTENT (use this as the primary source — extract and reformat all details):
${source.slice(0, 5000)}` : ''}

QUALITY RULES — NON-NEGOTIABLE:
• Every bullet point must be specific and quantified where possible: "Built X that achieved Y" not "Worked on project"
• ZERO generic filler: no "team player", "fast learner", "passionate about", "results-driven"
• Use strong action verbs: Architected, Engineered, Spearheaded, Reverse-engineered, Automated, Deployed
• If a quantified result isn't known, use scope instead: "for 50,000 users", "across 3 departments", "reducing X by eliminating Y"
• The professional summary (if included) must answer: "Why should I interview this person in the next 30 seconds?"
• Do NOT invent companies, degrees, awards, or experiences not in the source data
• Format cleanly with consistent spacing — this should look like it came from a top consulting firm

Output the complete resume in plain text with clear section headers.`;

    let accum = '';
    streamChat({
      url: settings.ollamaUrl, model: settings.model, humanize: false,
      messages: [
        { role: 'system', content: buildSystemPrompt(profile) },
        { role: 'user', content: prompt },
      ],
      onChunk: c => { accum += c; setStreamBuf(accum); },
      onDone: (final) => {
        const result = final || accum;
        setGeneratedResume(result);
        setStreamBuf('');
        setStreaming(false);
        if (window.ivory) window.ivory.logs.add({ action: 'Resume Generated', detail: resumeType });
      },
      onError: e => { setGeneratedResume(`Error: ${e}`); setStreaming(false); },
    });
  };

  const copyResume = () => navigator.clipboard.writeText(generatedResume);

  return (
    <div className="h-full flex bg-obsidian">
      {/* Controls */}
      <div className="w-72 bg-navy/40 border-r border-gold/10 flex flex-col shrink-0 p-5 gap-5 overflow-y-auto scrollable">
        <div>
          <h1 className="font-serif text-2xl text-ivory font-light mb-1">Resume Builder</h1>
          <div className="gold-divider" />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-obsidian rounded-sm p-1">
          {[['upload', 'Upload'], ['url', 'From URL'], ['generate', 'Generate']].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex-1 py-1.5 text-xs rounded-sm transition-all ${tab === id ? 'bg-gold text-obsidian font-semibold' : 'text-ivory/40 hover:text-ivory/70'}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'upload' && (
          <div className="space-y-4">
            <div className="card border-dashed cursor-pointer hover:border-gold/40 text-center py-8" onClick={handleFileUpload}>
              <div className="text-3xl text-gold/30 mb-3">▣</div>
              <div className="text-sm text-ivory/50">Click to upload resume</div>
              <div className="text-xs text-ivory/25 mt-1">PDF, DOCX, or TXT</div>
            </div>
            {uploadStatus && <div className={`text-xs ${uploadStatus.startsWith('✓') ? 'text-emerald-400' : uploadStatus.startsWith('Error') ? 'text-red-400' : 'text-ivory/40'}`}>{uploadStatus}</div>}
            {profile?.rawText && (
              <div className="card border-emerald-400/20 bg-emerald-400/5">
                <div className="text-xs text-emerald-400/80">✓ Resume data stored in profile</div>
                <div className="text-[10px] text-ivory/30 mt-1">{profile.rawText.split(/\s+/).length} words extracted</div>
              </div>
            )}
          </div>
        )}

        {tab === 'url' && (
          <div className="space-y-4">
            <div>
              <label className="section-label block mb-2">LinkedIn / Portfolio URL</label>
              <input className="input-field text-sm" placeholder="https://linkedin.com/in/..." value={urlInput} onChange={e => setUrlInput(e.target.value)} />
            </div>
            <button onClick={handleUrlScrape} disabled={!urlInput.trim()} className="btn-gold w-full disabled:opacity-30">Extract from URL</button>
            {uploadStatus && <div className={`text-xs ${uploadStatus.startsWith('✓') ? 'text-emerald-400' : uploadStatus.startsWith('Error') ? 'text-red-400' : 'text-ivory/40'}`}>{uploadStatus}</div>}
          </div>
        )}

        {tab === 'generate' && (
          <div className="space-y-4">
            <div>
              <label className="section-label block mb-2">Resume Type</label>
              <div className="space-y-2">
                {[['academic', 'Academic CV', 'For PhD/research applications'], ['professional', 'Professional Resume', 'For industry/MBA applications'], ['ats', 'ATS-Optimized', 'For online application portals']].map(([id, label, desc]) => (
                  <button key={id} onClick={() => setResumeType(id)}
                    className={`w-full text-left px-3 py-2.5 rounded-sm border transition-all ${resumeType === id ? 'border-gold/50 bg-gold/8 text-gold' : 'border-white/10 text-ivory/50 hover:border-gold/20'}`}>
                    <div className="text-sm font-medium">{label}</div>
                    <div className="text-xs opacity-60 mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="text-xs text-ivory/30 leading-relaxed">
              Using: {profile?.rawText ? 'uploaded resume data' : 'profile data only'}
              {!profile?.rawText && ' — upload resume for better results'}
            </div>
            <button onClick={generateResume} disabled={streaming || !ollamaStatus.online} className="btn-gold w-full disabled:opacity-30">
              {streaming ? 'Generating...' : 'Generate Resume'}
            </button>
            {!ollamaStatus.online && <div className="text-xs text-red-400/60 text-center">Start Ollama to generate</div>}
          </div>
        )}

        {extractedText && (
          <div>
            <div className="section-label mb-2">Extracted Preview</div>
            <div className="text-xs text-ivory/30 bg-obsidian/50 p-3 rounded-sm max-h-40 overflow-y-auto scrollable font-mono leading-relaxed">
              {extractedText.slice(0, 800)}...
            </div>
          </div>
        )}
      </div>

      {/* Output */}
      <div className="flex-1 flex flex-col">
        <div className="px-6 py-4 border-b border-gold/10 flex items-center justify-between shrink-0">
          <div className="section-label text-gold/50">
            {generatedResume && `${generatedResume.split(/\s+/).length} words generated`}
          </div>
          <div className="flex gap-2">
            {generatedResume && (
              <>
                <button onClick={copyResume} className="btn-ghost text-xs px-3 py-1.5">Copy</button>
                <button onClick={() => { setGeneratedResume(''); setStreamBuf(''); }} className="btn-ghost text-xs px-3 py-1.5">Clear</button>
              </>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto scrollable p-8">
          {!generatedResume && !streamBuf ? (
            <div className="h-full flex items-center justify-center text-center">
              <div>
                <div className="text-5xl text-gold/10 mb-4">▣</div>
                <div className="font-serif text-xl text-ivory/20 font-light mb-2">Upload your resume or generate one</div>
                <p className="text-ivory/15 text-sm max-w-sm mx-auto">Upload a PDF/DOCX to extract your data, or go straight to Generate to create a resume from your profile.</p>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              <div className="prose-ivory whitespace-pre-wrap text-sm leading-8 font-mono">
                {generatedResume || streamBuf}
                {streaming && <span className="typing-cursor" />}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
