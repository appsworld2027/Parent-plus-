// Once a class begins, the lesson the coach saw is saved in place of a plan from before the approval (13616). What the review of #848 found: words saved meanwhile stay, typed words are not refused, and a wrong
// answer about ages can be corrected. The database is a stand-in with one row, as strict as session_plans about its version. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ row: null as any, between: null as null | (() => void), broken: false, /** The old plan of another coach, as the owner is given it. */ theirs: null as any, asked: [] as [string, any][], rpcError: null as null | string, after: null as null | (() => void) }));
vi.mock('../../src/auth/client', () => ({ supabase: {
  rpc: async (name: string, args: any) => {
    if (!/^v6_(old_class_plans|settle_class_plan)$/.test(name)) throw new Error('An upsert would go over whatever is there'); db.asked.push([name, args]); if (db.rpcError) return { data: null, error: { code: db.rpcError } };
    if (name === 'v6_old_class_plans') { // As the database answers: the course, the lesson and the lines of added ideas, nothing the coach wrote.
      const given = (p: any) => ({ pack: p.pack, templateId: p.templateId, stages: [{ kind: 'explore', title: '', minutes: 0, steps: p.stages.flatMap((s: any) => s.steps ?? []).filter((x: string) => x.startsWith('Try this: ')) }] });
      const data = db.theirs ? [{ ...db.theirs, plan: given(db.theirs.plan) }] : []; db.after?.(); return { data, error: null }; }
    const hit = db.theirs?.version === args.read_version; if (hit) db.theirs = { ...db.theirs, plan: args.lesson }; return { data: hit, error: null };
  },
  from: () => {
    const eq: [string, unknown][] = []; let change: any = null;
    const q: any = { select: () => q, update: (c: any) => { change = c; return q; }, eq: (k: string, v: unknown) => { eq.push([k, v]); return q; },
      maybeSingle: async () => { const data = db.row && { ...db.row }; db.between?.(); db.between = null; return { data, error: null }; },
      then: (done: any) => { if (db.broken) return done({ data: null, error: { code: '57014' } }); const hit = !!db.row && eq.every(([k, v]) => db.row[k] === v); if (hit) db.row = { ...db.row, ...change }; return done({ data: hit ? [{ id: db.row.id }] : [], error: null }); } };
    return q;
  } } }));
const facts = vi.hoisted(() => ({ now: null as any, asked: 0 }));
vi.mock('../../src/v6/classes/teachFacts', async real => ({ ...await real<object>(), loadTeachFacts: async () => { facts.asked++; return facts.now; } }));
vi.mock('../../src/v6/outbox', () => ({ queuedPlan: async () => null, keepPlan: async () => 'saved', useKept: () => 0 }));

import { loadPack } from '../../src/curriculum';
import { freezeTaught, withIdea } from '../../src/v6/classes/lesson';
import { classFacts, planOf, type FactRows } from '../../src/v6/classes/picked';
import { createPlanSender, planItem } from '../../src/v6/outbox/plan';

const who = { owner: 'u1', academy: 'a1' }, now = Date.parse('2026-12-15T06:00:00Z'), class1 = { id: 's1', batch_id: 'b1', starts_at: '2026-12-14T10:30:00Z', ends_at: '2026-12-14T11:30:00Z' };
const rows = (age: number, code: string, lesson: string): FactRows => ({ timezone: 'Asia/Kolkata', now: '2026-12-15T06:00:00Z', batches: [{ id: 'b1', name: 'Beginners' }], students: [{ id: 'k1', age_years: age }], enrolments: [{ batch_id: 'b1', student_id: 'k1', starts_on: '2026-01-01', ends_on: null }], sessions: [class1],
  kit: [{ batch_id: 'b1', item: 'mats', have: true }], months: { b1: [{ at: '2026-12-10T06:00:00Z', weeks: [] }] }, taught: { s1: { pack: code, lesson, at: '2026-12-09T06:00:00Z' } } }) as never;
