// The coach's draft of the page shows the classes as guests will read them: with the children of the academy in hand (P267 on #826; V6-R-26, A8). Fictional names only.
import { afterEach, expect, it, vi } from 'vitest';
const names = vi.hoisted(() => ({ now: [] as string[] }));
vi.mock('../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('../src/v6/shell/seen', () => ({ seen: {}, useReturned: () => 0 }));
vi.mock('../src/auth/client', () => { const at = new Date(Date.now() + 86_400_000).toISOString(); const rows: Record<string, unknown[]> = { batches: [{ id: 'b', name: 'Tamil class', archived_at: null, show_on_page: true, page_seats: null, page_left_off: false }], class_sessions: [{ batch_id: 'b', starts_at: at, ends_at: at, status: 'scheduled' }] };
  const from = (table: string) => { const q: any = { then: (ok: any) => Promise.resolve({ data: rows[table] ?? [], error: null, count: 0 }).then(ok) }; for (const f of ['select', 'eq', 'is', 'gte', 'lt', 'order', 'limit']) q[f] = () => q; return q; }; return { supabase: { from } }; });
vi.mock('../src/coachpage/editorService', () => ({ loadMyPageV2: async () => ({ status: 'off', token: null, v1: {}, v2: {}, removed: [] }) }));
vi.mock('../src/coachpage/service', () => ({ loadChildNames: async () => names.now, loadPublicPageV2: async () => null }));
import { loadIdentity } from '../src/v6/identity/useIdentity';

const labels = async () => (await loadIdentity({ id: 'a', role: 'owner', timezone: 'Asia/Kolkata' })).timings.map(t => t.label);
afterEach(() => { names.now = []; });
it('with a child called Tamil the class reads "Class group"; without one it keeps its name', async () => { expect(await labels()).toEqual(['Tamil class']); names.now = ['Tamil Selvan']; expect(await labels()).toEqual(['Class group']); });
