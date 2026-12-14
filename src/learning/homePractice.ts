// Home practice and parent preview (W4; requirements 14.05, 14.08). Engine only: no parent UI here.
// Privacy (AGENTS.md A8): a suggestion is a per-child draft, in the app only, and reaches a parent only after the coach
// approves it; the preview shows only that child's approved in-app items (never another child, a draft, WhatsApp or
// public content). Safety (D-V4P-06): movement packs get no home practice (no unsupervised exercise).
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';

export type PreviewKind = 'feedback' | 'homePractice' | 'theme';
export type PreviewItem = { childId: string; kind: PreviewKind; channel: 'in_app'; approved: boolean; text: string };
export const PREVIEW_LABEL = 'Preview: what this parent sees';

// Contract (MODULE-CONTRACTS module 28): homePractice(plan) — from the plan's Try This idea, its easier version.
export function homePractice(plan: SessionPlan, pack: ExpertisePack): string | null {
  if (pack.physical || plan.pack !== pack.code) return null;
  const steps = plan.stages.flatMap(s => s.steps);
  const idea = pack.activities.find(a => steps.some(st => st.startsWith(`Try this: ${a.title} (`)));
  const easier = idea?.easier.trim();
  return easier ? `Optional home practice: ${easier}` : null;
}

export function homePracticeDraft(childId: string, plan: SessionPlan, pack: ExpertisePack): PreviewItem | null {
  const text = homePractice(plan, pack);
  if (!childId || !text) return null;
  return { childId, kind: 'homePractice', channel: 'in_app', approved: false, text };
}

// 14.08: what one parent would see. Anything not approved, not in-app or for another child is left out (fail closed).
export function parentPreview(childId: string, items: readonly PreviewItem[]): { label: string; childId: string; items: PreviewItem[]; empty: boolean } {
  const shown = items.filter(i => !!childId && i.childId === childId && i.approved === true && i.channel === 'in_app' && typeof i.text === 'string' && i.text.trim() !== '');
  return { label: PREVIEW_LABEL, childId, items: shown, empty: shown.length === 0 };
}
