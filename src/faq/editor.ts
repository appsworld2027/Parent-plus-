// Editor rules (pure): THE shared public-text validator (checkPublicText, src/coachpage/index.ts, W3.0) checks each answer
// before anything is sent, so a phone number, address or claim is caught on the device. Child names need the roster, so the
// server re-checks every answer on save and on publish (candidate 1840); the server decides.
import { checkPublicText } from '../coachpage';
import { EDITABLE_INTENTS, type EditableIntent } from './types';

export const ANSWER_MAX = 300;
export function draftErrors(answers: Record<EditableIntent, string>): Partial<Record<EditableIntent, string>> {
  const out: Partial<Record<EditableIntent, string>> = {};
  for (const k of EDITABLE_INTENTS) {
    const v = answers[k] ?? '';
    if (v.length > ANSWER_MAX) { out[k] = `Keep each answer to ${ANSWER_MAX} characters.`; continue; }
    const e = checkPublicText(v, []);
    if (e) out[k] = e.message;
  }
  return out;
}
