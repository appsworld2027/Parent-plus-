// How often parents asked about timings while the coach was away (V6-GAP-31): a true number, or nothing.
import { describe, expect, it } from 'vitest';
import { askedSince } from '../src/v6/today/asked';

const SINCE = '2026-12-14T20:00:00.000Z'; // 15 December in India
const server = (answer: unknown, seen: unknown[][] = []) => { const q: any = new Proxy({}, { get: (_t, k) => (k === 'then' ? (ok: any, no: any) => Promise.resolve().then(() => { if (answer instanceof Error) throw answer; return answer; }).then(ok, no) : (...a: unknown[]) => { seen.push([k, ...a]); return q; }) }); return { from: (table: string) => { seen.push(['from', table]); return q; } }; };
const rows = (list: unknown[]) => ({ data: list, error: null });
describe('questions about timings since the last visit', () => {
  it('counts whole days after that visit, in the day of the server, and only this coach’s own', async () => {
    const seen: unknown[][] = []; expect(await askedSince(server(rows([{ day: '2026-12-15', questions: { timings: 9 } }, { day: '2026-12-16', questions: { timings: 1, fees: 5 } }, { day: '2026-12-20', questions: { timings: 2 } }, { day: '2026-12-21', questions: {} }]), seen), 'u1', SINCE)).toBe(3);
    expect(seen).toContainEqual(['eq', 'user_id', 'u1']); expect(seen).toContainEqual(['gt', 'day', '2026-12-15']);
  });
  it('nothing is said when it is not known: refused, lost, late, nonsense, no visit', async () => {
    expect(await askedSince(server({ data: null, error: { code: '42P01' } }), 'u1', SINCE)).toBe(0); expect(await askedSince(server(new TypeError('Failed to fetch')), 'u1', SINCE)).toBe(0);
    expect(await askedSince({ from: () => { const q: any = new Proxy({}, { get: (_t, k) => (k === 'then' ? () => undefined : () => q) }); return q; } }, 'u1', SINCE, 10)).toBe(0);
    expect(await askedSince(server(rows([{ day: '2026-12-20', questions: { timings: -3 } }, { day: '2026-12-20', questions: { timings: '4' } }, { day: '2026-12-20', questions: null }])), 'u1', SINCE)).toBe(0); expect(await askedSince(null, 'u1', SINCE)).toBe(0); expect(await askedSince(server(rows([])), 'u1', 'never')).toBe(0);
  });
});
