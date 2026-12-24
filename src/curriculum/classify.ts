// Requirement 1.02–1.03: map batch names and profile text to a pack. Whole-word phrase matching, deterministic.
import type { Classification, ExpertisePack, PackCode } from './types';

export function normaliseText(text: string): string {
  return ` ${text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
}
function hits(norm: string, phrase: string): number {
  const p = normaliseText(phrase);
  if (p.trim() === '') return 0;
  let count = 0, from = 0;
  for (;;) { const at = norm.indexOf(p, from); if (at < 0) return count; count++; from = at + p.length - 1; }
}

const KEYWORD = 2, SPECIALISATION = 3;
// Phrases that contain a subject keyword but mean something else (review of PR #438): removed before matching.
// QA #484: ice skating is not roller/inline skating (no ice pack yet → general).
const NOT_A_SUBJECT = ['martial arts', 'language arts', 'liberal arts', 'art of living', 'brain gym', 'gym membership', 'state of the art', 'ice skating', 'ice skates', 'ice skate', 'figure skating', 'table tennis'];

// Reads only code, keywords and specialisations, so it runs on the always-loaded manifests (W5.1) without fetching pack content.
export function classifyWith(packs: Pick<ExpertisePack, 'code' | 'keywords' | 'specialisations'>[], text: string): Classification {
  const raw = normaliseText(text ?? '');
  // A phrase is removed for every subject except one that lists it as its own keyword (e.g. 'martial arts' counts for
  // martial_arts but never as 'arts' for drawing).
  const without = (keep: string[]) => NOT_A_SUBJECT.filter(p => !keep.includes(p)).reduce((n, p) => n.split(normaliseText(p)).join(' '), raw);
  let best: Classification = { code: 'general', score: 0 };
  for (const pack of packs) {
    if (pack.code === 'general') continue;
    let score = 0, specialisation: string | undefined, specialLength = 0;
    const norm = without(pack.keywords);
    for (const k of pack.keywords) score += KEYWORD * hits(norm, k);
    for (const [label, synonyms] of Object.entries(pack.specialisations)) {
      for (const phrase of [label, ...synonyms]) {
        const n = hits(norm, phrase);
        if (!n) continue;
        score += SPECIALISATION * n;
        if (phrase.length > specialLength) { specialisation = label; specialLength = phrase.length; }
      }
    }
    if (score > best.score) best = specialisation ? { code: pack.code as PackCode, specialisation, score } : { code: pack.code as PackCode, score };
  }
  return best;
}
