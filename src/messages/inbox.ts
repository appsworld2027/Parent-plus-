// DEF-B3: inbox, unread state and next actions for parent messages. The database decides what the caller may see.
import type { RpcLike, Side } from './rules';
export type InboxRow = { link_id: string; student_id: string; student_name: string; side: Side; last_sender: Side | null; last_body: string | null; last_at: string | null; unread_count: number; thread_open: boolean };
export type InboxResult = { ok: true; rows: InboxRow[] } | { ok: false; reason: string; unauthorized?: boolean };
// A rejected session (HTTP 401/403, PostgREST JWT codes or wording) can never be fixed by trying again: the caller routes to sign-in instead.
export function isUnauthorized(r: { status?: number; error?: { code?: string; message?: string } | null }): boolean {
  if (r.status === 401 || r.status === 403) return true;
  const e = r.error; if (!e) return false;
  return ['PGRST301', 'PGRST302', '401', '403'].includes(String(e.code ?? '')) || /jwt|unauthori[sz]ed/i.test(e.message ?? '');
}
const unread = (r: InboxRow) => Number(r.unread_count) || 0;
export const unreadTotal = (rows: InboxRow[]) => rows.reduce((n, r) => n + unread(r), 0);
// Every alert gives a next action. Ended threads are read-only, so the action is to read, not reply.
export const nextAction = (r: InboxRow): string | null => !unread(r) ? null : r.thread_open ? `Reply to ${r.student_name}'s family` : `Read it. Messaging has ended for ${r.student_name}, so you cannot reply`;
export function todayItems(rows: InboxRow[], limit = 3) {
  const all = rows.filter(r => unread(r) > 0).sort((a, b) => +new Date(b.last_at ?? 0) - +new Date(a.last_at ?? 0));
  return { items: all.slice(0, limit), more: Math.max(0, all.length - limit), unread: unreadTotal(all) };
}
export async function loadInbox(c: RpcLike | null | undefined, side: Side): Promise<InboxResult> {
  const msg = 'Messages could not be loaded. Nothing was changed.';
  if (!c) return { ok: false, reason: 'Sign in to see your messages.', unauthorized: true }; // no client = nobody signed in (ONB-R20)
  try {
    const r = await c.rpc('list_message_inbox', {});
    if (isUnauthorized(r as never)) return { ok: false, reason: 'Sign in to see your messages.', unauthorized: true };
    if (r.error || !Array.isArray(r.data)) return { ok: false, reason: msg };
    return { ok: true, rows: (r.data as InboxRow[]).filter(x => x.side === side) };
  } catch { return { ok: false, reason: `${msg} Check the connection.` }; }
}
export async function markThreadRead(c: RpcLike | null | undefined, link: string): Promise<boolean> {
  if (!c) return false;
  try { const r = await c.rpc('mark_family_thread_read', { target_link: link }); return !r.error; } catch { return false; }
}
