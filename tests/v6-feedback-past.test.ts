// What was noted about a child and said to them lately: read for the coach only, each child's own, and never a reason to keep Feedback closed.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { loadPast, NO_PAST, notedOf, saidTo, type PastClient } from '../src/v6/students/past';

const NOW = new Date('2026-12-23T12:00:00Z');
type Rows = Record<string, unknown[] | 'fails' | 'hangs'>;
const server = (tables: Rows) => { const asked: [string, string, unknown][] = [];
  const from = (table: string) => { const q: any = { then: (ok: any, no: any) => (tables[table] === 'hangs' ? new Promise(() => undefined) : Promise.resolve(tables[table] === 'fails' ? { data: null, error: { code: 'x' } } : { data: tables[table] ?? [], error: null })).then(ok, no) };
    for (const m of ['select', 'eq', 'gte', 'in', 'order', 'limit']) q[m] = (a: string, b: unknown) => { asked.push([table, `${m} ${a}`, b]); return q; }; return q; };
  return { client: { from } as unknown as PastClient, asked }; };
const rows: Rows = {
  feedback_facts: [{ student_id: 'k1', skills: ['Focus'], milestone: 'Drew a cat', recorded_at: '2026-12-21T10:00:00Z' }, { student_id: 'k2', skills: null, milestone: null, recorded_at: '2026-12-20T10:00:00Z' }],
  observations: [{ id: 'o1', batch_id: 'b1', audience: 'student', note: 'Only for k1' }, { id: 'o2', batch_id: 'b1', audience: 'batch', note: 'To the group' }, { id: 'o3', batch_id: 'b2', audience: 'batch', note: 'Another class' }, { id: 'o4', batch_id: 'b1', audience: 'student', note: 'Nobody known' }],
  observation_recipients: [{ observation_id: 'o1', student_id: 'k1' }],
};
describe('the past of a child', () => {
  it('is theirs alone: what was said to them, and to their class', async () => {
    const past = await loadPast('a', NOW, server(rows).client);
    expect(saidTo(past, 'b1', 'k1').sort()).toEqual(['Only for k1', 'To the group']); expect(saidTo(past, 'b1', 'k2')).toEqual(['To the group']);
    expect(saidTo(past, 'b1', null)).toEqual(['To the group']); expect(saidTo(past, 'b2', 'k9')).toEqual(['Another class']);
    expect(notedOf(past, 'k1')).toEqual([{ skills: ['Focus'], milestone: 'Drew a cat', at: '2026-12-21T10:00:00Z' }]); expect(notedOf(past, 'k2')[0].skills).toEqual([]); expect(notedOf(past, 'k3')).toEqual([]);
  });
  it('asks for this academy only, sent messages only, of the last four weeks', async () => {
    const s = server(rows); await loadPast('a', NOW, s.client);
    for (const table of ['feedback_facts', 'observations', 'observation_recipients']) expect(s.asked).toContainEqual([table, 'eq academy_id', 'a']);
    expect(s.asked).toContainEqual(['observations', 'eq status', 'recorded']); expect(s.asked).toContainEqual(['observations', 'gte recorded_at', '2026-11-25T12:00:00.000Z']); expect(s.asked).toContainEqual(['observation_recipients', 'in observation_id', ['o1', 'o4']]);
  });
  it('one part that cannot be read leaves the other', async () => {
    expect(await loadPast('a', NOW, server({ ...rows, observations: 'fails' }).client)).toMatchObject({ messages: [] }); expect(notedOf(await loadPast('a', NOW, server({ ...rows, observations: 'fails' }).client), 'k1')).toHaveLength(1);
    const p = await loadPast('a', NOW, server({ ...rows, observation_recipients: 'fails' }).client); expect(saidTo(p, 'b1', 'k1')).toEqual(['To the group']); // a message whose child is not known is said to nobody
  });
  it('a slow answer is not waited for', async () => { expect(await loadPast('a', NOW, server({ ...rows, feedback_facts: 'hangs' }).client, 20)).toEqual(NO_PAST); });
});
