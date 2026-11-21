import type { SpixiFaq, SpixiTerm } from '../types';

/**
 * Matching for Spixi's written knowledge (content/spixi/faq.md + glossary.md).
 * Deliberately simple and predictable: word overlap with light normalisation, no AI.
 */

const STOP = new Set(
  ('a an the is are am was were be been do does did can could would should will shall may might must i me my you your yours he she it its we our they them their ' +
    'what whats which who whom whose how why when where there here this that these those of to in on at for from by with about as into over under and or but if then so ' +
    'than too very just also please tell know like want get got shafel shafels spixi hi hey hello').split(' '),
);

/** lowercase words, apostrophes dropped, simple plural/-ing trim, stopwords removed */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

function stem(w: string): string {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

const norm = (s: string) => ` ${s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim()} `;

/** Best FAQ entry for a visitor's message, with a 0–1 score. */
export function matchFaq(text: string, faq: SpixiFaq[]): { entry: SpixiFaq; score: number } | null {
  const userTok = new Set(tokens(text));
  const userNorm = norm(text);
  let best: { entry: SpixiFaq; score: number } | null = null;
  for (const entry of faq) {
    for (const phrase of [entry.q, ...entry.also]) {
      const pn = norm(phrase);
      let score: number;
      if (pn.trim() && userNorm.includes(pn)) {
        score = 1; // the whole phrase appears in what they typed
      } else {
        const pt = [...new Set(tokens(phrase))];
        if (!pt.length) continue;
        const hit = pt.filter((t) => userTok.has(t)).length;
        if (pt.length >= 2 && hit < 2 && userTok.size > 1) continue; // one shared word isn't enough
        score = hit / pt.length;
        // penalise long messages that only brush the phrase
        if (userTok.size > pt.length * 2) score *= 0.85;
      }
      if (!best || score > best.score) best = { entry, score };
    }
  }
  return best;
}

const QUESTION_TERM = /^(?:what(?:'s| is| are| does)|whats|define|explain|meaning of|what do you mean by)\s+(?:a |an |the )?(.+?)(?:\s+mean(?:s)?)?\s*\??$/i;

/** "What is DAX?" / "define KPI" / just "Power BI?" → glossary entry */
export function findTerm(text: string, glossary: SpixiTerm[]): SpixiTerm | null {
  const m = text.trim().match(QUESTION_TERM);
  const asked = norm(m ? m[1]! : text);
  if (!m && asked.trim().split(' ').length > 3) return null; // bare text must be short to count as a term
  for (const g of glossary) {
    for (const name of [g.term, ...g.also]) {
      if (norm(name) === asked) return g;
    }
  }
  if (!m) return null;
  for (const g of glossary) {
    for (const name of [g.term, ...g.also]) {
      const n = norm(name);
      if (n.trim().length >= 2 && (asked.includes(n) || n.includes(asked))) return g;
    }
  }
  return null;
}

/** Glossary terms mentioned anywhere in a piece of text (for the "What do these mean?" chip). */
export function termsIn(text: string, glossary: SpixiTerm[]): SpixiTerm[] {
  const t = norm(text);
  return glossary.filter((g) => [g.term, ...g.also].some((n) => n.length >= 2 && t.includes(norm(n))));
}

/** Short version of a meaning for inline use: first clause of the first sentence, ~80 characters. */
export function shortMeaning(meaning: string): string {
  let s = (meaning.match(/^.*?[.!?](\s|$)/)?.[0] ?? meaning).trim().replace(/[.!?]$/, '');
  s = s.split(/:\s/)[0]!;
  if (s.length > 80) {
    // cut at a natural break: " (", ", used", ", so", ", a bit"…
    const m = s.slice(25).search(/\s\(|,\s/);
    if (m >= 0) s = s.slice(0, 25 + m);
  }
  if (s.length > 100) s = s.slice(0, 97).replace(/\s+\S*$/, '') + '…';
  return s;
}

/** Remove the owner's [placeholders]. Returns '' when the text no longer says anything useful. */
export function withoutPlaceholders(text: string): string {
  const cleaned = text
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
  // e.g. "Shafel is based in." — a sentence left dangling after removing the placeholder
  const dangling = /\b(in|at|to|of|is|are|was|be|as|for|from|with)[.,;:]?\s*$/i.test(cleaned.replace(/[.!?]$/, ''));
  return cleaned.length < 25 || dangling ? '' : cleaned;
}
