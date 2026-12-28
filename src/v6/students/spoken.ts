// Voice under Feedback, To parents (V6-SCR-28), without a voice note on the server (V6-R-77, 10-V6.6-CHANGES 6.7, QA-DEF-15048): the sound goes to review-words in the request and is kept nowhere,
// the words are split by child here, by the very rules voice-draft used, and nothing leaves before the coach approves (V6-R-24).
import { draftRows } from '../../../supabase/functions/voice-draft/draftRows';
import { splitByChild } from '../../../supabase/functions/voice-draft/splitByChild';
import type { SpokenDraft } from './onPhone';
import type { Services } from '../review/prepare';
import { partsOf } from '../review/sound';

/** The number of each item becomes the number of its message, so a second tap or a retry sends nothing twice. */
export function spokenDraft({ academy, batch, kids, text }: { academy: string; batch: string; kids: { id: string; name: string }[]; text: string }, id: () => string, now = new Date()): SpokenDraft {
  const { rows } = draftRows(splitByChild(text, kids.map(k => ({ id: k.id, name: k.name }))));
  return { here: true, draftId: id(), noteId: '', academyId: academy, batchId: batch, createdAt: now.toISOString(), items: rows.map(r => ({ id: id(), studentId: r.scope === 'batch' ? null : r.studentId, text: r.text, nameUnclear: !r.studentId && r.scope !== 'batch', scope: r.scope ?? 'student' as const, flag: r.flag ?? null })) };
}
/** What was said. '': nothing was. Throws when the service is off, away, full or slow, or there is no connection. */
export async function heardWords(academy: string, sound: Blob, services: Pick<Services, 'words' | 'online'>): Promise<string> {
  if (!services.online()) throw new Error('Offline'); const texts: string[] = [];
  for (const p of await partsOf(sound)) texts.push(await services.words(academy, p.sound).then(a => a.text.trim(), e => { if ((e as { code?: unknown } | null)?.code === 'NO_WORDS') return ''; throw e; }));
  return texts.filter(Boolean).join(' ');
}
