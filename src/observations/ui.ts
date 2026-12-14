// Feedback studio view-model (W4 lane L11; requirements 14.02, 14.03, 15.03, 14.04). Pure: no React, no I/O, no clock.
// The studio screen (FeedbackStudio.tsx) shows L3's chips/prompts and L4's assistant draft; this file decides what may be
// saved. Privacy (AGENTS.md A8): a draft is for one child, never names another child, and is saved through the existing
// V4 observation path with status 'draft' (approval happens in Review, never here).
import { assistDraft, namesOtherChild, type AssistedDraft } from './assistant';
import type { ObservationDraft } from './model';

export type StudioStudent = { id: string; name: string };
export const NO_WORDS = 'Write what you saw first. Nothing is written for you.';
export const NAMES_OTHER_CHILD = 'This note seems to name another child. Remove the name: each family sees only their own child.';
export const SAVE_FAILED = 'Could not save the draft. Check your connection and try again.';

const hasWords = (v: string) => /[\p{L}\p{N}]/u.test(v.replace(/\p{Default_Ignorable_Code_Point}/gu, ''));

export function prepareFeedback(input: { chips: string[]; chosen: string[]; words: string; student: StudioStudent; others: StudioStudent[] }):
  { draft: AssistedDraft; canSave: boolean; message: string | null } {
  const allowed = new Map(input.chips.map(c => [c.trim().toLowerCase(), c]));
  const areas = input.chosen.map(c => allowed.get(c.trim().toLowerCase())).filter((c): c is string => !!c);
  const draft = assistDraft({ chips: areas, known: input.chips, words: input.words, child: input.student.name, others: input.others.filter(o => o.id !== input.student.id).map(o => o.name) });
  if (!hasWords(input.words)) return { draft, canSave: false, message: NO_WORDS };
  // P126/P147 (#474), D-V4P-L11-08: one rule, namesOtherChild in assistant.ts (#450 name key minus this child's own name
  // parts), checked on the coach's words; the assistant's warning uses the same rule on the whole draft.
  if (namesOtherChild(input.words, input.student.name, input.others.filter(o => o.id !== input.student.id).map(o => o.name))) return { draft, canSave: false, message: NAMES_OTHER_CHILD };
  return { draft, canSave: !draft.empty, message: null };
}

export const toObservationDraft = (d: { id: string; batch: string; session: string; studentId: string; note: string }): ObservationDraft =>
  ({ id: d.id, batch: d.batch, session: d.session, audience: 'student', recipients: [d.studentId], note: d.note, revision: 0, status: 'draft' });
