// Home practice and parent preview (W4; requirements 14.05, 14.08). Engine only: no parent UI here.
// Privacy (AGENTS.md A8): a suggestion is a per-child draft, in the app only, and reaches a parent only after the coach
// approves it; the preview shows only that child's approved in-app items (never another child, a draft, WhatsApp or
// public content). Safety (D-V4P-06): movement packs get no home practice (no unsupervised exercise).
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';
import type { FamilyStatus } from '../roster/families';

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

// 14.08: what one parent would see, using the V4 families rule (src/roster/families.ts parentPreview): nothing unless the
// family is connected; then only this child's approved, in-app items. Anything else is left out (fail closed).
// Caller contracts (P126 on #456): (1) an item withdrawn, or edited after approval, must arrive with approved: false;
// this engine trusts the flag. (2) Group or batch text that names another child must be checked by the caller with the
// coach-page child-name rule (src/coachpage validatePage) before it is passed in; this engine matches by childId only.
export const NOT_CONNECTED = 'This family is not connected, so they see nothing.';
export type ParentPreviewResult =
  | { label: string; childId: string; connected: true; items: PreviewItem[]; empty: boolean }
  | { label: string; childId: string; connected: false; items: []; empty: true; message: string };
export function parentPreview(childId: string, items: readonly PreviewItem[] | null | undefined, status: FamilyStatus): ParentPreviewResult {
  if (status !== 'connected') return { label: PREVIEW_LABEL, childId, connected: false, items: [], empty: true, message: NOT_CONNECTED };
  const list = Array.isArray(items) ? items : [];
  const shown = list.filter((i): i is PreviewItem => !!i && typeof i === 'object' && !!childId && i.childId === childId && i.approved === true
    && i.channel === 'in_app' && typeof i.text === 'string' && i.text.trim() !== '');
  return { label: PREVIEW_LABEL, childId, connected: true, items: shown, empty: shown.length === 0 };
}
