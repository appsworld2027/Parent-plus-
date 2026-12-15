// L13 mount 2: studioDepsFor (src/space/mount/service.ts). Plan saves as approved; idea marks go to the saved-items
// RPC; roadmap approval writes the device teaching path and marks the version shared only after the database accepted it.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { studioDepsFor } from '../../src/space/mount/service';
import { buildRoadmap } from '../../src/teaching';
import { pathKey } from '../../src/teachingpath/store';
import { ananya, NOW, TZ } from './fixtures';

const drawing = getPack('drawing');
const kv = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } }; };
const client = (rpc: (name: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message?: string; code?: string } | null }>) => ({ rpc, from: () => ({}) });
const deps = (c: ReturnType<typeof client>, store = kv()) => ({ store, d: studioDepsFor({ client: c, userId: 'coach-ananya', academy: { id: 'acad-1', timezone: TZ }, coachName: 'Ananya Rao', role: 'owner', kv: store, now: () => NOW }) });
const roadmap = () => buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions.filter(s => s.batch_id === 'a1'), now: NOW, timezone: TZ });

describe('studioDepsFor', () => {
  it('savePlan saves the plan as approved through save_session_plan', async () => {
    const rpc = vi.fn(async () => ({ data: 1, error: null }));
    const { d } = deps(client(rpc));
    const r = await d.savePlan({ pack: 'drawing', curriculumVersion: 1, templateId: 't', title: 'T', objective: 'O', minutes: 60, stages: [], materials: [], observe: [], batchId: 'a1', sessionId: 's1' });
    expect(r.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('save_session_plan', expect.objectContaining({ batch: 'a1', session: 's1', plan_status: 'approved' }));
  });
  it('approveRoadmap: approved, saved on the device and marked shared after the publish succeeds', async () => {
    const rpc = vi.fn(async () => ({ data: 1, error: null }));
    const { d, store } = deps(client(rpc));
    expect(await d.approveRoadmap(roadmap(), drawing)).toEqual({ ok: true });
    const saved = JSON.parse(store.m.get(pathKey('acad-1', 'a1'))!);
    expect(saved.versions).toHaveLength(1);
    expect(saved.versions[0].shared).toBe(true);
  });
  it('approveRoadmap: a failed publish keeps the approval on the device, not shared, and says so', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'offline', code: 'X' } }));
    const { d, store } = deps(client(rpc));
    const r = await d.approveRoadmap(roadmap(), drawing);
    expect(r).toEqual({ ok: false, error: 'Approved on this device, but not shared with families yet. Try again.' });
    const saved = JSON.parse(store.m.get(pathKey('acad-1', 'a1'))!);
    expect(saved.versions[0].shared).toBeUndefined();
  });
  it('approveRoadmap: an unreadable device store fails closed with a retry message', async () => {
    const c = client(vi.fn(async () => ({ data: 1, error: null })));
    const store = { getItem: async () => { throw new Error('blocked'); }, setItem: async () => undefined, removeItem: async () => undefined };
    const d = studioDepsFor({ client: c, userId: 'u', academy: { id: 'acad-1' }, coachName: '', role: 'owner', kv: store, now: () => NOW });
    expect(await d.approveRoadmap(roadmap(), drawing)).toEqual({ ok: false, error: 'Could not approve. Try again.' });
  });
});

import { activeLearnersByBatch } from '../../src/space/mount/service';
describe('activeLearnersByBatch (simulator current setup, 7.01)', () => {
  const st = (id: string, archived_at: string | null = null) => ({ id, name: id, age_years: 7, archived_at });
  const en = (student_id: string, batch_id: string, starts_on: string, ends_on: string | null = null) => ({ student_id, batch_id, starts_on, ends_on });
  it('counts learners enrolled today in each batch; skips archived learners, ended and future enrolments', () => {
    const roster = {
      students: [st('k1'), st('k2'), st('k3', '2026-12-01T00:00:00Z'), st('k4'), st('k5')],
      enrolments: [en('k1', 'a1', '2026-11-01'), en('k2', 'a1', '2026-12-14'), en('k3', 'a1', '2026-11-01'), en('k4', 'a2', '2026-11-01', '2026-12-13'), en('k5', 'a2', '2026-12-15'), en('k1', 'a2', '2026-11-01', '2026-12-14')],
    };
    expect(activeLearnersByBatch(roster, '2026-12-14')).toEqual({ a1: 2, a2: 1 });
  });
});

