// The little these screens read that the memory itself does not hold: who was there on one date, and the coach's lines that belong to no class.
import { useEffect, useState } from 'react';
import { supabase } from '../../../auth/client';
import type { MyTeachingRow } from '../../../contracts/classReview';
import { seen, useReturned } from '../../shell/seen';
import { loadTeaching } from '../service';

export type There = { here: number; away: number };
/** null: attendance was not taken, or cannot be read. */
export async function loadThere(academy: string, session: string): Promise<There | null> {
  if (!supabase) return null; const r = await supabase.from('attendance').select('status').eq('academy_id', academy).eq('session_id', session); if (r.error) throw r.error;
  const all = (r.data ?? []) as { status: string }[], here = all.filter(m => m.status === 'present' || m.status === 'late').length;
  return all.length ? { here, away: all.length - here } : null;
}
/** Beside what is on the screen already: a line that cannot be read is left out and nothing else waits for it. */
export function useThere(academy: string, session: string | undefined): There | null {
  const key = `there ${academy} ${session}`, returned = useReturned(), [read, setRead] = useState<{ key: string; there: There | null } | null>(null);
  useEffect(() => { if (!academy || !session) return; let live = true; void seen.read(key, () => loadThere(academy, session)).then(there => { if (live) setRead({ key, there }); }, () => undefined); return () => { live = false; }; }, [academy, session, key, returned]);
  return read?.key === key ? read.there : null;
}
/** `after`: read again when the memory was. null while it is on its way; `failed`: it could not be read. Asked for one coach: another one in the same browser starts with nothing. */
export function useTeaching(owner: string, academy: string, after: unknown): { rows: MyTeachingRow[] | null; failed: boolean } {
  const key = `${owner} ${academy}`, returned = useReturned(), [read, setRead] = useState<{ key: string; rows: MyTeachingRow[] | null } | null>(null);
  useEffect(() => { if (!owner || !academy || !after) return; let live = true; void seen.read(`memory teaching ${key}`, () => loadTeaching(academy)).then(rows => { if (live) setRead({ key, rows }); }, () => { if (live) setRead(now => (now?.key === key && now.rows ? now : { key, rows: null })); }); return () => { live = false; }; }, [owner, academy, key, after, returned]);
  const mine = read?.key === key ? read : null; return { rows: mine?.rows ?? null, failed: !!mine && !mine.rows };
}
