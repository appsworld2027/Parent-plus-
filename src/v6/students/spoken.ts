// Voice under Feedback, To parents (V6-SCR-28), without a voice note on the server (V6-R-77, 10-V6.6-CHANGES 6.7, QA-DEF-15048): the sound goes to review-words in the request and is kept nowhere,
// the words are split by child here, by the rules voice-draft used, and nothing leaves before the coach approves (V6-R-24).
import { draftRows } from '../../../supabase/functions/voice-draft/draftRows';
import { flagsOf, splitByChild } from '../../../supabase/functions/voice-draft/splitByChild';
import { isHarm, type SpokenDraft } from './onPhone';
import type { Services } from '../review/prepare';
import { partsOf } from '../review/sound';
import { safetyOfText } from '../review/sort';
import { childNamesOf } from '../../shared/childNames';
import type { WordsPart } from '../../contracts/reviewAi';
import { soundsLike } from '../../../supabase/functions/_shared/review/names';

/** Harm by the rule of the class review alone, as everywhere in V6.6: "kicked the ball" is sport, "kicked him" is not (QA-DEF-15054; P314, 29 Dec 2026). Of the older list only the wording is asked about. */
const flagged = (s: string) => { const harm = safetyOfText(s), wording = flagsOf(s).filter(f => !isHarm(f)); return harm ? [harm, ...wording] : wording; };

/** The number of each item becomes the number of its message, so a second tap or a retry sends nothing twice. */
export function spokenDraft({ academy, batch, kids, text, parts = [] }: { academy: string; batch: string; kids: { id: string; name: string }[]; text: string; /** The words as they were heard, with their marks. */ parts?: readonly WordsPart[] }, id: () => string, now = new Date()): SpokenDraft {
  // Harm that only the other listener heard makes the sentence a harm sentence, too: it is not offered to a parent.
  const worse = parts.filter(p => p.other && safetyOfText(p.other)), harmed = (s: string) => { const had = flagged(s), one = had.some(isHarm) ? undefined : worse.find(p => p.text.includes(s.trim()) || s.includes(p.text)); return one ? [safetyOfText(one.other!)!, ...had] : had; };
  const { rows } = draftRows(splitByChild(text, kids.map(k => ({ id: k.id, name: k.name })), harmed), harmed);
  // A child whose name was heard by one listener only is asked, never taken: what is approved here goes to a parent.
  const unsure = [...new Set(parts.flatMap(p => p.unsure ?? []))], other = parts.flatMap(p => p.other ?? []).sort((a, b) => Number(!!safetyOfText(b)) - Number(!!safetyOfText(a))), doubt = new Set(unsure.map(soundsLike)), unnamed = new Set(kids.filter(k => childNamesOf([k]).some(n => (typeof n === 'string' ? n : n.name).split(/\s+/).some(w => doubt.has(soundsLike(w))))).map(k => k.id));
  return { here: true, ...(unsure.length && { unsure }), ...(other.length && { other }), draftId: id(), noteId: '', academyId: academy, batchId: batch, createdAt: now.toISOString(), items: rows.map(r => ({ id: id(), studentId: r.scope === 'batch' || unnamed.has(r.studentId ?? '') ? null : r.studentId, text: r.text, nameUnclear: r.scope !== 'batch' && (!r.studentId || unnamed.has(r.studentId)), scope: r.scope ?? 'student' as const, flag: r.flag ?? null })) };
}
/** What was said. '': nothing was. Throws when the service is off, away, full or slow, or there is no connection. */
export async function heardWords(academy: string, sound: Blob, services: Pick<Services, 'words' | 'online'>, /** Gets the marks of the words of each part of the recording; none: no listener heard a word in that part. */ heard?: (parts: readonly WordsPart[]) => void): Promise<string> {
  if (!services.online()) throw new Error('Offline'); const texts: string[] = [];
  for (const p of await partsOf(sound)) texts.push(await services.words(academy, p.sound).then(a => { heard?.(a.parts ?? []); return a.text.trim(); }, e => { if ((e as { code?: unknown } | null)?.code === 'NO_WORDS') { heard?.([]); return ''; } throw e; }));
  return texts.filter(Boolean).join(' ');
}
