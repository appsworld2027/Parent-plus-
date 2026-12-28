// "Keep on phone": the sound itself is in this phone's store already (src/v6/record/store.ts). Recordings gets a row that says it is there: words only, no file, no path (6.3, purpose `review`).
import { keepCapture } from '../outbox';
import type { DraftSound, ReviewClass } from './draft';

/** The ids that have their row. One that was refused would stand nowhere: its sound does not stay. */
export async function keepSoundRows({ owner, academy, about, mode, title, sounds }: { owner: string; academy: string; about: ReviewClass; mode: 'audio' | 'file'; title: string; sounds: readonly DraftSound[] }): Promise<ReadonlySet<string>> {
  const there = new Set<string>(); for (const s of sounds) try { await keepCapture({ owner, academy, capture: { id: s.id, academy, session: about.session, mode, purpose: 'review', title: [...title].slice(0, 80).join(''), seconds: Math.round(s.seconds), has_sound: true, from_file: s.fromFile }, lines: [], skills: [], reflections: [], shown: { batch: about.batch, className: about.name, startsAt: about.startsAt, children: {}, at: new Date().toISOString() } }); there.add(s.id); } catch { /* not in the list */ } return there;
}
