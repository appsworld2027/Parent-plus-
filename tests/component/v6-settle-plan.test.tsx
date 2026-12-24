// Once a class begins, the lesson the coach saw is saved in place of a plan from before the approval (13616). What the review of #848 found: words saved meanwhile stay, typed words are not refused, and a wrong
// answer about ages can be corrected. The database is a stand-in with one row, as strict as session_plans about its version. Fictional data only.
import { beforeEach, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ row: null as any, between: null as null | (() => void), broken: false }));
vi.mock('../../src/auth/client', () => ({ supabase: {
  rpc: async () => { throw new Error('An upsert would go over whatever is there'); },
  from: () => {
    const eq: [string, unknown][] = []; let change: any = null;
    const q: any = { select: () => q, update: (c: any) => { change = c; return q; }, eq: (k: string, v: unknown) => { eq.push([k, v]); return q; },
      maybeSingle: async () => { const data = db.row && { ...db.row }; db.between?.(); db.between = null; return { data, error: null }; },
      then: (done: any) => { if (db.broken) return done({ data: null, error: { code: '57014' } }); const hit = !!db.row && eq.every(([k, v]) => db.row[k] === v); if (hit) db.row = { ...db.row, ...change }; return done({ data: hit ? [{ id: db.row.id }] : [], error: null }); } };
    return q;
  } } }));
vi.mock('../../src/v6/outbox', () => ({ queuedPlan: async () => null, keepPlan: async () => 'saved', useKept: () => 0 }));

import { loadPack } from '../../src/curriculum';
import { freezeTaught } from '../../src/v6/classes/lesson';
import { classFacts, planOf, type FactRows } from '../../src/v6/classes/picked';
import { createPlanSender, planItem } from '../../src/v6/outbox/plan';

const who = { owner: 'u1', academy: 'a1' }, now = Date.parse('2026-12-15T06:00:00Z'), class1 = { id: 's1', batch_id: 'b1', starts_at: '2026-12-14T10:30:00Z', ends_at: '2026-12-14T11:30:00Z' };
const rows = (age: number, code: string, lesson: string): FactRows => ({ timezone: 'Asia/Kolkata', now: '2026-12-15T06:00:00Z', batches: [{ id: 'b1', name: 'Beginners' }], students: [{ id: 'k1', age_years: age }], enrolments: [{ batch_id: 'b1', student_id: 'k1', starts_on: '2026-01-01', ends_on: null }], sessions: [class1],
  kit: [{ batch_id: 'b1', item: 'mats', have: true }], months: { b1: [{ at: '2026-12-10T06:00:00Z', weeks: [] }] }, taught: { s1: { pack: code, lesson, at: '2026-12-09T06:00:00Z' } } }) as never;
const old = async (code: string, own?: string) => { const pack = await loadPack(code), t = pack.sessionTemplates.at(-1)!; db.row = { id: 'p1', session_id: 's1', status: 'approved', version: 1, source_plan_id: null, pack: code, plan: { pack: code, curriculumVersion: 1, templateId: t.id, title: t.title, objective: '', minutes: 60, stages: t.stages.map(s => ({ kind: s.kind, title: s.title, steps: s.steps, minutes: 15 })), materials: [], observe: [], batchId: 'b1', sessionId: 's1', ...(own ? { own } : {}) } }; return { pack, was: t.id }; };
beforeEach(() => { db.row = null; db.between = null; db.broken = false; });

it('the lesson the coach saw takes the place of the old plan, their words stay, and the version is not raised', async () => {
  const { pack, was } = await old('drawing', 'Bring the blue rope'), teach = rows(7, 'drawing', was), shown = planOf(pack, classFacts(teach, ['drawing'], class1), class1)!; expect(shown.templateId).not.toBe(was);
  await freezeTaught(who, teach, 'b1', pack, ['drawing'], now); expect(db.row).toMatchObject({ version: 1, status: 'approved', plan: { templateId: shown.templateId, own: 'Bring the blue rope', batchId: 'b1', sessionId: 's1' } });
});
it('words saved on another phone between the read and the write are not lost', async () => {
  const { pack, was } = await old('drawing'); db.between = () => { db.row = { ...db.row, version: 2, plan: { ...db.row.plan, own: 'MY WORDS' } }; };
  await freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now); expect(db.row).toMatchObject({ version: 2, plan: { own: 'MY WORDS' } });
});
it('words typed before the class began are saved after it, not refused', async () => {
  const { pack, was } = await old('drawing'); await freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now); const saved: unknown[] = [];
  const send = createPlanSender({ read: async () => ({ version: db.row.version, plan: db.row.plan }), save: async d => { saved.push(d.plan.own); } });
  await send({ ...planItem({ ...who, session: 's1', batch: 'b1', base: 1, plan: { ...db.row.plan, own: 'Paint a tree' } }), id: 'i', at: 0, tried: false, before: [] }); expect(saved).toEqual(['Paint a tree']);
});
it.each([['cricket', 4], ['badminton', 4], ['gymnastics', 14]])('%s for age %s has no lesson: a wrong answer can still be corrected', async (code, age) => {
  const { pack, was } = await old(code), teach = rows(age, code, was); expect(planOf(pack, classFacts(teach, [code], class1), class1)).toBeNull();
  const before = db.row; await expect(freezeTaught(who, teach, 'b1', pack, [code], now)).resolves.toBeUndefined(); expect(db.row).toBe(before);
});
it('a write that fails keeps the answer back, so a taught lesson stays', async () => {
  const { pack, was } = await old('drawing'); db.broken = true; await expect(freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now)).rejects.toThrow('Taught lessons not saved');
});
