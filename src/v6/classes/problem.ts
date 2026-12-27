// What a coach is told when something about a class could not be saved. Apart from the services that save it: the notice of waiting work needs these words on every screen.
import type { AppTextKey } from '../../library';
import { asksForAnswer, tooMany } from '../../shared/nameAnswers';

/** Nobody can say yet whether a change was saved: its answer got lost, and the class cannot be read. */
export class NotKnown extends Error {}
/** Why a write was refused, as a line of the library. */
export function problem(e: unknown): AppTextKey {
  if (e instanceof NotKnown) return 'classes.not-known'; const code = String((e as { code?: unknown } | null)?.code ?? '');
  if (tooMany(e)) return 'classes.too-many-messages'; if (asksForAnswer(e)) return 'names.answer-first'; if (/cannot name a child/.test(String((e as { message?: unknown } | null)?.message ?? ''))) return 'classes.names-a-child';
  return code === '42501' ? 'classes.not-allowed' : ['P0409', '40001', '22023'].includes(code) ? 'classes.changed-meanwhile' : code === '23505' ? 'classes.same-time' : 'classes.not-saved';
}
