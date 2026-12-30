// The library's words for the coach's type: the copy in the app, or the newer one the founders published.
import { useEffect, useState } from 'react';
import { loadCoachType, type CoachTypeEntry, type CoachTypeId } from '../../curriculum/lessons';
import { loadCoachTypeWords } from '../../library';

const WAIT_MS = 3000;
/** Read once while the app is open, so a screen that opens again has its words at once. */
const read = new Map<CoachTypeId, CoachTypeEntry>();
export const entryNow = (type: CoachTypeId | null): CoachTypeEntry | undefined => (type ? read.get(type) : undefined);
/** null: the file could not be fetched (or took too long), so V6's own words stay. */
export async function coachEntry(type: CoachTypeId, wait = WAIT_MS): Promise<CoachTypeEntry | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const entry = await Promise.race([loadCoachTypeWords().then(words => words[type]), new Promise<null>(done => { timer = setTimeout(() => done(null), wait); })]);
    // Nobody waits for the database: the app's own words stand now, the founders' newer copy from the next opening.
    if (entry) { read.set(type, entry); void loadCoachType(entry).then(newest => { read.set(type, newest); }, () => undefined); }
    return entry;
  } catch { return null; } finally { if (timer) clearTimeout(timer); }
}
/** `ready` is false only until the first answer, so a card never changes its words in front of the coach. When the type changes, the earlier words stay until the new ones are here. */
export function useCoachEntry(type: CoachTypeId | null): { entry: CoachTypeEntry | null; ready: boolean } {
  const [got, setGot] = useState<{ entry: CoachTypeEntry | null } | null>(null), now = entryNow(type);
  useEffect(() => { void loadCoachTypeWords().catch(() => undefined); }, []); // on its way while Today still reads the coach's facts
  useEffect(() => { if (!type) return; let live = true; void (async () => { const entry = entryNow(type) ?? await coachEntry(type); if (live) setGot({ entry }); })(); return () => { live = false; }; }, [type]);
  return { entry: got ? got.entry : now ?? null, ready: !!now || !!got }; // what is shown stays while the screen is open, also when a newer copy arrives
}
