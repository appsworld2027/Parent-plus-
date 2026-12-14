// Feedback studio view-model (W4 lane L11; requirements 14.02, 14.03, 15.03, 14.04). Pure: no React, no I/O, no clock.
// The studio screen (FeedbackStudio.tsx) shows L3's chips/prompts and L4's assistant draft; this file decides what may be
// saved. Privacy (AGENTS.md A8): a draft is for one child, never names another child, and is saved through the existing
// V4 observation path with status 'draft' (approval happens in Review, never here).
import { assistDraft, type AssistedDraft } from './assistant';
import type { ObservationDraft } from './model';
import { learnerTokens, validatePublic } from '../coachpage';

export type StudioStudent = { id: string; name: string };
export const NO_WORDS = 'Write what you saw first. Nothing is written for you.';
export const NAMES_OTHER_CHILD = 'This note seems to name another child. Remove the name: each family sees only their own child.';
export const SAVE_FAILED = 'Could not save the draft. Check your connection and try again.';

// Another child's name key (#450 learnerTokens), minus the name parts this child shares with them (Ria Sharma, Ria Kapoor).
export function namesOtherChild(text: string, self: string, others: string[]): boolean {
  const mine = new Set(learnerTokens([self]));
  const tokens = learnerTokens(others).filter(t => !mine.has(t));
  return tokens.length > 0 && validatePublic(text, { learnerTokens: tokens, coachIdentity: '' })?.kind === 'child';
}
const hasWords = (v: string) => /[\p{L}\p{N}]/u.test(v.replace(/\p{Default_Ignorable_Code_Point}/gu, ''));

export function prepareFeedback(input: { chips: string[]; chosen: string[]; words: string; student: StudioStudent; others: StudioStudent[] }):
  { draft: AssistedDraft; canSave: boolean; message: string | null } {
  const allowed = new Map(input.chips.map(c => [c.trim().toLowerCase(), c]));
  const areas = input.chosen.map(c => allowed.get(c.trim().toLowerCase())).filter((c): c is string => !!c);
  const draft = assistDraft({ chips: areas, known: input.chips, words: input.words, child: input.student.name, others: input.others.filter(o => o.id !== input.student.id).map(o => o.name) });
  if (!hasWords(input.words)) return { draft, canSave: false, message: NO_WORDS };
  // P126/P147 (#474): the save is decided by the shared name key (#450) over the coach's words, minus the name parts this
  // child shares with another child. The assistant's own warning (L4) uses the same key but counts a shared first name
  // (Ria Sharma / Ria Kapoor) as another child, so it is not used here; the areas line holds only pack chips, never a name.
  if (namesOtherChild(input.words, input.student.name, input.others.filter(o => o.id !== input.student.id).map(o => o.name))) return { draft, canSave: false, message: NAMES_OTHER_CHILD };
  return { draft, canSave: !draft.empty, message: null };
}

export const toObservationDraft = (d: { id: string; batch: string; session: string; studentId: string; note: string }): ObservationDraft =>
  ({ id: d.id, batch: d.batch, session: d.session, audience: 'student', recipients: [d.studentId], note: d.note, revision: 0, status: 'draft' });
