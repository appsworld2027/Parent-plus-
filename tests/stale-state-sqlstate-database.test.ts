// QA-DEF-6323: PostgREST retries SQLSTATE 40001 (serialization failure) until the gateway answers 504 after ~125 s, so a stale-fee or
// over-balance RPC never returned its message. The candidate rewrites every public function that raises 40001 to raise P0409 (same signature,
// same grants). Validated on disposable PGlite with the real fees migration.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, academy, student, batch, enrolment] = [1, 11, 21, 31, 41].map(id);
let db: PGlite;
const candidate = readFileSync('supabase/candidates/202612170110_stale_state_sqlstate.sql', 'utf8');
const issue = 'select public.create_fee_invoice($1,$2,$3,$4::date,$5::date,$6::bigint) as id';
async function code(sql: string, args: unknown[]) { try { await db.query(sql, args); return 'none'; } catch (e) { return (e as { code?: string }).code; } }

describe('40001 replaced by P0409 (QA-DEF-6323)', () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth,public to authenticated,anon,service_role;
      grant execute on function auth.uid() to authenticated,anon,service_role;`);
    const files = readdirSync('supabase/migrations').filter(f => f <= '202611140006_fees.sql').sort();
    for (const f of [...files, files.at(-1)!]) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
    await db.query('insert into auth.users values($1)', [owner]);
    await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [academy, owner, 'Fictional A']);
    await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3)', [student, academy, 'Fictional Child']);
    await db.query('insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,$3,250000)', [batch, academy, 'Fictional Class']);
    await db.query("insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values($1,$2,$3,$4,'2026-11-15')", [enrolment, academy, student, batch]);
  }, 30_000);
  afterAll(async () => { await db?.close(); });
  const stale = [academy, id(61), enrolment, '2026-11-01', '2026-11-10', 1];

  it('before: a stale fee raises 40001 (the code that hangs on PostgREST)', async () => {
    await db.exec(`reset role; set request.jwt.claim.sub='${owner}'; set role authenticated`);
    expect(await code(issue, stale)).toBe('40001');
    await db.exec('reset role');
  });
  it('after: the same call raises P0409 with the same message; the correct fee still works', async () => {
    await db.exec(candidate);
    await db.exec(`set request.jwt.claim.sub='${owner}'; set role authenticated`);
    await expect(db.query(issue, stale)).rejects.toMatchObject({ code: 'P0409', message: expect.stringMatching(/Fee changed/) });
    expect((await db.query<{ id: string }>(issue, [academy, id(61), enrolment, '2026-11-01', '2026-11-10', 250000])).rows[0].id).toBe(id(61));
    await db.exec('reset role');
  });
  it('no public function mentions 40001 any more, grants and security mode are kept', async () => {
    const left = await db.query("select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosrc like '%40001%'");
    expect(left.rows).toEqual([]);
    const f = (await db.query<{ definer: boolean; auth: boolean; anon: boolean }>(`select prosecdef as definer,
      has_function_privilege('authenticated', p.oid, 'execute') as auth, has_function_privilege('anon', p.oid, 'execute') as anon
      from pg_proc p where proname='create_fee_invoice'`)).rows[0];
    expect(f.definer).toBe(true); expect(f.auth).toBe(true); expect(f.anon).toBe(false);
  });
  it('is safe to run twice', async () => { await db.exec(candidate); });
});
