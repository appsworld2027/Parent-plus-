// Today's peek at what will be taught, from the course packs, and the two small ways a library line is coloured.
import { getPack, type PackCode } from '../../curriculum';
import { todaySafePack } from '../../experience';
import { v6Course } from '../../onboarding/v6Subjects';
import { buildPlan, pickTryThis, type IdeaHistory } from '../../teaching';

type Session = { id: string; batch_id: string; starts_at: string; ends_at: string };
const packFor = (subject: string) => todaySafePack(getPack(v6Course(subject) as PackCode));
/** null when the safety gate leaves nothing for this subject yet. */
export function planFor(subject: string, session: Session): { title: string; stage: { name: string; title: string } } | null {
  const pack = packFor(subject);
  if (!pack.sessionTemplates.length) return null;
  const minutes = Math.min(240, Math.max(10, Math.round((Date.parse(session.ends_at) - Date.parse(session.starts_at)) / 60_000)));
  try {
    const plan = buildPlan({ pack, minutes, batchId: session.batch_id, sessionId: session.id });
    const next = plan.stages[1] ?? plan.stages[0];
    return { title: plan.title, stage: { name: next.kind, title: next.title } };
  } catch { return null; }
}
export function ideaFor(subject: string, coachId: string, date: string, history: IdeaHistory = []): string | null {
  return pickTryThis({ pack: packFor(subject), coachId, date, history })?.title ?? null;
}
/** A greeting around the coach's name: before, name, after. */
export function splitName(text: string, name: string): [string, string, string] {
  const at = name ? text.indexOf(name) : -1;
  return at < 0 ? [text, '', ''] : [text.slice(0, at), name, text.slice(at + name.length)];
}
/** V6 colours the end of a headline: from a mark in it, from after its first sentence ('. '), or after its first `words`. */
export function splitAccent(text: string, at: string | number): [string, string] {
  if (typeof at === 'number') {
    const w = text.split(' ');
    return w.length > at ? [`${w.slice(0, at).join(' ')}\n`, w.slice(at).join(' ')] : [text, ''];
  }
  const i = text.indexOf(at);
  if (i < 0) return [text, ''];
  return at === '. ' ? [`${text.slice(0, i + 1)}\n`, text.slice(i + 2)] : [text.slice(0, i), text.slice(i)];
}
