// QA-DEF-15044: the coach's page reads the classes with one question that never fails, with candidate 202612232000 applied and without it. Fictional names only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const world = vi.hoisted(() => ({ column: true, asked: [] as string[], refused: 0 }));
vi.mock('../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('../src/v6/shell/seen', () => ({ seen: {}, useReturned: () => 0 }));
vi.mock('../src/auth/client', () => {
  const at = new Date(Date.now() + 86_400_000).toISOString(), base = { archived_at: null, page_seats: null, name: 'Beginners', academy_id: 'a' };
  const rows = () => [{ ...base, id: 'on', show_on_page: true, ...(world.column && { page_left_off: false }) }, { ...base, id: 'left', name: 'Advanced', show_on_page: false, ...(world.column && { page_left_off: true }) }];
  const from = (table: string) => {
    let columns = ''; const answer = () => { if (table !== 'batches') return { data: table === 'class_sessions' ? ['on', 'left'].map(batch_id => ({ batch_id, starts_at: at, ends_at: at, status: 'scheduled' })) : [], error: null, count: 0 };
      world.asked.push(columns); if (!world.column && columns.includes('page_left_off')) { world.refused++; return { data: null, error: { code: '42703' } }; } return { data: rows(), error: null }; };
    const q: any = { select: (c: string) => { columns = c; return q; }, then: (ok: any, no: any) => Promise.resolve().then(answer).then(ok, no) }; for (const f of ['eq', 'is', 'gte', 'lt', 'order', 'limit']) q[f] = () => q; return q;
  }; return { supabase: { from } };
});
vi.mock('../src/coachpage/editorService', () => ({ loadMyPageV2: async () => ({ status: 'off', token: null, v1: {}, v2: {}, removed: [] }) }));
vi.mock('../src/coachpage/service', () => ({ loadChildNames: async () => [], loadPublicPageV2: async () => null }));
import { loadIdentity } from '../src/v6/identity/useIdentity';

beforeEach(() => { world.asked = []; world.refused = 0; });
describe.each([true, false])('the column is there: %s', column => {
  it('one question, never refused; the page knows what was left off only where the database does', async () => {
    world.column = column; const got = await loadIdentity({ id: 'a', role: 'owner' });
    expect(world.asked).toHaveLength(1); expect(world.refused).toBe(0);
    expect(got.batches.map(b => [b.id, b.page_left_off])).toEqual(column ? [['on', false], ['left', true]] : [['on', undefined], ['left', undefined]]);
    expect(got.adds).toEqual([]); // left off, or another class is on the page already
  });
});
