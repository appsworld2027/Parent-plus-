// 14.04 Personalised feedback assistant, engine part (MODULE-CONTRACTS module 14; lane L4). Pure: chips (observation areas
// from the pack, L3's chips.ts) and the coach's own words become a draft note for the existing draft → per-child approval
// path (V4 voice/observations). It never adds a judgement the coach did not make: the only text it writes is the neutral
// "We worked on: …" line; everything else is the coach's words. It never names the child and never sends anything.
import { mentionsOtherChild } from '../reports/monthlyReport';

// Evaluative words the assistant itself never writes (tests check any in a draft came from the coach).
export const JUDGEMENT_WORDS = ['excellent', 'good', 'great', 'poor', 'weak', 'struggles', 'struggled', 'improved', 'improving', 'needs',
  'talented', 'brilliant', 'best', 'worst', 'slow', 'lazy', 'careless', 'amazing', 'wonderful', 'perfect', 'bad'] as const;
const MAX_AREAS = 6, MAX_WORDS = 1000;

export type AssistInput = { chips: string[]; words: string; child?: string; others?: string[] };
export type AssistedDraft = { note: string; areas: string[]; empty: boolean; status: 'draft'; requiresApproval: true; warnings: string[] };

function sentence(words: string): string {
  const t = [...words.trim()].slice(0, MAX_WORDS).join('');
  if (!t) return '';
  const capital = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(capital) ? capital : `${capital}.`;
}

export function assistDraft(input: AssistInput): AssistedDraft {
  const seen = new Set<string>();
  const areas = input.chips.map(c => c.trim()).filter(c => { const k = c.toLowerCase(); if (!c || seen.has(k)) return false; seen.add(k); return true; }).slice(0, MAX_AREAS);
  const said = sentence(input.words);
  const lines = [said, areas.length ? `We worked on: ${areas.join(', ')}.` : ''].filter(Boolean);
  const warnings = input.others?.length && mentionsOtherChild(input.words, input.others, input.child ?? '') ? ['names another child'] : [];
  return { note: lines.join('\n'), areas, empty: !lines.length, status: 'draft', requiresApproval: true, warnings };
}