const old = async (code: string, own?: string) => { const pack = await loadPack(code), t = pack.sessionTemplates.at(-1)!; db.row = { id: 'p1', session_id: 's1', status: 'approved', version: 1, source_plan_id: null, pack: code, plan: { pack: code, curriculumVersion: 1, templateId: t.id, title: t.title, objective: '', minutes: 60, stages: t.stages.map(s => ({ kind: s.kind, title: s.title, steps: s.steps, minutes: 15 })), materials: [], observe: [], batchId: 'b1', sessionId: 's1', ...(own ? { own } : {}) } }; return { pack, was: t.id }; };
beforeEach(() => { db.row = null; db.between = null; db.broken = false; db.theirs = null; db.asked = []; db.rpcError = null; db.after = null; });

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
  const send = createPlanSender({ read: async () => ({ version: db.row.version, plan: db.row.plan }), save: async d => { saved.push(d.plan.own); return true; } });
  await send({ ...planItem({ ...who, session: 's1', batch: 'b1', base: 1, plan: { ...db.row.plan, own: 'Paint a tree' } }), id: 'i', at: 0, tried: false, before: [] }); expect(saved).toEqual(['Paint a tree']);
});
it.each([['cricket', 4], ['badminton', 4], ['gymnastics', 14]])('%s for age %s has no lesson: a wrong answer can still be corrected', async (code, age) => {
  const { pack, was } = await old(code), teach = rows(age, code, was); expect(planOf(pack, classFacts(teach, [code], class1), class1)).toBeNull();
  const before = db.row; await expect(freezeTaught(who, teach, 'b1', pack, [code], now)).resolves.toBeUndefined(); expect(db.row).toBe(before);
});
it('a write that fails keeps the answer back, so a taught lesson stays', async () => {
  const { pack, was } = await old('drawing'); db.broken = true; await expect(freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now)).rejects.toThrow('Taught lessons not saved');
});
describe('the owner answers, and the old plan is of the invited coach (S3)', () => {
  const theirs = async (code = 'drawing') => { const got = await old(code); const { id, session_id, version, plan } = db.row; db.theirs = { id, session_id, version, plan }; db.row = null; return got; };
  it('the shown lesson takes its place too, with the idea they added, over the version that was read', async () => {
    const { pack, was } = await theirs(), teach = rows(7, 'drawing', was), shown = planOf(pack, classFacts(teach, ['drawing'], class1), class1)!, idea = pack.activities.find(a => a.ageBands.includes('6-8'))!; db.theirs.plan = withIdea(db.theirs.plan, idea, pack);
    await freezeTaught(who, teach, 'b1', pack, ['drawing'], now); expect(db.asked.map(([n]) => n)).toEqual(['v6_old_class_plans', 'v6_settle_class_plan']); expect(db.asked[0][1]).toEqual({ target_batch: 'b1' }); expect(db.asked[1][1]).toMatchObject({ target_plan: 'p1', read_version: 1 });
    expect(db.theirs.plan.templateId).toBe(shown.templateId); expect(JSON.stringify(db.theirs.plan.stages)).toContain(idea.title);
  });
  it('a plan with words only is left alone, as the coach’s own phone leaves it', async () => { const { pack, was } = await theirs(); db.theirs.plan = { ...db.theirs.plan, templateId: '', stages: [] }; await freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now); expect(db.asked.map(([n]) => n)).toEqual(['v6_old_class_plans']); });
  it('what the coach saved meanwhile stays', async () => { const { pack, was } = await theirs(); db.after = () => { db.theirs = { ...db.theirs, version: 2 }; }; await freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now); expect(db.theirs.plan.templateId).toBe(was); });
  it('no lesson for this age: nothing is written, and the answer can be corrected', async () => { const { pack, was } = await theirs('cricket'); await freezeTaught(who, rows(4, 'cricket', was), 'b1', pack, ['cricket'], now); expect(db.asked.map(([n]) => n)).toEqual(['v6_old_class_plans']); });
  it('a database without the functions goes on as before; any other failure keeps the answer back', async () => {
    const { pack, was } = await theirs(), answer = () => freezeTaught(who, rows(7, 'drawing', was), 'b1', pack, ['drawing'], now); for (const code of ['PGRST202', '42883']) { db.rpcError = code; await expect(answer()).resolves.toBeUndefined(); } db.rpcError = '57014'; await expect(answer()).rejects.toThrow('Taught lessons not saved');
  });
  it('asks nothing where no plan is old', async () => { const { pack } = await theirs(), teach = rows(7, 'drawing', 'x'); (teach.taught!.s1 as any).at = '2026-12-11T06:00:00Z'; await freezeTaught(who, teach, 'b1', pack, ['drawing'], now); expect(db.asked).toEqual([]); });
});
it('facts that are only remembered are read again before a taught lesson is saved from them; not readable, nothing is saved and the answer waits (F1 of #962)', async () => {
  const { pack, was } = await old('drawing'), seen = rows(7, 'drawing', was) as any, before = db.row; facts.asked = 0;
  facts.now = { kit: seen.kit, started: {}, weeks: {}, months: seen.months, taught: seen.taught, remembered: true }; await expect(freezeTaught(who, { ...seen, remembered: true }, 'b1', pack, ['drawing'], now)).rejects.toThrow('Taught lessons not saved'); expect(db.row).toBe(before);
  const { remembered: _, ...fresh } = facts.now, at = '2026-12-11T06:00:00Z'; facts.now = { ...fresh, taught: { s1: { ...fresh.taught.s1, at } } }; // another phone has saved it since
  await freezeTaught(who, { ...seen, remembered: true }, 'b1', pack, ['drawing'], now); expect(facts.asked).toBe(2); expect(db.row).toBe(before);
  facts.now = fresh; await freezeTaught(who, { ...seen, remembered: true }, 'b1', pack, ['drawing'], now); expect(db.row.plan.templateId).not.toBe(was);
});