// QA P145 MEDIUM pin on #487: load() gives each batch its own pack (persona.batchExpertise) for a two-pack roster.
describe('studioDepsFor.load: per-batch packs', () => {
  it('returns packOf = { batchId: code } for a drawing batch and a gymnastics batch', async () => {
    vi.resetModules();
    vi.doMock('../../src/roster/service', () => ({ loadRoster: async () => ({ students: [], contacts: [], enrolments: [], batches: [
      { id: 'd1', name: 'Drawing Club 6 PM', room: '', monthly_fee_paise: 0, archived_at: null },
      { id: 'g1', name: 'Gymnastics Juniors', room: '', monthly_fee_paise: 0, archived_at: null },
    ] }) }));
    vi.doMock('../../src/classes/service', () => ({ loadScheduleOverview: async () => [] }));
    const { studioDepsFor: fresh } = await import('../../src/space/mount/service');
    const empty = { select: () => empty, eq: () => empty, maybeSingle: async () => ({ data: null, error: null }), order: () => empty, range: async () => ({ data: [], error: null }) };
    const c = { rpc: async () => ({ data: [], error: null }), from: () => empty };
    const d = await fresh({ client: c, userId: 'u', academy: { id: 'acad-1', timezone: TZ }, coachName: 'Ananya Rao', role: 'owner', kv: kv(), now: () => NOW }).load();
    expect(d.packOf).toEqual({ d1: 'drawing', g1: 'gymnastics' });
    vi.doUnmock('../../src/roster/service'); vi.doUnmock('../../src/classes/service');
  });
});

// 12.02 (lane L11): a coach of a later subject gets that subject's content, not general: load() loads the coach's packs.
// 11.12: load() returns each batch's last approved plan; a failed read never blocks the studio.
describe('studioDepsFor.load: later packs and the last approved plan', () => {
  const setup = async (from: (t: string) => unknown) => {
    vi.resetModules();
    vi.doMock('../../src/roster/service', () => ({ loadRoster: async () => ({ students: [], contacts: [], enrolments: [], batches: [
      { id: 'c1', name: 'Chess Club Juniors', room: '', monthly_fee_paise: 0, archived_at: null },
    ] }) }));
    vi.doMock('../../src/classes/service', () => ({ loadScheduleOverview: async () => [] }));
    const { studioDepsFor: fresh } = await import('../../src/space/mount/service');
    const curriculum = await import('../../src/curriculum');
    const c = { rpc: async () => ({ data: [], error: null }), from };
    const d = await fresh({ client: c, userId: 'u', academy: { id: 'acad-1', timezone: TZ }, coachName: 'Ananya Rao', role: 'owner', kv: kv(), now: () => NOW }).load();
    vi.doUnmock('../../src/roster/service'); vi.doUnmock('../../src/classes/service');
    return { d, curriculum };
  };
  const empty: Record<string, unknown> = {}; Object.assign(empty, { select: () => empty, eq: () => empty, in: () => empty, order: () => empty, limit: async () => ({ data: [], error: null }), maybeSingle: async () => ({ data: null, error: null }), range: async () => ({ data: [], error: null }) });
  it('the chess pack is loaded (not general) once load() has returned', async () => {
    const { d, curriculum } = await setup(() => empty);
    expect(d.packOf).toEqual({ c1: 'chess' });
    expect(d.pack.code).toBe('chess');
    expect(curriculum.getPack('chess').code).toBe('chess');
    expect(d.lastApproved).toEqual({});
  });
  it('a failing session_plans read leaves lastApproved empty and the load still succeeds', async () => {
    const { d } = await setup(t => { if (t === 'session_plans') throw new Error('offline'); return empty; });
    expect(d.pack.code).toBe('chess');
    expect(d.lastApproved).toEqual({});
  });
});

