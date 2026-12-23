// V6-SCR-50: what waits. A failed read is never "nothing waits".
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { anythingWaits, countEnquiries, loadWaiting } from '../src/v6/growth/notifWaiting';

const client = (tables: Record<string, unknown>) => { const asked: string[] = []; return { asked, from: (name: string) => { asked.push(name); const q: any = new Proxy({}, { get: (_, k) => k === 'then' ? (ok: any) => Promise.resolve(tables[name] ?? { data: [], error: null, count: 0 }).then(ok) : () => q }); return q; } }; };
describe('what waits', () => {
  it('counts only drafts still waiting, and new enquiries', async () => {
    const c = client({ voice_drafts: { data: [{ voice_draft_items: [{ status: 'pending' }, { status: 'sent' }] }, { voice_draft_items: [{ status: 'pending' }] }], error: null }, visitor_requests: { count: 1, error: null } });
    const w = await loadWaiting('a1', false, c); expect(w).toEqual({ updates: 2, enquiries: 1, urgent: [] }); expect(anythingWaits(w)).toBe(true); expect(c.asked).not.toContain('owner_notices');
  });
  it('nothing waits', async () => expect(anythingWaits(await loadWaiting('a1', true, client({})))).toBe(false));
  for (const t of ['voice_drafts', 'visitor_requests', 'owner_notices']) it(`a failure in ${t} is a failure`, async () => { await expect(loadWaiting('a1', true, client({ [t]: { data: null, error: { code: 'x' } } }))).rejects.toBeTruthy(); });
  it('no connection is a failure', async () => { await expect(countEnquiries(null)).rejects.toThrow(); });
});
