// The library's words for the coach's type: the copy in the app, or the newer one the founders published.
import { useEffect, useState } from 'react';
import { loadCoachType, type CoachTypeEntry, type CoachTypeId } from '../../curriculum';
import { loadCoachTypeWords } from '../../library';

const WAIT_MS = 3000;
/** null: the file could not be fetched (or took too long), so V6's own words stay. */
export async function coachEntry(type: CoachTypeId, wait = WAIT_MS): Promise<CoachTypeEntry | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([loadCoachTypeWords().then(words => loadCoachType(words[type])), new Promise<null>(done => { timer = setTimeout(() => done(null), wait); })]); } catch { return null; } finally { if (timer) clearTimeout(timer); }
}
/** `ready` is false only the first time, so a card never changes its words in front of the coach. When the type changes, the earlier words stay until the new ones are here. */
export function useCoachEntry(type: CoachTypeId | null): { entry: CoachTypeEntry | null; ready: boolean } {
  const [read, setRead] = useState<{ entry: CoachTypeEntry | null } | null>(null);
  useEffect(() => { if (!type) return; let live = true; void coachEntry(type).then(entry => { if (live) setRead({ entry }); }); return () => { live = false; }; }, [type]);
  return { entry: read?.entry ?? null, ready: !!read };
}
