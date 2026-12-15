// Lane L11 (W2 follow-up): requirements 12.02 (later packs loaded for the coach), 11.12 and 13.09 (continuity reaches the
// studios). Pure helpers and the service reads; fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { buildPlan, buildRoadmap, loadLastApprovedPlans } from '../../src/teaching';
import { continuityNote, nextRoadmapFor, taughtSessionIds } from '../../src/space/continuity';
import { ananya, NOW, TZ } from './fixtures';

const drawing = getPack('drawing');
const plan = (templateId: string, batchId = 'a1') => buildPlan({ pack: drawing, minutes: 60, templateId, batchId });

type Row = { id: string; batch_id: string; status: string; version: number; plan: unknown; source_plan_id: string | null; updated_at: string };
const rowOf = (templateId: string, batchId: string, updated_at: string, id = `${batchId}-${templateId}`): Row =>
  ({ id, batch_id: batchId, status: 'approved', version: 1, plan: plan(templateId, batchId), source_plan_id: null, updated_at });
function listClient(rows: Row[] | null, error: { message: string } | null = null) {
  const seen: Record<string, unknown> = {};
  const b: Record<string, unknown> = {};
  b.select = (c: string) => { seen.select = c; return b; };
  b.eq = (c: string, v: unknown) => { seen[`eq:${c}`] = v; return b; };
  b.in = (c: string, v: unknown[]) => { seen[`in:${c}`] = v; return b; };
  b.order = (c: string, o?: object) => { seen.order = [c, o]; return b; };
  b.limit = (n: number) => { seen.limit = n; return Promise.resolve({ data: rows, error }); };
  return { client: { from: (t: string) => { seen.table = t; return b; } }, seen };
}

describe('loadLastApprovedPlans (11.12: the last approved plan per batch)', () => {
  it('returns the newest approved plan of each batch and asks only for approved plans of those batches', async () => {
    const { client, seen } = listClient([
      rowOf('dr-colour-mixing', 'a1', '2026-12-10T10:00:00Z'), rowOf('dr-shapes-characters', 'a1', '2026-12-05T10:00:00Z'), rowOf('dr-colour-mixing', 'a2', '2026-12-01T10:00:00Z'),
    ]);
    const r = await loadLastApprovedPlans(client, ['a1', 'a2']);
    expect(r.ok).toBe(true);
    expect(Object.keys(r.byBatch).sort()).toEqual(['a1', 'a2']);
    expect(r.byBatch.a1.templateId).toBe('dr-colour-mixing');
    expect(seen.table).toBe('session_plans');
    expect(seen['eq:status']).toBe('approved');
    expect(seen['in:batch_id']).toEqual(['a1', 'a2']);
    expect(seen.order).toEqual(['updated_at', { ascending: false }]);
  });
  it('an empty list of batches reads nothing', async () => {
    const { client, seen } = listClient([]);
    expect(await loadLastApprovedPlans(client, [])).toEqual({ ok: true, byBatch: {} });
    expect(seen.table).toBeUndefined();
  });
  it('a failed or throwing read is ok:false with an empty map (continuity is advisory, never blocks)', async () => {
    expect(await loadLastApprovedPlans(listClient(null, { message: 'x' }).client, ['a1'])).toMatchObject({ ok: false, byBatch: {} });
    expect(await loadLastApprovedPlans({ from: () => { throw new Error('boom'); } }, ['a1'])).toMatchObject({ ok: false, byBatch: {} });
  });
  it('ignores a row whose stored plan is not an object or is for another batch id shape', async () => {
    const bad = { ...rowOf('dr-colour-mixing', 'a1', '2026-12-10T10:00:00Z'), plan: 'nope' };
    const r = await loadLastApprovedPlans(listClient([bad]).client, ['a1']);
    expect(r.byBatch).toEqual({});
  });
});

describe('continuityNote (11.12)', () => {
  const roadmap = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions.filter(s => s.batch_id === 'a1'), now: NOW, timezone: TZ });
  const sessionId = roadmap.weeks[1].sessions[0].sessionId;
  it('names the roadmap week and the last approved plan', () => {
    const last = plan(roadmap.weeks[1].templateIds[0]);
    const n = continuityNote({ pack: drawing, minutes: 60, roadmap, sessionId, lastApproved: last });
    expect(n).toMatch(/^Follows week 2 of your roadmap · after /);
    expect(n).toContain(last.title);
  });
  it('with nothing approved yet it only names the week; with neither it says nothing', () => {
    expect(continuityNote({ pack: drawing, minutes: 60, roadmap, sessionId })).toBe('Follows week 2 of your roadmap');
    expect(continuityNote({ pack: drawing, minutes: 60, roadmap: null })).toBe('Follows week 1 of your pack roadmap');
  });
  it('never throws; an unknown session or pack mismatch still gives a sentence or nothing', () => {
    expect(() => continuityNote({ pack: drawing, minutes: 60, roadmap, sessionId: 'nope', lastApproved: plan('dr-colour-mixing') })).not.toThrow();
    expect(() => continuityNote({ pack: drawing, minutes: 0, roadmap })).not.toThrow();
  });
});

describe('13.09 nextRoadmapFor: the next roadmap continues from the classes taught', () => {
  const sessions = ananya.sessions.filter(s => s.batch_id === 'a1');
  const later = new Date(NOW.getTime() + 30 * 86_400_000);
  it('taughtSessionIds = this batch’s classes that finished before now and were not cancelled', () => {
    const mixed = [
      { ...sessions[0], status: 'completed' as const }, { ...sessions[1], status: 'cancelled' as const }, { ...sessions[2], status: 'scheduled' as const },
    ];
    const ids = taughtSessionIds(mixed, 'a1', new Date(Date.parse(sessions[2].ends_at) + 1));
    expect(ids).toEqual([mixed[0].id, mixed[2].id]);
    expect(taughtSessionIds(mixed, 'other', later)).toEqual([]);
  });
  it('carries over weeks that were not fully taught, keeps the curriculum version and is not the same roadmap object', () => {
    const prev = buildRoadmap({ pack: drawing, batchId: 'a1', sessions, now: NOW, timezone: TZ });
    const next = nextRoadmapFor({ previous: prev, pack: drawing, sessions, taughtSessionIds: [], now: later, timezone: TZ });
    expect(next!.curriculumVersion).toBe(prev.curriculumVersion);
    expect(next!.continuedFrom.completedWeeks).toBe(0);
    expect(next!.weeks[0].theme).toBe(prev.weeks[0].theme);
  });
  it('a roadmap with every class taught moves on to the next pack weeks', () => {
    const prev = buildRoadmap({ pack: drawing, batchId: 'a1', sessions, now: NOW, timezone: TZ });
    const all = prev.weeks.flatMap(w => w.sessions.map(s => s.sessionId));
    const next = nextRoadmapFor({ previous: prev, pack: drawing, sessions, taughtSessionIds: all, now: later, timezone: TZ });
    expect(next!.continuedFrom.completedWeeks).toBe(prev.weeks.filter(w => w.sessions.length).length);
  });
  it('fails closed: an empty previous roadmap (no roadmap for the age) gives null, never a roadmap for another age', () => {
    const prev = { ...buildRoadmap({ pack: drawing, batchId: 'a1', sessions, now: NOW, timezone: TZ }), weeks: [], unavailable: 'age' as const };
    expect(nextRoadmapFor({ previous: prev, pack: drawing, sessions, taughtSessionIds: [], now: later, timezone: TZ })).toBeNull();
  });
});
