// What waits for this coach: messages from parents, updates to approve, enquiries from the page, a message the owner gave back, and (owner only) parents asking to connect, messages a coach saved, coaches asking to join or for another role, and an urgent support case. Counts and references; a message brings the child's name, for its own coach only, and nothing shows its words.
// Today and the bell can use the same read: `anythingWaits`.
import { supabase } from '../../auth/client';
import { pageTrouble } from '../identity/facts';
import { loadInbox, todayItems, type InboxRow } from '../../messages/inbox';
import { returnedToMe, savedForOwner, type SavedNote } from '../students/ownerReview';
import { batchNames } from '../../staff/staffBatches';
import type { OffClass } from './offClasses';
import { loadOwnerNotices, type OwnerNotice } from '../../today/ownerNotices';

type Client = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type Waiting = { updates: number; enquiries: number; joins: number; urgent: OwnerNotice[]; /** Conversations with something unread, newest first. */ messages: InboxRow[];
  connects: { id: string; student: string; name: string }[]; /** Approved by a coach, for the owner to send; oldest first. */ saved: SavedNote[]; /** The coach's own, not sent by the owner. */ returned: SavedNote[]; /** Coaches who asked the owner for another role. */ roles: { id: string; name: string }[]; /** Something was taken off their public page, or the page went off. */ page: 'taken' | 'off' | null;
  /** The coach's own classes to come that the owner cancelled, moved or put back on, soonest first, and how many of them the coach has not read here yet. */ off: OffClass[]; news: number };
export const anythingWaits = (w: Waiting) => w.updates + w.enquiries + w.joins + w.urgent.length + w.messages.length + w.connects.length + w.saved.length + w.returned.length + w.roles.length + w.news > 0 || !!w.page;

/** New enquiries only; the database gives a coach their own page's and nobody else's. */
export async function countEnquiries(client: Client | null = supabase): Promise<number> {
  if (!client) throw new Error('Client unavailable');
  const r = await client.from('visitor_requests').select('id', { count: 'exact', head: true }).eq('status', 'new');
  if (r.error) throw r.error;
  return r.count ?? 0;
}
/** Any read that fails fails the whole answer: "All caught up" is said only when it is known. */
export async function loadWaiting(academyId: string, owner: boolean, client: Client | null = supabase, /** They can open Your coaching page: the owner and an admin. */ managesPage = owner, /** For a coach of the academy: how many of these they have not read yet. */ fresh?: (off: OffClass[]) => Promise<number>, /** Words of Voice that wait on this phone. */ spoken?: () => Promise<{ items: unknown[] }[]>): Promise<Waiting> {
  if (!client) throw new Error('Client unavailable');
  const drafts = async () => {
    const r = await client.from('voice_drafts').select('id,voice_draft_items!inner(id,status)').eq('academy_id', academyId).eq('status', 'draft').eq('voice_draft_items.status', 'pending').order('created_at').limit(500);
    if (r.error) throw r.error;
    return ((r.data ?? []) as { voice_draft_items?: { status: string }[] }[]).reduce((n, d) => n + (d.voice_draft_items ?? []).filter(i => i.status === 'pending').length, 0);
  };
  const askingToJoin = async () => {
    const r = await client.rpc('list_academy_link_requests', { target_academy: academyId });
    if (r.error) { if ((r.error as { code?: string }).code === 'PGRST202') return 0; throw r.error; } // the database does not know these requests yet: there are none
    return Array.isArray(r.data) ? r.data.length : 0;
  };
  const unread = async () => { const r = await loadInbox(client as never, 'coach'); if (!r.ok) throw new Error(r.reason); return todayItems(r.rows, Infinity).items; };
  const asking = async () => {
    const r = await client.rpc('get_coach_parent_requests', { target_academy: academyId }); if (r.error) throw r.error;
    return ((r.data ?? []) as { id: string; student_id: string; student_name: string }[]).map(q => ({ id: q.id, student: q.student_id, name: q.student_name })); // not the parent's name or address
  };
  const askingRole = async () => {
    const r = await client.rpc('v6_role_requests', { p_academy: academyId }); if (r.error) throw r.error;
    return (Array.isArray(r.data) ? r.data as { id: string; name: string }[] : []).map(q => ({ id: q.id, name: q.name }));
  };
  const trouble = async () => {
    const r = await client.rpc('get_my_coach_page'); if (r.error) throw r.error;
    const m = r.data as { status?: string; removed?: { field: string }[] } | null; return pageTrouble(m?.status, m?.removed);
  };
  const changed = async (): Promise<OffClass[]> => {
    const now = new Date(), r = await client.from('class_sessions').select('id,batch_id,starts_at,status,notice_state').eq('academy_id', academyId).in('status', ['cancelled', 'scheduled']).or('status.eq.cancelled,notice_state.in.(sent,not_sent)').gt('starts_at', now.toISOString()).order('starts_at').limit(100); if (r.error) throw r.error;
    const rows = ((r.data ?? []) as { id: string; batch_id: string; starts_at: string; status: string; notice_state?: string | null }[]).filter(s => (s.status === 'cancelled' || (s.status === 'scheduled' && ['sent', 'not_sent'].includes(s.notice_state ?? ''))) && Date.parse(s.starts_at) > now.getTime()); if (!rows.length) return [];
    const b = await batchNames(academyId, () => client.from('batches').select('id,name').eq('academy_id', academyId)); if (b.error) throw b.error; const names = new Map((b.data ?? []).map(x => [x.id, x.name]));
    return rows.filter(s => names.has(s.batch_id)).map(s => ({ id: s.id, name: names.get(s.batch_id)!, at: s.starts_at, ...(s.status === 'scheduled' ? { on: true as const } : {}) }));
  };
  const notes = client as unknown as Parameters<typeof savedForOwner>[1];
  const [onServer, enquiries, joins, urgent, messages, connects, saved, returned, roles, page, off] = await Promise.all([drafts(), countEnquiries(client), owner ? askingToJoin() : 0, owner ? loadOwnerNotices(client, academyId) : [], unread(), owner ? asking() : [], owner ? savedForOwner(academyId, notes) : [], owner ? [] : returnedToMe(academyId, notes), owner ? askingRole() : [], managesPage ? trouble() : null, fresh && !owner && !managesPage ? changed() : []]);
  const updates = onServer + (spoken ? await spoken() : []).reduce((n, d) => n + d.items.length, 0);
  return { updates, enquiries, joins, urgent, messages, connects, saved, returned, roles, page, off, news: off.length ? await fresh!(off) : 0 };
}
