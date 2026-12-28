// "Keep on phone": the sound itself is in this phone's store already (src/v6/record/store.ts). Recordings gets a row that says it is there: words only, no file, no path (6.3, purpose `review`).
import { keepCapture } from '../outbox';
import type { DraftSound, ReviewClass } from './draft';

/** False: a row was refused, so that the sound would stand nowhere. */
export async function keepSoundRows({ owner, academy, about, mode, title, sounds }: { owner: string; academy: string; about: ReviewClass; mode: 'audio' | 'file'; title: string; sounds: readonly DraftSound[] }): Promise<boolean> {
  try { for (const s of sounds) await keepCapture({ owner, academy, capture: { id: s.id, academy, session: about.session, mode, purpose: 'review', title: [...title].slice(0, 80).join(''), seconds: Math.round(s.seconds), has_sound: true, from_file: s.fromFile }, lines: [], skills: [], reflections: [], shown: { batch: about.batch, className: about.name, startsAt: about.startsAt, children: {}, at: new Date().toISOString() } }); return true; } catch { return false; }
}
