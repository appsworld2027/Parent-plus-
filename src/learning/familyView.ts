// Family-side view-model for the Feedback studio (W4 lane L11; requirements 14.05, 14.06, 14.08). Pure: no React, no I/O,
// no clock. Coach view only. Privacy (AGENTS.md A8, caller contract of parentPreview on #456): group text is checked with
// the shared public-text validator (src/coachpage checkPublicText) before a parent could see it; a per-child item that names
// another child is held back. Anything doubtful is held back (fail closed) and counted so the coach can fix it.
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';
import type { FamilyStatus } from '../roster/families';
import { learnerTokens, validatePublic } from '../coachpage';
import { mayNameAChild } from '../shared/childNames';
import { homePracticeDraft, parentPreview, type ParentPreviewResult, type PreviewItem } from './homePractice';
import { weeklySuggestions, type WeeklyInput, type WeeklySuggestion } from './weeklySuggestions';

export type FamilyStudent = { id: string; name: string };
export const GROUP_HELD = 'Held back: this group update seems to name a child. Edit it before families see it.';
export const MOVEMENT_REASON = 'Home practice is not suggested for movement classes, because exercise at home would be unsupervised.';

// Group text uses THE shared public-text validator (src/coachpage checkPublicText, #450; same rules as the server's
// coach_private.public_text_error): children's names (look-alike letters, accents, spaced letters), contact, address and
// claims. Any hit holds the text back.
// checkPublicText(text, roster) is validatePublic with the roster's tokens; the tokens are built once per roster here (perf).
const checker = (roster: string[]) => { const tokens = learnerTokens(roster);
  return (text: string) => text.trim() ? validatePublic(text, { learnerTokens: tokens, learnerNames: roster, coachIdentity: '' }) : null; };
export function groupTextError(text: string, childNames: string[]): string | null {
  return checker(childNames)(text)?.message ?? null;
}

export type WeeklyPlanView = { ok: true; items: WeeklySuggestion[]; held: number } | { ok: false; message: string };
export function weeklyPlanView(input: WeeklyInput, childNames: string[]): WeeklyPlanView {
  let all: WeeklySuggestion[];
  try { all = weeklySuggestions(input); } catch (e) { return { ok: false, message: e instanceof Error ? e.message : 'Could not plan this week.' }; }
  const check = checker(childNames);
  const items = all.filter(s => check(s.text) === null);
  // #477: the engine itself drops a theme that fails the roster check. To tell the coach why the theme is missing, compare
  // with an unchecked run (roster []); the dropped text is only counted here, never shown (coach view; nothing to parents).
  let droppedByEngine = 0;
  try { droppedByEngine = weeklySuggestions({ ...input, roster: [] }).filter(x => !all.some(y => y.day === x.day && y.text === x.text)).length; } catch { droppedByEngine = 0; }
  return { ok: true, items, held: all.length - items.length + droppedByEngine };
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
  // Other children's name keys minus the parts this child shares with them (Ria Sharma, Ria Kapoor).
  const mine = new Set(learnerTokens(students.filter(s => s.id === childId).map(s => s.name)));
  const otherTokens = learnerTokens(students.filter(s => s.id !== childId).map(s => s.name)).filter(t => !mine.has(t));
  const own = students.find(s => s.id === childId)?.name, theirs = students.filter(s => s.id !== childId).map(s => s.name);
  const namesOther = (text: string) => !!text.trim() && ((otherTokens.length > 0 && validatePublic(text, { learnerTokens: otherTokens, coachIdentity: '' })?.kind === 'child') || mayNameAChild(text, theirs, own));
  const all = checker(students.map(s => s.name));
  // Per-child items: held only when they name another child (same validator, roster = the other children).
  const shown = base.items.filter(i => i.kind === 'theme' ? all(i.text) === null : !namesOther(i.text));
  return { ...base, items: shown, empty: shown.length === 0, held: base.items.length - shown.length };
}
