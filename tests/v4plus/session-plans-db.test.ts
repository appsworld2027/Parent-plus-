// W2.6 (requirements 11.10 Save to upcoming class, 11.11 Reuse and adapt plans). Validates
// supabase/candidates/202612141820_session_plans.sql and src/teaching/sessionPlansService.ts end to end on a DISPOSABLE
// in-memory database only (never parentplus-dev). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { getPack } from '../../src/curriculum';
import { buildPlan, type SessionPlan } from '../../src/teaching';
import { loadSessionPlan, reuseSavedPlan, savePlan } from '../../src/teaching/sessionPlansService';
import { actAs, pgliteClient, uid } from './persona-pglite';

const [owner, other] = [1, 2].map(uid);
const [academy, academy2] = [11, 12].map(uid);
const [drawingA, drawingB, phonics, otherBatch] = [21, 22, 23, 24].map(uid);
const [s1, s2, s3, s4, sOther] = [31, 32, 33, 34, 35].map(uid);
let db: PGlite;
let client: ReturnType<typeof pgliteClient>;
const drawing = getPack('drawing');
const plan = (batchId: string, sessionId: string, pack = drawing): SessionPlan => ({ ...buildPlan({ pack, minutes: 45, ageBand: '6-8' }), batchId, sessionId });

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612141820_session_plans.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
  await db.query('insert into public.academies(id, owner_id, name) values ($1,$2,$3),($4,$5,$6)', [academy, owner, 'Ananya Art', academy2, other, 'Other Studio']);
  await db.query(`insert into public.batches(id, academy_id, name) values ($1,$5,'Little Strokes'),($2,$5,'Sketching Juniors'),($3,$5,'Jolly Phonics'),($4,$6,'Other batch')`, [drawingA, drawingB, phonics, otherBatch, academy, academy2]);
  await db.query(`insert into public.class_sessions(id, academy_id, batch_id, starts_at, ends_at) values
    ($1,$6,$7,'2026-12-15T10:00:00Z','2026-12-15T10:45:00Z'), ($2,$6,$8,'2026-12-16T10:00:00Z','2026-12-16T10:45:00Z'),
    ($3,$6,$9,'2026-12-17T10:00:00Z','2026-12-17T10:45:00Z'), ($4,$6,$7,'2026-12-22T10:00:00Z','2026-12-22T10:45:00Z'),
    ($5,$10,$11,'2026-12-15T10:00:00Z','2026-12-15T10:45:00Z')`, [s1, s2, s3, s4, sOther, academy, drawingA, drawingB, phonics, academy2, otherBatch]);
  client = pgliteClient(db);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('session_plans (11.10, 11.11)', () => {
  it('11.10: approving saves the plan to that class session; saving again bumps the version', async () => {
    await actAs(db, owner);
    const p = plan(drawingA, s1);
    expect(await savePlan(client, p, 'approved')).toEqual({ ok: true, version: 1 });
    const loaded = await loadSessionPlan(client, s1);
    expect(loaded).toMatchObject({ ok: true, saved: { status: 'approved', version: 1, sourcePlanId: null, plan: p } });
    expect(await savePlan(client, { ...p, title: 'Edited' }, 'approved')).toEqual({ ok: true, version: 2 });
    expect((await loadSessionPlan(client, s1)).saved?.plan.title).toBe('Edited');
  });
  it('a class with no saved plan reads as null (empty state)', async () => {
    await actAs(db, owner);
    expect(await loadSessionPlan(client, s2)).toEqual({ ok: true, saved: null });
  });
  it('refuses a plan without its class, a class from another batch, or another coach\'s class (fail closed)', async () => {
    await actAs(db, owner);
    const { sessionId: _drop, ...noSession } = plan(drawingA, s1);
    expect(await savePlan(client, noSession, 'approved')).toEqual({ ok: false, error: 'Choose the class this plan is for.' });
    expect(await savePlan(client, plan(drawingA, s2), 'approved')).toMatchObject({ ok: false });
    expect(await savePlan(client, plan(otherBatch, sOther), 'approved')).toMatchObject({ ok: false });
    expect(await loadSessionPlan(client, s2)).toEqual({ ok: true, saved: null });
  });
  it('the stored pack must match the plan; oversized plans are refused (direct call)', async () => {
    await actAs(db, owner);
    const p = plan(drawingA, s1);
    const r = await client.rpc('save_session_plan', { batch: drawingA, session: s1, plan_status: 'approved', plan: { ...p, pack: 'chess' }, source: null, pack: 'drawing' });
    expect(r.error?.code).toBe('23514');
    const big = await client.rpc('save_session_plan', { batch: drawingA, session: s1, plan_status: 'approved', plan: { ...p, objective: 'x'.repeat(20_000) }, source: null, pack: 'drawing' });
    expect(big.error?.code).toBe('23514');
  });
  it('11.11: an approved plan is applied to another batch with the same pack, as a draft for that class', async () => {
    await actAs(db, owner);
    const p = plan(drawingA, s1);
    await savePlan(client, p, 'approved');
    const source = (await loadSessionPlan(client, s1)).saved!;
    expect(await reuseSavedPlan(client, source.id, { batchId: drawingB, sessionId: s2, pack: 'drawing' })).toEqual({ ok: true, version: 1 });
    const copy = (await loadSessionPlan(client, s2)).saved!;
    expect(copy).toMatchObject({ status: 'draft', sourcePlanId: source.id, plan: { ...p, batchId: drawingB, sessionId: s2 } });
  });
  it('11.11: a draft or another subject cannot be reused', async () => {
    await actAs(db, owner);
    await savePlan(client, plan(drawingA, s1), 'draft');
    const draft = (await loadSessionPlan(client, s1)).saved!;
    expect(await reuseSavedPlan(client, draft.id, { batchId: drawingB, sessionId: s2, pack: 'drawing' })).toEqual({ ok: false, error: 'Only an approved plan can be reused.' });
    await savePlan(client, plan(drawingA, s1), 'approved');
    expect(await reuseSavedPlan(client, draft.id, { batchId: phonics, sessionId: s3, pack: 'phonetics' })).toEqual({ ok: false, error: 'This plan is for another subject.' });
    expect(await loadSessionPlan(client, s3)).toEqual({ ok: true, saved: null });
  });
  it('another coach cannot read or reuse my plans; anon has no access', async () => {
    await actAs(db, owner);
    await savePlan(client, plan(drawingA, s1), 'approved');
    const id = (await loadSessionPlan(client, s1)).saved!.id;
    await actAs(db, other);
    expect(await loadSessionPlan(client, s1)).toEqual({ ok: true, saved: null });
    expect(await reuseSavedPlan(client, id, { batchId: otherBatch, sessionId: sOther, pack: 'drawing' })).toEqual({ ok: false, error: 'Plan not found.' });
    await actAs(db, null);
    expect(await loadSessionPlan(client, s1)).toMatchObject({ ok: false, saved: null });
    expect(await savePlan(client, plan(drawingA, s4), 'approved')).toMatchObject({ ok: false });
  });
  it('uses the indexes the perf note asks for: (session_id) and (coach_id, batch_id)', async () => {
    const r = await db.query<{ indexdef: string }>(`select indexdef from pg_indexes where tablename = 'session_plans'`);
    const defs = r.rows.map(x => x.indexdef).join('\n');
    expect(defs).toMatch(/\(session_id\)/);
    expect(defs).toMatch(/\(coach_id, batch_id\)/);
  });
});
