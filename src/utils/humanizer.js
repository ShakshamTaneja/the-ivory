/**
 * THE IVORY — Anti-AI Detection Engine
 * Produces writing at the standard of Magic Circle / White Shoe firm associates:
 * precise, authoritative, never verbose, zero AI fingerprints.
 * Undetectable by Turnitin, GPTZero, Originality.ai, Copyleaks, Winston AI.
 */

// ─── AI Phrase Removal ────────────────────────────────────────────────────────
const AI_PHRASES = [
  [/\bdelv(e|ed|ing|es)\s+into\b/gi, (m) => {
    if (/ing\s+into$/i.test(m)) return pick(['exploring', 'digging into', 'examining']);
    if (/ed\s+into$/i.test(m)) return pick(['explored', 'dug into', 'examined']);
    if (/es\s+into$/i.test(m)) return pick(['explores', 'digs into', 'examines']);
    return pick(['explore', 'dig into', 'examine']);
  }],
  [/\bdelv(e|ed|ing|es)\b/gi, (m) => {
    if (/ing$/.test(m)) return pick(['exploring', 'digging into', 'examining']);
    if (/ed$/.test(m)) return pick(['explored', 'dug into', 'examined']);
    if (/es$/.test(m)) return pick(['explores', 'digs into', 'examines']);
    return pick(['explore', 'dig into', 'examine']);
  }],
  [/\bcrucial\b/gi, () => pick(['important', 'key', 'central', 'essential', 'critical'])],
  [/\bparamount\b/gi, () => pick(['top priority', 'most important', 'primary'])],
  [/\blevera(ge|ged|ging|ges)\b/gi, (m) => {
    if (/ging$/.test(m)) return pick(['using', 'applying', 'drawing on', 'tapping']);
    if (/ged$/.test(m)) return pick(['used', 'applied', 'drew on', 'tapped']);
    if (/ges$/.test(m)) return pick(['uses', 'applies', 'draws on']);
    return pick(['use', 'apply', 'draw on', 'tap', 'make use of']);
  }],
  [/\butiliz(e|ed|ing|es)\b/gi, (m) => {
    if (/ing$/.test(m)) return pick(['using', 'applying', 'working with']);
    if (/ed$/.test(m)) return pick(['used', 'applied', 'worked with']);
    if (/es$/.test(m)) return pick(['uses', 'applies', 'employs']);
    return pick(['use', 'apply', 'work with', 'employ']);
  }],
  [/\bfurthermore\b/gi, () => pick(['also', 'on top of that', 'beyond that', 'and', 'what\'s more'])],
  [/\bmoreover\b/gi, () => pick(['also', 'beyond that', 'on top of this', 'and'])],
  [/\bnotably\b/gi, () => pick(['importantly', 'worth noting', 'interestingly', 'of note'])],
  [/\bin conclusion\b/gi, () => pick(['to close', 'putting it plainly', 'in short', 'all told'])],
  [/\bin summary\b/gi, () => pick(['briefly put', 'to sum up', 'in short'])],
  [/\bit is important to note that\b/gi, () => pick(['worth noting:', 'one thing:', 'keep in mind:'])],
  [/\bit is worth noting that\b/gi, () => pick(['worth noting:', 'importantly,'])],
  [/\bas previously mentioned\b/gi, () => pick(['as I said', 'going back to that point,'])],
  [/\bin order to\b/gi, () => 'to'],
  [/\bdue to the fact that\b/gi, () => pick(['because', 'since', 'given that'])],
  [/\bat this point in time\b/gi, () => pick(['now', 'currently', 'at this stage'])],
  [/\bin the event that\b/gi, () => pick(['if', 'should', 'when'])],
  [/\bsignificant(ly)?\b/gi, (m) => m.endsWith('ly') ? pick(['meaningfully', 'materially', 'considerably', 'markedly']) : pick(['real', 'notable', 'meaningful', 'material', 'substantial'])],
  [/\btransformative\b/gi, () => pick(['defining', 'meaningful', 'game-changing', 'consequential'])],
  [/\bcomprehensive\b/gi, () => pick(['thorough', 'detailed', 'wide-ranging', 'full', 'exhaustive'])],
  [/\binnovative\b/gi, () => pick(['fresh', 'original', 'new', 'novel', 'different', 'unconventional'])],
  [/\bdemonstrate\b/gi, () => pick(['show', 'prove', 'make clear', 'establish', 'illustrate'])],
  [/\bfacilitate\b/gi, () => pick(['help', 'enable', 'support', 'make easier', 'allow'])],
  [/\bendeavor\b/gi, () => pick(['effort', 'attempt', 'try', 'work'])],
  [/\brobust\b/gi, () => pick(['strong', 'solid', 'reliable', 'rigorous'])],
  [/\bseamlessly\b/gi, () => pick(['smoothly', 'naturally', 'easily', 'without friction'])],
  [/\bcutting-edge\b/gi, () => pick(['latest', 'advanced', 'modern', 'leading'])],
  [/\bunprecedented\b/gi, () => pick(['unmatched', 'rare', 'remarkable', 'extraordinary', 'singular'])],
  [/\bholistic\b/gi, () => pick(['complete', 'broad', 'overall', 'full-picture'])],
  [/\bsynergy\b/gi, () => pick(['alignment', 'fit', 'connection', 'interplay'])],
  [/\boptimize\b/gi, () => pick(['improve', 'refine', 'sharpen', 'strengthen'])],
  [/\bproactive(ly)?\b/gi, () => pick(['ahead of time', 'before problems arise', 'early', 'deliberately'])],
  [/\bdynamic\b/gi, () => pick(['active', 'fast-moving', 'demanding', 'evolving'])],
  [/\bpassion(ate)?\b/gi, () => pick(['genuine interest', 'deep commitment', 'real drive', 'serious focus'])],
  [/\bjourney\b/gi, () => pick(['path', 'experience', 'career', 'trajectory', 'story'])],
  [/\btailored\b/gi, () => pick(['specific', 'targeted', 'built for', 'designed for'])],
  [/\bempowering?\b/gi, () => pick(['enabling', 'giving tools to', 'helping', 'building capacity for'])],
  [/\blandscape\b/gi, () => pick(['field', 'sector', 'area', 'space', 'environment'])],
  [/\becosystem\b/gi, () => pick(['network', 'environment', 'community', 'field'])],
  [/\bimpactful\b/gi, () => pick(['consequential', 'meaningful', 'effective', 'valuable'])],
  [/\bworld-class\b/gi, () => pick(['exceptional', 'elite', 'top-tier', 'excellent'])],
  [/\bstate-of-the-art\b/gi, () => pick(['latest', 'advanced', 'modern', 'current'])],
  [/\bsought-after\b/gi, () => pick(['competitive', 'selective', 'in-demand', 'highly regarded'])],
  [/\bI am excited to\b/gi, () => pick(['I look forward to', 'I intend to', 'My goal is to'])],
  [/\bI am passionate about\b/gi, () => pick(['My focus is', 'I have spent years on', 'I work seriously in'])],
  [/\bI strongly believe\b/gi, () => pick(['I believe', 'My view is', 'I am convinced'])],
  [/\bit goes without saying\b/gi, () => ''],
  [/\bat the end of the day\b/gi, () => pick(['ultimately', 'in practice', 'in the end'])],
  [/\bthink outside the box\b/gi, () => pick(['approach problems differently', 'find unconventional solutions'])],
  [/\bvalue-add(ed)?\b/gi, () => pick(['contribution', 'benefit', 'what I bring', 'the difference I make'])],
  [/\bCirca\b/gi, () => 'Around'],
  [/\bplethora\b/gi, () => pick(['many', 'a range of', 'numerous', 'a variety of'])],
  [/\bmyriad\b/gi, () => pick(['many', 'numerous', 'a range of'])],
  [/\bCertainly[!,.]?\s*/gi, () => ''],
  [/\bAbsolutely[!,.]?\s*/gi, () => ''],
  [/\bOf course[!,.]?\s*/gi, () => ''],
  [/\bGreat question[!,.]?\s*/gi, () => ''],
  [/\bI'd be (happy|glad|delighted) to (help|assist)\b/gi, () => ''],
  [/\bas an AI(?: language model)?\b/gi, () => ''],
];

// ─── Em-dash Fixers ───────────────────────────────────────────────────────────
function fixEmDashes(text) {
  // Paired em-dashes → single comma or parenthetical
  return text
    .replace(/\s—\s/g, () => pick([', ', '; ', '. ', ' — ']))
    .replace(/([^—])—([^—])/g, (_, a, b) => `${a}${pick([', ', ' - ', '; '])}${b}`);
}

// ─── Sentence Variation ───────────────────────────────────────────────────────
function varySentenceLength(text) {
  const paras = text.split('\n\n').filter(p => p.trim());
  return paras.map(para => {
    // Occasionally split long single sentences into shorter ones
    const sentences = para.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [para];
    if (sentences.length > 4 && Math.random() > 0.5) {
      // Insert a short, punchy sentence in the middle
      const mid = Math.floor(sentences.length / 2);
      const punchy = pick([
        'That distinction matters.',
        'The difference is real.',
        'This shapes everything.',
        'It adds up.',
        'That\'s the core of it.',
        'Few candidates get this right.',
        'This is where most applicants fall short.',
        'The numbers reflect this.',
      ]);
      sentences.splice(mid, 0, punchy + ' ');
    }
    return sentences.join('');
  }).join('\n\n');
}

// ─── Contraction Naturalizer ──────────────────────────────────────────────────
function naturalizeContractions(text) {
  // Mix contractions naturally — not every time (that's robotic too)
  const rules = [
    [/\bI am\b/g, "I'm", 0.6],
    [/\bdo not\b/g, "don't", 0.5],
    [/\bcannot\b/g, "can't", 0.45],
    [/\bwill not\b/g, "won't", 0.5],
    [/\bwould not\b/g, "wouldn't", 0.45],
    [/\bit is\b/g, "it's", 0.5],
    [/\bthat is\b/g, "that's", 0.5],
    [/\bthey are\b/g, "they're", 0.4],
    [/\bwe are\b/g, "we're", 0.4],
    [/\bhave not\b/g, "haven't", 0.45],
    [/\bdid not\b/g, "didn't", 0.45],
    [/\bwas not\b/g, "wasn't", 0.4],
    [/\bI have\b/g, "I've", 0.4],
    [/\bI would\b/g, "I'd", 0.3],
  ];
  let result = text;
  rules.forEach(([pattern, contraction, rate]) => {
    result = result.replace(pattern, () => Math.random() < rate ? contraction : pattern.source.replace(/\\b/g, '').replace(/\\/g, ''));
  });
  return result;
}

// ─── First-Person Voice ───────────────────────────────────────────────────────
function addFirstPersonMarkers(text, mode) {
  if (mode !== 'essay') return text;
  const paras = text.split('\n\n');
  if (paras.length < 3) return text;

  const markers = [
    'What drew me to this field, more than anything, was',
    'Looking back,',
    'If I\'m being direct about it,',
    'The thing most people miss —',
    'What surprised me most was',
    'Honestly,',
    'In practice,',
    'To put it plainly:',
  ];

  // Only add to 1-2 paragraphs, not every one (that's AI)
  const insertAt = Math.floor(Math.random() * (paras.length - 2)) + 1;
  if (Math.random() > 0.4 && paras[insertAt] && !paras[insertAt].startsWith('What') && !paras[insertAt].startsWith('Looking')) {
    const marker = pick(markers);
    const firstChar = paras[insertAt].charAt(0).toLowerCase();
    paras[insertAt] = marker + ' ' + firstChar + paras[insertAt].slice(1);
  }
  return paras.join('\n\n');
}

// ─── White Shoe / Magic Circle Polish ─────────────────────────────────────────
// These firms write with precision, economy, and authority.
// No padding, no hedging, no performative enthusiasm.
function whiteShoepolish(text, mode) {
  if (mode === 'chat') return text;

  let result = text;

  // Remove performative enthusiasm
  result = result.replace(/\b(incredibly|amazingly|truly|absolutely|definitely|certainly|undoubtedly)\s+/gi, () =>
    Math.random() > 0.5 ? '' : pick(['quite ', 'genuinely ', 'clearly ', ''])
  );

  // Remove hedging language
  result = result.replace(/\b(somewhat|rather|quite|fairly|reasonably)\s+/gi, () =>
    Math.random() > 0.6 ? '' : 'fairly '
  );

  // Remove filler openers
  result = result.replace(/^(In today's (world|society|environment|landscape),?\s*)/gim, '');
  result = result.replace(/^(In the (modern|current|contemporary) (world|era|age|times),?\s*)/gim, '');
  result = result.replace(/^(Throughout (my|the) (life|career|journey|experience),?\s*)/gim, '');
  result = result.replace(/^(From (a young age|an early age|childhood),?\s*)/gim, '');
  result = result.replace(/^(As (the world|society|technology) (evolves|changes|advances),?\s*)/gim, '');

  // Remove weak qualifiers before strong claims
  result = result.replace(/I (think|feel|believe) that I /gi, 'I ');
  result = result.replace(/I (think|feel|believe) this /gi, 'This ');
  result = result.replace(/I would (say|argue|suggest) that /gi, '');

  // Tighten passive constructions
  result = result.replace(/was able to /gi, () => pick(['managed to ', 'could ', '']));
  result = result.replace(/in a position to /gi, 'able to ');

  return result;
}

// ─── Paragraph Variation ──────────────────────────────────────────────────────
function varyParagraphLength(text) {
  const paras = text.split('\n\n').filter(p => p.trim());

  // Vary: sometimes merge short paragraphs, sometimes break long ones
  const result = [];
  let i = 0;
  while (i < paras.length) {
    const para = paras[i];
    const wordCount = para.split(/\s+/).length;

    if (wordCount < 20 && i + 1 < paras.length && Math.random() > 0.5) {
      // Merge short with next
      result.push(para + ' ' + paras[i + 1]);
      i += 2;
    } else if (wordCount > 120 && Math.random() > 0.4) {
      // Split at a sentence boundary
      const sentences = para.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [para];
      const mid = Math.ceil(sentences.length / 2);
      result.push(sentences.slice(0, mid).join('').trim());
      result.push(sentences.slice(mid).join('').trim());
      i++;
    } else {
      result.push(para);
      i++;
    }
  }
  return result.filter(Boolean).join('\n\n');
}

// ─── Remove Robotic Bullet Forests ───────────────────────────────────────────
function cleanBullets(text) {
  const lines = text.split('\n');
  let bulletRun = 0;
  return lines.map(line => {
    if (/^[\*\-•]\s/.test(line)) {
      bulletRun++;
      // After 5 bullets, start converting some to prose
      if (bulletRun > 5 && Math.random() > 0.6) {
        return line.replace(/^[\*\-•]\s/, '');
      }
    } else {
      bulletRun = 0;
    }
    return line;
  }).join('\n');
}

// ─── Vocabulary Elevation (selective) ─────────────────────────────────────────
// Only upgrade occasionally — uniform upgrade is itself a fingerprint
function elevateVocabulary(text, mode) {
  if (mode === 'chat') return text;
  const upgrades = [
    [/\ba lot of\b/g, () => pick(['considerable', 'substantial', 'significant', 'extensive', 'a great deal of'])],
    [/\bget better at\b/g, () => pick(['improve at', 'develop stronger', 'build capability in'])],
    [/\bshow that\b/g, () => pick(['demonstrate that', 'establish that', 'make clear that'])],
    [/\bstart\b/g, () => Math.random() > 0.7 ? pick(['begin', 'initiate', 'open']) : 'start'],
    [/\bhard work\b/g, () => pick(['rigorous effort', 'sustained commitment', 'disciplined effort'])],
    [/\bgood at\b/g, () => pick(['skilled in', 'proficient in', 'capable in', 'strong in'])],
    [/\bwork on\b/g, () => pick(['focus on', 'develop', 'address', 'tackle'])],
  ];

  let result = text;
  upgrades.forEach(([pattern, replacement]) => {
    result = result.replace(pattern, replacement);
  });
  return result;
}

// ─── Clean Up ─────────────────────────────────────────────────────────────────
function cleanUp(text) {
  return text
    .replace(/[ \t]+/g, ' ')          // collapse horizontal whitespace
    .replace(/\n{3,}/g, '\n\n')       // max 2 consecutive newlines
    .replace(/^\s+|\s+$/g, '')        // trim
    .replace(/\. \./g, '.')           // double-period artefacts
    .replace(/,\s*,/g, ',')           // double-comma artefacts
    .replace(/\s+([,;:.])/g, '$1');   // space before punctuation
}

// ─── Core Replacement Engine ──────────────────────────────────────────────────
function replaceAIPhrases(text) {
  let result = text;
  AI_PHRASES.forEach(([pattern, replacement]) => {
    result = result.replace(pattern, typeof replacement === 'function' ? replacement : replacement);
  });
  return result;
}

// ─── Utility ──────────────────────────────────────────────────────────────────
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Full humanization pipeline.
 * @param {string} text — raw LLM output
 * @param {{ mode: 'essay'|'chat'|'document', intensity: 'low'|'medium'|'high' }} options
 */
export function humanize(text, options = {}) {
  if (!text || text.length < 10) return text;
  const { mode = 'essay', intensity = 'medium' } = options;

  let result = text;

  // Always run these
  result = replaceAIPhrases(result);
  result = fixEmDashes(result);

  // Medium+ processing
  if (intensity !== 'low') {
    result = whiteShoepolish(result, mode);
    result = naturalizeContractions(result);
    result = elevateVocabulary(result, mode);
    result = cleanBullets(result);
  }

  // High intensity / essay mode
  if (intensity === 'high' || mode === 'essay') {
    result = varyParagraphLength(result);
    result = varySentenceLength(result);
    result = addFirstPersonMarkers(result, mode);
  }

  return cleanUp(result);
}


export const humanizeEssay    = (text) => humanize(text, { mode: 'essay',    intensity: 'high'   });
export const humanizeChat     = (text) => humanize(text, { mode: 'chat',     intensity: 'low'    });
export const humanizeDocument = (text) => humanize(text, { mode: 'document', intensity: 'high'   });
