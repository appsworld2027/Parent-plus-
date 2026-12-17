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

const snapshot = `select p.oid::regprocedure::text as sig, p.prosecdef, p.proconfig, p.proacl::text as acl, p.proowner::regrole::text as owner, p.prokind, p.provolatile
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') and p.prosrc like '%40001%' order by 1`;
let before: Record<string, unknown>[] = [];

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

  it('before: public and coach_private functions raise 40001 (fixture adds a coach_private one, like the workspace candidates)', async () => {
    await db.exec(`create schema if not exists coach_private; grant usage on schema coach_private to authenticated;
      create function coach_private.fixture_stale(p int) returns int language plpgsql security definer set search_path = pg_temp, public as $f$
        begin if p < 0 then raise exception 'Revision changed' using errcode = '40001'; end if; return p; end $f$;
      revoke all on function coach_private.fixture_stale(int) from public; grant execute on function coach_private.fixture_stale(int) to authenticated;`);
    before = (await db.query(snapshot)).rows as Record<string, unknown>[];
    expect(before.length).toBeGreaterThan(5);
    expect(before.some(r => String(r.sig).startsWith('coach_private.'))).toBe(true);
    expect(before.some(r => String(r.sig).startsWith('create_fee_invoice'))).toBe(true);
  });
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
    const left = await db.query("select p.oid::regprocedure::text as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') and p.prosrc like '%40001%'");
    expect(left.rows).toEqual([]);
    // every changed function keeps security mode, search_path, ACL, owner, kind and volatility (before vs after, by signature)
    const after = (await db.query("select p.oid::regprocedure::text as sig, p.prosecdef, p.proconfig, p.proacl::text as acl, p.proowner::regrole::text as owner, p.prokind, p.provolatile from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') and p.prosrc like '%P0409%' order by 1")).rows;
    expect(after).toEqual(before);
    await db.exec(`set role authenticated`);
    expect(await code('select coach_private.fixture_stale(-1)', [])).toBe('P0409');
    await db.exec('reset role');
    const f = (await db.query<{ definer: boolean; auth: boolean; anon: boolean }>(`select prosecdef as definer,
      has_function_privilege('authenticated', p.oid, 'execute') as auth, has_function_privilege('anon', p.oid, 'execute') as anon
      from pg_proc p where proname='create_fee_invoice'`)).rows[0];
    expect(f.definer).toBe(true); expect(f.auth).toBe(true); expect(f.anon).toBe(false);
  });
  it('is safe to run twice', async () => { await db.exec(candidate); });
});
