// Family-side view-model for the Feedback studio (W4 lane L11; requirements 14.05, 14.06, 14.08). Pure: no React, no I/O,
// no clock. Coach view only. Privacy (AGENTS.md A8, caller contract of parentPreview on #456): group text is checked with
// the coach-page child-name validator (src/coachpage validatePage) before a parent could see it; a per-child item that names
// another child is held back. Anything doubtful is held back (fail closed) and counted so the coach can fix it.
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';
import type { FamilyStatus } from '../roster/families';
import { validatePage } from '../coachpage/page';
import { mentionsOtherChild } from '../reports/monthlyReport';
import { homePracticeDraft, parentPreview, type ParentPreviewResult, type PreviewItem } from './homePractice';
import { weeklySuggestions, type WeeklyInput, type WeeklySuggestion } from './weeklySuggestions';

export type FamilyStudent = { id: string; name: string };
export const GROUP_HELD = 'Held back: this group update seems to name a child. Edit it before families see it.';
export const MOVEMENT_REASON = 'Home practice is not suggested for movement classes, because exercise at home would be unsupervised.';
const PAD = ' (group update checked before sharing)';
const WINDOW = 500, STEP = 400; // about-field limit is 600; windows overlap so a name across a cut is still seen

// The coach-page rule runs on the "About" field (20–600 characters). Text is padded to the minimum and checked in
// overlapping windows; any error (a child's name, a phone, an email, a web link) holds the text back.
export function groupTextError(text: string, childNames: string[]): string | null {
  const t = text.trim();
  if (!t) return null;
  // Speed (perf budget): the validator matches a name or name part only as a whole word, so each run of letters or digits
  // in a matching name is also a whole word of the text. Names with no such word in the text are skipped; this never lets
  // a name through.
  const words = new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
  const names = childNames.filter(full => (full.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).some(w => words.has(w)));
  for (let i = 0; i === 0 || i + WINDOW - STEP < t.length; i += STEP) {
    const about = `${t.slice(i, i + WINDOW)}${PAD}`;
    const e = validatePage({ activity: 'Classes', about, age_group: 'All ages', area: 'City', price_note: '' }, names).about;
    if (e) return e;
  }
  return null;
}

export type WeeklyPlanView = { ok: true; items: WeeklySuggestion[]; held: number } | { ok: false; message: string };
export function weeklyPlanView(input: WeeklyInput, childNames: string[]): WeeklyPlanView {
  let all: WeeklySuggestion[];
  try { all = weeklySuggestions(input); } catch (e) { return { ok: false, message: e instanceof Error ? e.message : 'Could not plan this week.' }; }
  const items = all.filter(s => groupTextError(s.text, childNames) === null);
  return { ok: true, items, held: all.length - items.length };
}

export function homePracticeView(plan: SessionPlan, pack: ExpertisePack, student: FamilyStudent): { text: string | null; draft: PreviewItem | null; reason?: string } {
  if (pack.physical) return { text: null, draft: null, reason: MOVEMENT_REASON };
  const draft = homePracticeDraft(student.id, plan, pack);
  return { text: draft?.text ?? null, draft };
}

// 14.08 coach-side preview: the engine's rule (connected, this child, approved, in app) plus the name checks above.
export function safeParentPreview(childId: string, items: readonly PreviewItem[] | null | undefined, status: FamilyStatus, students: FamilyStudent[]): ParentPreviewResult & { held: number } {
  const base = parentPreview(childId, items, status);
  if (!base.connected) return { ...base, held: 0 };
  const self = students.find(s => s.id === childId)?.name ?? '';
  const others = students.filter(s => s.id !== childId).map(s => s.name);
  const all = students.map(s => s.name);
  const shown = base.items.filter(i => i.kind === 'theme' ? groupTextError(i.text, all) === null : !mentionsOtherChild(i.text, others, self));
  return { ...base, items: shown, empty: shown.length === 0, held: base.items.length - shown.length };
}
