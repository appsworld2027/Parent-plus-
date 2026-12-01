// DEF-A2: the coach screen must read the server teaching path. Pure rules (TP-50..55) and the candidate SQL on a DISPOSABLE in-memory database (TP-56..59).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { loadCoachPath, reconcileServer, type RpcClient } from '../src/teachingpath/sync';
import { approvePath, emptyPath, saveDraft } from '../src/teachingpath/path';

const st = (name: string) => [{ name, when: 'x', acts: ['a'], signs: ['s'] }];
const server = (name: string, version = 3) => ({ version, stages: st(name), approved_at: '2026-11-30T10:00:00Z' });
const local = (...names: string[]) => names.reduce((p, n, i) => approvePath(saveDraft(p, st(n), 't'), new Date(`2026-11-2${i}T00:00:00Z`)), emptyPath('b'));
const client = (data: unknown, error: { message: string } | null = null): RpcClient & { calls: any[] } => { const calls: any[] = []; return { calls, rpc: async (n, a) => { calls.push([n, a]); return { data, error }; } }; };

describe('server teaching path for the coach (DEF-A2)', () => {
  it('TP-50 loadCoachPath asks the server for this batch and returns the latest version', async () => {
    const c = client([server('One')]); const r = await loadCoachPath(c, 'b');
    expect(c.calls[0]).toEqual(['get_coach_teaching_path', { target_batch: 'b' }]); expect(r?.stages[0].name).toBe('One');
  });
  it('TP-51 nothing on the server is "none"; no client or a server error is "unavailable", never "none"', async () => {
    expect(await loadCoachPath(client([]), 'b')).toBeNull();
    await expect(loadCoachPath(client(null, { message: 'x' }), 'b')).rejects.toThrow();
    await expect(loadCoachPath(null, 'b')).rejects.toThrow();
  });
  it('TP-52 an empty device is filled from the server as an approved, shared version', () => {
    const r = reconcileServer(emptyPath('b'), server('From server', 3));
    expect(r.changed).toBe(true); expect(r.path.versions).toHaveLength(1);
    expect(r.path.versions[0]).toMatchObject({ version: 3, shared: true, approvedAt: '2026-11-30T10:00:00Z' }); expect(r.other).toBeNull();
  });
  it('TP-53 a device version with the same stages is marked shared (it reached parents earlier)', () => {
    const r = reconcileServer(local('One', 'Two'), server('Two'));
    expect(r.changed).toBe(true); expect(r.path.versions.map(v => !!v.shared)).toEqual([false, true]); expect(r.other).toBeNull();
  });
  it('TP-54 a server version that differs from every device version is reported, never merged over the coach work', () => {
    const l = local('Mine'); const r = reconcileServer(l, server('Elsewhere'));
    expect(r.path).toEqual(l); expect(r.changed).toBe(false); expect(r.other?.stages[0].name).toBe('Elsewhere');
  });
  it('TP-55 no server version leaves the device copy untouched', () => {
    const l = local('Mine'); const r = reconcileServer(l, null); expect(r.path).toEqual(l); expect(r.changed).toBe(false); expect(r.other).toBeNull();
  });
});

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other, stranger] = [1, 2, 3].map(id); const [academy, otherAcademy, batch, otherBatch] = [11, 12, 31, 32].map(id);
let db: PGlite; const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
describe('get_coach_teaching_path candidate (disposable database)', () => {
  beforeAll(async () => {
    db = await supabaseDatabase();
    await db.exec(readFileSync('supabase/candidates/202611290034_teaching_path.sql', 'utf8'));
    await db.exec(readFileSync('supabase/candidates/202612010050_coach_teaching_path_read.sql', 'utf8'));
    await db.exec('reset role');
    for (const [u, e] of [[coach, 'c'], [other, 'o'], [stranger, 's']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, other]);
    await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$4,'Other Batch')`, [batch, academy, otherBatch, otherAcademy]);
  });
  const stagesJson = (n: string) => JSON.stringify([{ name: n, when: '', acts: [], signs: [] }]);
  it('TP-56 before anything is published the owner gets no rows', async () => { await as(coach); expect((await rows(`select * from public.get_coach_teaching_path('${batch}')`)).length).toBe(0); });
  it('TP-57 after publishing the owner gets only the latest version', async () => {
    await as(coach); await db.query(`select public.publish_teaching_path('${batch}', '${stagesJson('V1')}'::jsonb)`); await db.query(`select public.publish_teaching_path('${batch}', '${stagesJson('V2')}'::jsonb)`);
    const r = await rows(`select * from public.get_coach_teaching_path('${batch}')`); expect(r).toHaveLength(1); expect(r[0].version).toBe(2); expect(r[0].stages[0].name).toBe('V2');
  });
  it('TP-58 another academy, a stranger and a signed-out caller get nothing or an error', async () => {
    await as(other); expect((await rows(`select * from public.get_coach_teaching_path('${batch}')`)).length).toBe(0);
    await as(stranger); expect((await rows(`select * from public.get_coach_teaching_path('${batch}')`)).length).toBe(0);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await ok(`select * from public.get_coach_teaching_path('${batch}')`)).toBe(false);
  });
  it('TP-59 an archived batch returns nothing', async () => {
    await db.exec(`reset role; update public.batches set archived_at = now() where id='${batch}'`); await as(coach);
    expect((await rows(`select * from public.get_coach_teaching_path('${batch}')`)).length).toBe(0);
    await db.exec(`reset role; update public.batches set archived_at = null where id='${batch}'`);
  });
});
