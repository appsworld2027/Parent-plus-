// V6-SCR-50: what waits. A failed read is never "nothing waits".
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { anythingWaits, countEnquiries, loadWaiting } from '../src/v6/growth/notifWaiting';

const client = (tables: Record<string, unknown>) => { const asked: string[] = []; return { asked, rpc: async (name: string) => { asked.push(name); return (tables[name] ?? { data: [], error: null }) as { data: unknown; error: unknown }; }, from: (name: string) => { asked.push(name); const q: any = new Proxy({}, { get: (_, k) => k === 'then' ? (ok: any) => Promise.resolve(tables[name] ?? { data: [], error: null, count: 0 }).then(ok) : () => q }); return q; } }; };
describe('what waits', () => {
  it('counts only drafts still waiting, and new enquiries', async () => {
    const c = client({ voice_drafts: { data: [{ voice_draft_items: [{ status: 'pending' }, { status: 'sent' }] }, { voice_draft_items: [{ status: 'pending' }] }], error: null }, visitor_requests: { count: 1, error: null } });
    const w = await loadWaiting('a1', false, c); expect(w).toEqual({ updates: 2, enquiries: 1, joins: 0, urgent: [], messages: [], connects: [], saved: [], returned: [], roles: [], page: null, off: [], news: 0 }); expect(anythingWaits(w)).toBe(true); expect(c.asked).not.toContain('owner_notices'); for (const own of ['v6_role_requests', 'list_academy_link_requests', 'get_coach_parent_requests', 'v6_waiting_for_owner']) expect(c.asked).not.toContain(own); expect(c.asked).toContain('v6_given_back');
  });
  it('a coach asking to join waits for the owner, and lights the bell on its own', async () => {
    const w = await loadWaiting('a1', true, client({ list_academy_link_requests: { data: [{ id: 'r1' }, { id: 'r2' }], error: null } })); expect(w).toMatchObject({ joins: 2, updates: 0, enquiries: 0 }); expect(anythingWaits(w)).toBe(true);
  });
  it('before the database knows about requests to join, nothing else is lost; any other failure is a failure', async () => {
    expect((await loadWaiting('a1', true, client({ visitor_requests: { count: 1, error: null }, list_academy_link_requests: { data: null, error: { code: 'PGRST202' } } })))).toMatchObject({ joins: 0, enquiries: 1 });
    await expect(loadWaiting('a1', true, client({ list_academy_link_requests: { data: null, error: { code: '57014' } } }))).rejects.toBeTruthy();
  });
  it('a parent’s unread message waits for the coach, newest first, and lights the bell on its own; read ones and the parent’s side do not', async () => {
    const row = (id: string, unread_count: number, last_at: string, side = 'coach') => ({ link_id: id, student_id: `k${id}`, student_name: 'Fictional Aarav', side, last_sender: 'parent', last_body: 'x', last_at, unread_count, thread_open: true });
    const w = await loadWaiting('a1', false, client({ list_message_inbox: { data: [row('l1', 1, '2026-12-20T00:00:00Z'), row('l2', 2, '2026-12-21T00:00:00Z'), row('l3', 0, '2026-12-22T00:00:00Z'), row('l4', 1, '2026-12-22T00:00:00Z', 'parent')], error: null } }));
    expect(w.messages.map(m => m.link_id)).toEqual(['l2', 'l1']); expect(anythingWaits(w)).toBe(true);
  });
  it('for the owner: a parent asking to connect, and a message a coach saved; each lights the bell on its own', async () => {
    const w = await loadWaiting('a1', true, client({ get_coach_parent_requests: { data: [{ id: 'q1', student_id: 'k2', student_name: 'Fictional Mira', guardian_email: 'p@example.test' }], error: null } })); expect(w.connects).toEqual([{ id: 'q1', student: 'k2', name: 'Fictional Mira' }]); expect(anythingWaits(w)).toBe(true);
    const c = client({ v6_waiting_for_owner: { data: [{ id: 'n1', batch_id: 'b1', note: 'x', audience: 'batch', student_ids: [] }], error: null } }), s = await loadWaiting('a1', true, c); expect(s.saved.map(n => n.id)).toEqual(['n1']); expect(anythingWaits(s)).toBe(true); expect(c.asked).not.toContain('v6_given_back');
  });
  it('for the coach who wrote it: a message the owner did not send', async () => {
    const w = await loadWaiting('a1', false, client({ v6_given_back: { data: [{ id: 'n2', batch_id: 'b1', note: 'x', audience: 'batch', student_ids: [] }], error: null } })); expect(w.returned.map(n => n.id)).toEqual(['n2']); expect(anythingWaits(w)).toBe(true);
  });
  it('for the owner: a coach who asked for another role lights the bell on its own', async () => {
    const w = await loadWaiting('a1', true, client({ v6_role_requests: { data: [{ id: 'q1', name: 'Fictional Neha', asked_at: 'x' }], error: null } })); expect(w.roles).toEqual([{ id: 'q1', name: 'Fictional Neha' }]); expect(anythingWaits(w)).toBe(true);
  });
  for (const f of ['get_my_coach_page', 'v6_role_requests', 'get_coach_parent_requests', 'v6_waiting_for_owner']) it(`a failure in ${f} is a failure`, async () => { await expect(loadWaiting('a1', true, client({ [f]: { data: null, error: { code: '57014' } } }))).rejects.toBeTruthy(); });
  it('messages that cannot be read are a failure, never "nothing waits"', async () => { await expect(loadWaiting('a1', false, client({ list_message_inbox: { data: null, error: { code: 'x' } } }))).rejects.toBeTruthy(); });
  it('something taken off the public page, or the page gone off, waits until the coach publishes again', async () => {
    const page = (status: string, ...fields: string[]) => loadWaiting('a1', true, client({ get_my_coach_page: { data: { status, removed: fields.map(field => ({ field, reason: 'Do not name children.' })) }, error: null } }));
    const live = await page('shared', 'area'); expect(live.page).toBe('taken'); expect(anythingWaits(live)).toBe(true);
    const off = await page('off', 'activity', 'area'); expect(off.page).toBe('off'); expect(anythingWaits(off)).toBe(true);
    expect((await page('off', 'area')).page, 'the coach took the page off themselves').toBeNull(); expect((await page('shared')).page).toBeNull();
  });
  it('a coach in somebody else’s academy cannot open that page, so nothing waits and it is not asked; an admin can', async () => {
    const c = client({ get_my_coach_page: { data: { status: 'shared', removed: [{ field: 'area' }] }, error: null } });
    const coach = await loadWaiting('a1', false, c); expect(coach.page).toBeNull(); expect(anythingWaits(coach)).toBe(false); expect(c.asked).not.toContain('get_my_coach_page');
    expect((await loadWaiting('a1', false, c, true)).page).toBe('taken');
  });
  it('words of Voice on this phone wait too (QA-DEF-15048)', async () => { const w = await loadWaiting('a1', false, client({}), undefined, undefined, async () => [{ items: [1, 2] }]); expect(w.updates).toBe(2); expect(anythingWaits(w)).toBe(true); });
  it('nothing waits', async () => expect(anythingWaits(await loadWaiting('a1', true, client({})))).toBe(false));
  for (const t of ['voice_drafts', 'visitor_requests', 'owner_notices']) it(`a failure in ${t} is a failure`, async () => { await expect(loadWaiting('a1', true, client({ [t]: { data: null, error: { code: 'x' } } }))).rejects.toBeTruthy(); });
  it('no connection is a failure', async () => { await expect(countEnquiries(null)).rejects.toThrow(); });
});
