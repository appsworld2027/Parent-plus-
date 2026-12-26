// Reads what the identity screens need: the coach's page, what guests see of it, the classes that would be on it, and the roster's names (to keep them off).
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { loadMyPageV2, type MyPageV2 } from '../../coachpage/editorService';
import { loadChildNames, loadPublicPageV2 } from '../../coachpage/service';
import type { PageTiming, PublicPageV2 } from '../../coachpage/pageV2';
import { seen, useReturned } from '../shell/seen';
import { unconfirmed } from './actions';
import { addedOnPublish, draftTimings, linkOf, type BatchRow, type SessionRow } from './facts';

export type Batch = BatchRow & { show_on_page: boolean; page_seats: number | null; page_left_off?: boolean };
export type Identity = {
  my: MyPageV2; names: string[]; members: number; live: boolean;
  /** What guests read now; null while the page is a draft or when it could not be read. */
  published: PublicPageV2 | null;
  timings: PageTiming[]; batches: Batch[];
  /** Classes with coming sessions that Publish will put on the page. */
  adds: readonly Batch[];
  /** The public address, only while the page is live. */
  url: string | null; origin: string;
};

const origin = () => globalThis.location?.origin ?? '';
const COLUMNS = 'id,name,archived_at,show_on_page,page_seats';
/** page_left_off arrives with candidate 202612232000; until it is applied the column does not exist (42703). */
async function batchRows(academy: string) {
  const read = (columns: string) => supabase!.from('batches').select(columns).eq('academy_id', academy);
  const first = await read(`${COLUMNS},page_left_off`);
  return first.error?.code === '42703' ? read(COLUMNS) : first;
}
async function classes(academy: string | null, now: Date) {
  if (!supabase || !academy) return { batches: [] as Batch[], sessions: [] as SessionRow[] };
  const [b, s] = await Promise.all([
    batchRows(academy),
    supabase.from('class_sessions').select('batch_id,starts_at,ends_at,status').eq('academy_id', academy).gte('starts_at', now.toISOString()).lt('starts_at', new Date(now.getTime() + 14 * 86_400_000).toISOString()).order('starts_at').limit(1000),
  ]);
  if (b.error) throw b.error; if (s.error) throw s.error;
  return { batches: (b.data ?? []) as unknown as Batch[], sessions: (s.data ?? []) as SessionRow[] };
}
async function memberCount(academy: string | null) {
  if (!supabase || !academy) return 0;
  const r = await supabase.from('students').select('id', { count: 'exact', head: true }).eq('academy_id', academy).is('archived_at', null);
  return r.error ? 0 : r.count ?? 0;
}
export async function loadIdentity(academy: { id: string; timezone?: string; role?: string } | null): Promise<Identity> {
  const now = new Date(), own = academy?.role === 'owner' ? academy.id : null; // only the owner's own classes can be on their page
  const [my, names, got, members] = await Promise.all([loadMyPageV2(), loadChildNames(), classes(own, now), memberCount(own)]);
  const live = my.status === 'shared' && !!my.token;
  const published = live ? await loadPublicPageV2({ kind: 'token', ref: my.token! }) : null;
  const coming = new Set(got.sessions.filter(s => s.status === 'scheduled').map(s => s.batch_id));
  const offPage = got.batches.filter(b => !b.archived_at && !b.show_on_page && coming.has(b.id)), adds = addedOnPublish(got.batches, offPage);
  // A draft lists exactly what Publish will show.
  const next = got.batches.filter(b => b.show_on_page || adds.includes(b));
  return { my, names, members, live, published, batches: got.batches, adds,
    timings: published ? published.timings : draftTimings(next, got.sessions, academy?.timezone || 'Asia/Kolkata', names, now),
    // The published address, not the saved one: the server leaves out an address that names a child, and that link would open nothing.
    url: live ? linkOf(origin(), published?.slug ?? '', my.token!, names) : null, origin: origin() };
}
export function useIdentity() {
  const auth = useAuth(), academy = auth.academy, returned = useReturned();
  const [state, setState] = useState<{ data?: Identity; failed?: true | 'unconfirmed' }>({});
  const reload = useCallback(async () => {
    try { const data = await seen.read(`page ${academy?.id} ${academy?.role} ${academy?.timezone}`, () => loadIdentity(academy)); setState({ data }); } catch (e) { setState(s => (s.data ? s : { failed: unconfirmed(e) ? 'unconfirmed' : true })); }
  }, [academy?.id, academy?.role, academy?.timezone]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setState({}); void reload(); }, [reload]);
  useEffect(() => { if (returned) void reload(); }, [returned]); // eslint-disable-line react-hooks/exhaustive-deps -- once each time the connection is back
  return { ...state, reload, retry: () => { setState({}); void reload(); } };
}
