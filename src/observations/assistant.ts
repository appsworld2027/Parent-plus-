// 14.04 Personalised feedback assistant, engine part (MODULE-CONTRACTS module 14; lane L4). Pure: chips (observation areas
// from the pack, L3's chips.ts) and the coach's own words become a draft note for the existing draft → per-child approval
// path (V4 voice/observations). It never adds a judgement the coach did not make: the only text it writes is the neutral
// "We worked on: …" line; everything else is the coach's words. It never names the child and never sends anything.
import { learnerTokens, validatePublic } from '../coachpage';

// THE other-child rule for per-child text (D-V4P-L11-08): the shared name key (#450 learnerTokens/validatePublic: 2-letter
// parts, plurals, accents, zero-width and look-alike letters) for the other children, minus the parts this child shares with
// them (Ria Sharma and Tara Sharma: "Sharma family" stays allowed; "Tara" does not). Also used by the L11 studio save.
export function namesOtherChild(text: string, self: string, others: string[]): boolean {
  const mine = new Set(learnerTokens(self ? [self] : []));
  const tokens = learnerTokens(others.filter(o => o && o !== self)).filter(t => !mine.has(t));
  return tokens.length > 0 && !!text.trim() && validatePublic(text, { learnerTokens: tokens, coachIdentity: '' })?.kind === 'child';
}

// Evaluative words the assistant itself never writes (tests check any in a draft came from the coach).
export const JUDGEMENT_WORDS = ['excellent', 'good', 'great', 'poor', 'weak', 'struggles', 'struggled', 'improved', 'improving', 'needs',
  'talented', 'brilliant', 'best', 'worst', 'slow', 'lazy', 'careless', 'amazing', 'wonderful', 'perfect', 'bad'] as const;
const MAX_AREAS = 6, MAX_WORDS = 1000;

// known: the pack's observation areas (L3 feedbackChips). Only chips in it are kept; without it no chip is kept (fail closed).
export type AssistInput = { chips: string[]; words: string; known?: string[]; child?: string; others?: string[] };
export type AssistedDraft = { note: string; areas: string[]; empty: boolean; status: 'draft'; requiresApproval: true; warnings: string[] };

const INVISIBLE = /\p{Default_Ignorable_Code_Point}/gu;
function sentence(words: string): string {
  const t = [...words.trim()].slice(0, MAX_WORDS).join('');
  if (!/[\p{L}\p{N}]/u.test(t.replace(INVISIBLE, ''))) return '';
  const capital = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(capital) ? capital : `${capital}.`;
}

export function assistDraft(input: AssistInput): AssistedDraft {
  const known = new Map((input.known ?? []).map(k => [k.trim().toLowerCase(), k.trim()]));
  const seen = new Set<string>();
  const areas = input.chips.map(c => known.get(c.trim().toLowerCase())).filter((c): c is string => { if (!c || seen.has(c)) return false; seen.add(c); return true; }).slice(0, MAX_AREAS);
  const said = sentence(input.words);
  const lines = [said, areas.length ? `We worked on: ${areas.join(', ')}.` : ''].filter(Boolean);
  // The whole draft is checked with the shared public-text rules (folding accents, zero-width and look-alike letters, #450).
  const warnings = namesOtherChild(lines.join('\n'), input.child ?? '', input.others ?? []) ? ['names another child'] : [];
  return { note: lines.join('\n'), areas, empty: !lines.length, status: 'draft', requiresApproval: true, warnings };
}
