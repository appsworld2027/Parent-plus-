// Reads what the identity screens need: the coach's page, what guests see of it, the classes that would be on it, and the roster's names (to keep them off).
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { loadMyPageV2, type MyPageV2 } from '../../coachpage/editorService';
import { loadChildNames, loadPublicPageV2 } from '../../coachpage/service';
import type { PageTiming, PublicPageV2 } from '../../coachpage/pageV2';
import { draftTimings, linkOf, type BatchRow, type SessionRow } from './facts';

export type Batch = BatchRow & { show_on_page: boolean; page_seats: number | null };
export type Identity = {
  my: MyPageV2; names: string[]; members: number; live: boolean;
  /** What guests read now; null while the page is a draft or when it could not be read. */
  published: PublicPageV2 | null;
  timings: PageTiming[]; batches: Batch[];
  /** Classes with coming sessions that guests cannot see yet. */
  offPage: Batch[];
  /** The public address, only while the page is live. */
  url: string | null; origin: string;
};

const origin = () => globalThis.location?.origin ?? '';
async function classes(academy: string | null, now: Date) {
  if (!supabase || !academy) return { batches: [] as Batch[], sessions: [] as SessionRow[] };
  const [b, s] = await Promise.all([
    supabase.from('batches').select('id,name,archived_at,show_on_page,page_seats').eq('academy_id', academy),
    supabase.from('class_sessions').select('batch_id,starts_at,ends_at,status').eq('academy_id', academy).gte('starts_at', now.toISOString()).lt('starts_at', new Date(now.getTime() + 14 * 86_400_000).toISOString()).order('starts_at').limit(1000),
  ]);
  if (b.error) throw b.error; if (s.error) throw s.error;
  return { batches: (b.data ?? []) as Batch[], sessions: (s.data ?? []) as SessionRow[] };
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
  return { my, names, members, live, published, batches: got.batches,
    timings: published ? published.timings : draftTimings(got.batches, got.sessions, academy?.timezone || 'Asia/Kolkata', names, now),
    offPage: got.batches.filter(b => !b.archived_at && !b.show_on_page && coming.has(b.id)),
    url: live ? linkOf(origin(), my.v2.slug, my.token!) : null, origin: origin() };
}
export function useIdentity() {
  const auth = useAuth(), academy = auth.academy;
  const [state, setState] = useState<{ data?: Identity; failed?: boolean }>({});
  const reload = useCallback(async () => {
    try { const data = await loadIdentity(academy); setState({ data }); } catch { setState(s => (s.data ? s : { failed: true })); }
  }, [academy?.id, academy?.role, academy?.timezone]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setState({}); void reload(); }, [reload]);
  return { ...state, reload, retry: () => { setState({}); void reload(); } };
}
