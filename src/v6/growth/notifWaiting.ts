// What waits for this coach: messages from parents, updates to approve, enquiries from the page, and (owner only) coaches asking to join and an urgent support case. Counts and references; a message brings the child's name, for its own coach only, and nothing shows its words.
// Today and the bell can use the same read: `anythingWaits`.
import { supabase } from '../../auth/client';
import { loadInbox, todayItems, type InboxRow } from '../../messages/inbox';
import { loadOwnerNotices, type OwnerNotice } from '../../today/ownerNotices';

type Client = { from: (table: string) => any; rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type Waiting = { updates: number; enquiries: number; joins: number; urgent: OwnerNotice[]; /** Conversations with something unread, newest first. */ messages: InboxRow[] };
export const anythingWaits = (w: Waiting) => w.updates + w.enquiries + w.joins + w.urgent.length + w.messages.length > 0;

/** New enquiries only; the database gives a coach their own page's and nobody else's. */
export async function countEnquiries(client: Client | null = supabase): Promise<number> {
  if (!client) throw new Error('Client unavailable');
  const r = await client.from('visitor_requests').select('id', { count: 'exact', head: true }).eq('status', 'new');
  if (r.error) throw r.error;
  return r.count ?? 0;
}
/** Any read that fails fails the whole answer: "All caught up" is said only when it is known. */
export async function loadWaiting(academyId: string, owner: boolean, client: Client | null = supabase): Promise<Waiting> {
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
  const [updates, enquiries, joins, urgent, messages] = await Promise.all([drafts(), countEnquiries(client), owner ? askingToJoin() : 0, owner ? loadOwnerNotices(client, academyId) : [], unread()]);
  return { updates, enquiries, joins, urgent, messages };
}
