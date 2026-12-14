// Feedback chips, prompts and template (W4; requirements 14.02, 14.03, 15.03; 14.04 no judgement added). Pure: no I/O.
// Contract (MODULE-CONTRACTS module 14): feedbackChips(pack, approvedPlan?) — the approved plan's observation areas first.
// The template only lists the areas the coach chose and keeps the coach's own words; it never adds praise or a rating.
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';

export const MAX_CHIPS = 8;
const clean = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

export function feedbackChips(pack: ExpertisePack, approvedPlan?: SessionPlan | null): string[] {
  const fromPlan = approvedPlan && approvedPlan.pack === pack.code ? approvedPlan.observe : [];
  const seen = new Set<string>(); const out: string[] = [];
  for (const raw of [...fromPlan, ...pack.observationDimensions]) {
    const v = clean(raw); const k = v.toLowerCase();
    if (!v || v.length > 60 || seen.has(k)) continue;
    seen.add(k); out.push(v);
    if (out.length === MAX_CHIPS) break;
  }
  return out;
}

// 14.03: session-specific prompts (questions to the coach, never statements about a child).
export function feedbackPrompts(pack: ExpertisePack, approvedPlan?: SessionPlan | null): string[] {
  const usePlan = !!approvedPlan && approvedPlan.pack === pack.code && approvedPlan.observe.some(o => clean(o));
  const areas = feedbackChips(pack, usePlan ? approvedPlan : null).slice(0, 3);
  const title = usePlan ? clean(approvedPlan!.title) : '';
  return areas.map(a => (title ? `What did you notice about ${a} in "${title}"?` : `What did you notice about ${a} today?`));
}

// 14.04 / 15.03: chosen areas (only real chips) + the coach's words. No coach words → no draft (nothing invented).
export function feedbackTemplate(chosen: string[], coachWords: string, chips: string[]): string | null {
  const words = clean(coachWords);
  // P126 M2: invisible characters, punctuation, symbols and emoji are not words; without a letter or digit there is no draft.
  if (!/[\p{L}\p{N}]/u.test(words.replace(/\p{Default_Ignorable_Code_Point}/gu, ''))) return null;
  const allowed = new Map(chips.map(c => [c.toLowerCase(), c]));
  const areas = [...new Set(chosen.map(c => allowed.get(clean(c).toLowerCase())).filter((c): c is string => !!c))];
  return areas.length ? `Focus today: ${areas.join(', ')}. ${words}` : words;
}

// 15.03: everything the feedback screen needs for this session, before the coach types anything.
export function feedbackWorkspace(pack: ExpertisePack, approvedPlan?: SessionPlan | null) {
  const fromPlan = !!approvedPlan && approvedPlan.pack === pack.code && approvedPlan.observe.some(o => clean(o));
  return { chips: feedbackChips(pack, approvedPlan), prompts: feedbackPrompts(pack, approvedPlan), fromPlan };
}
