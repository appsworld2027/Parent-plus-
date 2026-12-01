// DEF-B3 / DEF-B2 service rules: inbox summary, next actions, read marking, duplicate-safe report receipts. Fictional data only.
import { describe, expect, it } from 'vitest';
import { loadInbox, markThreadRead, nextAction, todayItems, unreadTotal, type InboxRow } from '../src/messages/inbox';
import { reportThread, type RpcLike } from '../src/messages/rules';
const row = (o: Partial<InboxRow>): InboxRow => ({ link_id: 'l1', student_id: 's1', student_name: 'Asha Fictional', side: 'coach', last_sender: 'parent', last_body: 'Hi', last_at: '2026-12-01T10:00:00Z', unread_count: 1, thread_open: true, ...o });
const rpc = (r: { data?: unknown; error?: unknown } | 'throw') => { const calls: [string, unknown][] = []; const c: RpcLike & { calls: typeof calls } = { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new Error('offline'); return { data: r.data ?? null, error: (r.error as any) ?? null }; } }; return c; };
describe('inbox rules', () => {
  it('B3 unread total counts only unread, coerces string counts from the database', () => { expect(unreadTotal([row({ unread_count: 2 }), row({ link_id: 'l2', unread_count: '3' as any }), row({ link_id: 'l3', unread_count: 0 })])).toBe(5); expect(unreadTotal([])).toBe(0); });
  it('B3 every alert gives a next action: reply when open, read-only wording when messaging has ended', () => {
    expect(nextAction(row({}))).toBe("Reply to Asha Fictional's family");
    expect(nextAction(row({ thread_open: false }))).toContain('Messaging has ended');
    expect(nextAction(row({ unread_count: 0 }))).toBeNull();
  });
  it('B3 today items: unread only, newest first, capped, with the number left over', () => {
    const rows = [row({ link_id: 'a', last_at: '2026-12-01T09:00:00Z' }), row({ link_id: 'b', last_at: '2026-12-01T11:00:00Z' }), row({ link_id: 'c', unread_count: 0 }), row({ link_id: 'd', last_at: '2026-12-01T10:00:00Z' }), row({ link_id: 'e', last_at: '2026-12-01T08:00:00Z' })];
    const t = todayItems(rows, 3); expect(t.items.map(x => x.link_id)).toEqual(['b', 'd', 'a']); expect(t.more).toBe(1); expect(t.unread).toBe(4);
    expect(todayItems([], 3)).toEqual({ items: [], more: 0, unread: 0 });
  });
  it('B3 loadInbox calls the inbox function, returns coach rows only, and reports failures readably', async () => {
    const c = rpc({ data: [row({}), row({ link_id: 'p', side: 'parent' })] }); const r = await loadInbox(c, 'coach'); expect(c.calls).toEqual([['list_message_inbox', {}]]); expect(r.ok && r.rows.map(x => x.link_id)).toEqual(['l1']);
    for (const bad of [rpc({ error: { message: 'x' } }), rpc('throw'), rpc({ data: 'nope' })]) { const f = await loadInbox(bad, 'coach'); expect(f.ok).toBe(false); if (!f.ok) expect(f.reason.length).toBeGreaterThan(5); }
    expect((await loadInbox(null, 'coach')).ok).toBe(false);
  });
  it('B3 markThreadRead calls once with the link and never throws', async () => {
    const c = rpc({ data: true }); expect(await markThreadRead(c, 'l1')).toBe(true); expect(c.calls).toEqual([['mark_family_thread_read', { target_link: 'l1' }]]);
    expect(await markThreadRead(rpc('throw'), 'l1')).toBe(false); expect(await markThreadRead(null, 'l1')).toBe(false);
  });
});
describe('report receipt (DEF-B2, MS-13, MS-14)', () => {
  const receipt = [{ reference: 'PP-0A1B2C3D', created_at: '2026-12-01T10:00:00Z', duplicate: false }];
  it('sends the reason with a request key and confirms only when the database returns a reference', async () => {
    const c = rpc({ data: receipt }); const r = await reportThread(c, 'l1', ' Pressure to pay ', 'key-1'); expect(c.calls).toEqual([['submit_family_thread_report', { target_link: 'l1', reason_in: 'Pressure to pay', request_key_in: 'key-1' }]]);
    expect(r).toEqual({ ok: true, reference: 'PP-0A1B2C3D', duplicate: false });
  });
  it('no reference back means no confirmation (the app must not claim receipt)', async () => { for (const data of [null, [], [{}]]) { const r = await reportThread(rpc({ data }), 'l1', 'x', 'k'); expect(r.ok).toBe(false); } });
  it('invalid reason never reaches the database; failure and offline give a readable retry message', async () => {
    const bad = rpc({}); expect((await reportThread(bad, 'l1', '  ', 'k')).ok).toBe(false); expect(bad.calls).toHaveLength(0);
    for (const c of [rpc({ error: { message: 'x' } }), rpc('throw'), null]) { const r = await reportThread(c as any, 'l1', 'x', 'k'); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason.length).toBeGreaterThan(5); }
  });
});
