import type { CVData } from "@/lib/types";

/* --------- Stopwords & Tokenization --------- */

// shortcut: hand-rolled stopword list + unigram/bigram frequency; upgrade to an LLM/NLP extractor if scores feel noisy.
const STOPWORDS = new Set(
  `a about above across after again against all also am an and any are as at be because been before being
below between both but by can could did do does doing down during each either else etc ever every few for
from further get gets had has have having he her here hers him his how however i if in into is it its itself
just least less let like ll made make many may me might more most much must my need needs new no nor not now
of off on once one only or other our ours out over own per please plus re role same she should so some such
than that the their them then there these they this those through to too under until up upon us use used
using very via was way we well were what when where whether which while who whom whose why will with within
without would yet you your yours able ability across work working works team teams company candidate
candidates experience experienced years year strong excellent good great including include includes join
looking opportunity responsibilities requirements required preferred skills skill knowledge understanding
environment ensure help support day days based level related relevant within across etc e g ie eg job position
apply applicants benefits salary location remote hybrid office time full part equal employer`.split(
    /\s+/,
  ),
);

const SINGLE_CHAR_TECH = new Set(["c", "r"]);

function tokenizeSegment(segment: string): string[] {
  const matches =
    segment
      .toLowerCase()
      .match(/(?:\.[a-z][a-z0-9+#-]*|[a-z0-9][a-z0-9+#.-]*[a-z0-9+#]|[a-z0-9])/g) || [];
  const out: string[] = [];
  for (let i = 0; i < matches.length; i += 1) {
    const cleaned = matches[i].replace(/[.-]+$/, "");
    if (cleaned) out.push(cleaned);
  }
  return out;
}

function tokenize(text: string): string[] {
  return tokenizeSegment(text.replace(/\//g, " "));
}

function isKeyword(t: string): boolean {
  if (STOPWORDS.has(t) || /^\d+$/.test(t)) return false;
  return t.length > 1 || SINGLE_CHAR_TECH.has(t);
}

/* --------- Keyword Extraction & ATS Match --------- */

/** Top keywords/phrases from a job description, most frequent first. */
export function extractKeywords(jobDescription: string, limit = 25): string[] {
  const segments = jobDescription.split(/(?:[\n\r!?;:|()[\]{}]+|\.(?=\s|$))/);
  const unigrams = new Map<string, number>();
  const bigrams = new Map<string, number>();

  for (let s = 0; s < segments.length; s += 1) {
    const tokens = tokenize(segments[s]);
    for (let i = 0; i < tokens.length; i += 1) {
      const t = tokens[i];
      if (!isKeyword(t)) continue;
      unigrams.set(t, (unigrams.get(t) ?? 0) + 1);
      const next = tokens[i + 1];
      if (next && isKeyword(next)) {
        const phrase = `${t} ${next}`;
        bigrams.set(phrase, (bigrams.get(phrase) ?? 0) + 1);
      }
    }
  }

  // Repeated two-word phrases ("machine learning") outrank their constituent single words.
  const scored: Array<[string, number]> = [];
  for (const [phrase, count] of bigrams.entries()) {
    if (count >= 2) {
      scored.push([phrase, count * 1.5]);
    }
  }
  for (const [word, count] of unigrams.entries()) {
    scored.push([word, count]);
  }
  scored.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const result: string[] = [];
  const coveredWords = new Set<string>();
  for (let i = 0; i < scored.length; i += 1) {
    const k = scored[i][0];
    if (k.includes(" ")) {
      const parts = k.split(" ");
      result.push(k);
      for (let p = 0; p < parts.length; p += 1) {
        coveredWords.add(parts[p]);
      }
    } else {
      if (coveredWords.has(k)) continue;
      result.push(k);
    }
    if (result.length >= limit) break;
  }
  return result;
}

export function cvToPlainText(cv: CVData): string {
  return [
    cv.title,
    cv.summary,
    ...(cv.skills || []).flatMap((s) => [s.name, s.items]),
    ...(cv.experience || []).flatMap((e) => [
      e.role,
      e.company,
      e.client,
      ...(e.bulletPoints || []),
    ]),
    ...(cv.education || []).flatMap((e) => [e.degree, e.institution, e.details]),
    ...(cv.certifications || []).map((c) => c.name),
    ...(cv.customSections || []).flatMap((s) => [s.title, s.content, ...(s.bulletPoints || [])]),
    cv.other?.value,
  ]
    .filter(Boolean)
    .join("\n");
}

export interface AtsResult {
  score: number;
  matched: string[];
  missing: string[];
}

const MAX_JD_CACHE = 16;
const jdKeywordCache = new Map<string, string[]>();

function getCachedKeywords(jobDescription: string): string[] {
  const existing = jdKeywordCache.get(jobDescription);
  if (existing) return existing;
  const keywords = extractKeywords(jobDescription);
  if (jdKeywordCache.size >= MAX_JD_CACHE) {
    const oldest = jdKeywordCache.keys().next().value;
    if (oldest !== undefined) jdKeywordCache.delete(oldest);
  }
  jdKeywordCache.set(jobDescription, keywords);
  return keywords;
}

export function computeAtsMatch(cv: CVData, jobDescription: string): AtsResult {
  const keywords = getCachedKeywords(jobDescription);
  const cvTokens = tokenize(cvToPlainText(cv));
  const cvSet = new Set(cvTokens);
  const cvJoined = ` ${cvTokens.join(" ")} `;
  const matched: string[] = [];
  const missing: string[] = [];
  for (let i = 0; i < keywords.length; i += 1) {
    const k = keywords[i];
    const hit = k.includes(" ") ? cvJoined.includes(` ${k} `) : cvSet.has(k);
    (hit ? matched : missing).push(k);
  }
  const score = keywords.length ? Math.round((matched.length / keywords.length) * 100) : 0;
  return { score, matched, missing };
}