// V4+ lane sched (P145 LOW on #510): a failed holiday read must not block the studio, and must not be silent.
describe('studioDepsFor.load: holiday read fails', () => {
  it('still loads, with no holidays and holidaysUnavailable=true', async () => {
    vi.resetModules();
    vi.doMock('../../src/roster/service', () => ({ loadRoster: async () => ({ students: [], contacts: [], enrolments: [], batches: [] }) }));
    vi.doMock('../../src/classes/service', () => ({ loadScheduleOverview: async () => [] }));
    vi.doMock('../../src/holidays/rules', () => ({ loadHolidays: async () => { throw new Error('offline'); } }));
    const { studioDepsFor: fresh } = await import('../../src/space/mount/service');
    const empty = { select: () => empty, eq: () => empty, maybeSingle: async () => ({ data: null, error: null }), order: () => empty, range: async () => ({ data: [], error: null }) };
    const c = { rpc: async () => ({ data: [], error: null }), from: () => empty };
    const d = await fresh({ client: c, userId: 'u', academy: { id: 'acad-1', timezone: TZ }, coachName: 'A', role: 'owner', kv: kv(), now: () => NOW }).load();
    expect(d.holidays).toEqual([]);
    expect(d.holidaysUnavailable).toBe(true);
    vi.doUnmock('../../src/roster/service'); vi.doUnmock('../../src/classes/service'); vi.doUnmock('../../src/holidays/rules');
  });
});

// 11.11 (lane L11): the mount's reuse deps read the stored plan and copy it as a draft through the existing services.
describe('studioDepsFor: loadApprovedPlan and reusePlan', () => {
  const approved = { id: 'p1', status: 'approved', version: 1, plan: { pack: 'drawing', curriculumVersion: 1, templateId: 'dr-colour-mixing', title: 'T', objective: 'O', minutes: 60, stages: [], materials: [], observe: [], batchId: 'a1', sessionId: 's1' }, source_plan_id: null };
  const one = (row: unknown, error: { message: string } | null = null) => { const b: Record<string, unknown> = {}; Object.assign(b, { select: () => b, eq: () => b, maybeSingle: async () => ({ data: row, error }) }); return b; };
  it('loadApprovedPlan returns the stored approved plan, and null for a draft, nothing or a failed read', async () => {
    const mk = (row: unknown, err: { message: string } | null = null) => studioDepsFor({ client: { rpc: async () => ({ data: 1, error: null }), from: () => one(row, err) }, userId: 'u', academy: { id: 'acad-1' }, coachName: '', role: 'owner', kv: kv(), now: () => NOW });
    expect(await mk(approved).loadApprovedPlan!('s1')).toEqual({ id: 'p1', plan: approved.plan });
    expect(await mk({ ...approved, status: 'draft' }).loadApprovedPlan!('s1')).toBeNull();
    expect(await mk(null).loadApprovedPlan!('s1')).toBeNull();
    expect(await mk(null, { message: 'x' }).loadApprovedPlan!('s1')).toBeNull();
  });
  it('reusePlan saves the copy as a DRAFT for the target class, linked to the source', async () => {
    const rpc = vi.fn(async () => ({ data: 1, error: null }));
    const d = studioDepsFor({ client: { rpc, from: () => one(approved) }, userId: 'u', academy: { id: 'acad-1' }, coachName: '', role: 'owner', kv: kv(), now: () => NOW });
    expect(await d.reusePlan!('p1', { batchId: 'a2', sessionId: 's2', pack: 'drawing' })).toMatchObject({ ok: true });
    expect(rpc).toHaveBeenCalledWith('save_session_plan', expect.objectContaining({ batch: 'a2', session: 's2', plan_status: 'draft', source: 'p1' }));
  });
});

describe('studioDepsFor: loadSavedIdeas (12.06)', () => {
  it('reads the coach’s saved ideas newest first from coach_saved_items, one page at a time', async () => {
    const seen: Record<string, unknown> = {};
    const b: Record<string, unknown> = {};
    Object.assign(b, { select: () => b, eq: (c: string, v: unknown) => { seen[c] = v; return b; }, not: () => b, order: () => b, range: async (a: number, z: number) => { seen.range = [a, z]; return { data: [{ item_id: 'x1' }, { item_id: 'x2' }], error: null }; } });
    const d = studioDepsFor({ client: { rpc: async () => ({ data: 1, error: null }), from: (t: string) => { seen.table = t; return b; } }, userId: 'u9', academy: { id: 'acad-1' }, coachName: '', role: 'owner', kv: kv(), now: () => NOW });
    expect(await d.loadSavedIdeas!(1)).toEqual({ ok: true, ids: ['x1', 'x2'], more: false });
    expect(seen).toMatchObject({ table: 'coach_saved_items', user_id: 'u9', range: [25, 50] });
  });
});
