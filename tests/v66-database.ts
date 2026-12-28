// For the V6.6 database tests: a DISPOSABLE in-memory database with every SQL file that is live on parentplus-dev, in the order of testing/v6/p318/pg.sh, and the files of V6.6 on top. Fictional data only.
// Building it takes some seconds, so the part without V6.6 is kept in node_modules/.cache, once for each state of its files (as tests/support/supabaseDatabase.ts does).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/** Never applied: 0041 and the V6.6 schedule need pg_net and pg_cron, 1910, 1400 and 1700 are superseded. */
const LEFT_OUT = /202612050041|202612231910|202612251400|202612251700/;
const V66 = /^20261228/;
/** In the order to apply. The two that wait for something else are not in it. */
export const V66_FILES = ['202612281000_v66_agreements', '202612281010_v66_class_notes_tables', '202612281020_v66_class_notes_writes', '202612281030_v66_class_notes_reads', '202612281040_v66_ai_uses', '202612281050_v66_moment_pictures', '202612281070_v66_child_left_early'];
export const sqlOf = (file: string) => readFileSync(`supabase/candidates/${file}.sql`, 'utf8');

function liveFiles(): string[] {
  const key = (f: string) => (/^20261223199[178]_/.test(f) ? `202612249999${f}` : f);
  return [...readdirSync('supabase/migrations').map(f => ({ f, at: `supabase/migrations/${f}` })), ...readdirSync('supabase/candidates').map(f => ({ f, at: `supabase/candidates/${f}` }))]
    .filter(({ f }) => f.endsWith('.sql') && /^20/.test(f) && !LEFT_OUT.test(f) && !V66.test(f)).sort((a, b) => (key(a.f) < key(b.f) ? -1 : 1)).map(x => x.at);
}
/** What a hosted project has and tests/fixtures/supabase-base.sql does not. */
const EXTRA = `create or replace function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claim.role', true) $$;
  create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create schema if not exists extensions; grant usage on schema extensions to anon, authenticated, service_role;
  create table if not exists auth.sessions(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now(), updated_at timestamptz default now(), aal text, not_after timestamptz);
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`;
export async function liveDatabase(): Promise<PGlite> {
  const texts = [readFileSync('tests/fixtures/supabase-base.sql', 'utf8'), EXTRA, ...liveFiles().map(f => readFileSync(f, 'utf8'))], version = JSON.parse(readFileSync('node_modules/@electric-sql/pglite/package.json', 'utf8')).version as string;
  const dir = 'node_modules/.cache/parentplus-tests', copy = `${dir}/live-${createHash('sha256').update(JSON.stringify([version, texts])).digest('hex').slice(0, 24)}.tar`;
  if (!existsSync(copy)) {
    const first = new PGlite(), names = ['base', 'extra', ...liveFiles()];
    for (const [i, text] of texts.entries()) try { await first.exec(`reset role; ${text}`); } catch (e) { throw new Error(`${names[i]}: ${(e as Error).message}`); }
    await first.exec('reset role'); const bytes = Buffer.from(await (await first.dumpDataDir('none')).arrayBuffer()); await first.close();
    mkdirSync(dir, { recursive: true }); const own = `${copy}.${process.pid}.${Math.random().toString(36).slice(2)}`; writeFileSync(own, bytes); renameSync(own, copy);
  }
  const db = new PGlite({ loadDataDir: new Blob([readFileSync(copy)]) }); await db.waitReady; return db;
}

// ---- One invented academy ---------------------------------------------------------------------------------------------------------------------------
export const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** `coach` teaches art, `other` teaches clay in the same academy, `gone` taught art and left, `rival` owns another academy. */
export const [owner, admin, coach, other, gone, rival, parent, parent2] = [1, 2, 3, 4, 5, 6, 7, 8].map(id);
export const [academy, elsewhere, art, clay, far] = [11, 12, 21, 22, 23].map(id);
/** Two Miras and Kabir are in art. Tara left art five days ago, Dev joined it yesterday, Zoya is in clay, Omar in the other academy. */
export const [mira, mira2, kabir, tara, dev, zoya, omar] = [31, 32, 33, 34, 35, 36, 37].map(id);
/** Art classes 2, 9 and 16 days ago and tomorrow, one of clay 3 days ago, one far away. */
export const [s2, s9, s16, soon, c3, f3] = [41, 42, 43, 44, 45, 46].map(id);
export const [miraLink, kabirLink] = [51, 52].map(id);
export type Refused = `${string}:${string}`;
export type World = {
  db: PGlite; as: (user: string | null) => Promise<void>; root: () => Promise<void>; server: () => Promise<void>;
  /** The first column of the first row, or "code:hint" of the refusal. The caller stays who they were. */ call: <T = any>(sql: string, params?: unknown[]) => Promise<T>;
  /** The same for one function with named arguments, objects sent as json. */ fn: <T = any>(name: string, args: Record<string, unknown>) => Promise<T>;
  /** All rows, as the owner of the database. */ rows: <T = Record<string, any>>(sql: string, params?: unknown[]) => Promise<T[]>;
};
/** The academy as SQL, also for a real PostgreSQL (testing/v6/p342/race.mts). */
export const worldSql = () => `reset role; set session_replication_role = replica;
  ${[owner, admin, coach, other, gone, rival, parent, parent2].map(u => `insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ('${u}','u${u.slice(-1)}@example.test',now(),false); insert into public.profiles(id,display_name) values ('${u}','Fictional Person ${u.slice(-1)}');`).join('\n')}
    insert into public.academies(id,owner_id,name) values ('${academy}','${owner}','Fictional Art House'),('${elsewhere}','${rival}','Fictional Far House');
    insert into public.batches(id,academy_id,name) values ('${art}','${academy}','Little Artists'),('${clay}','${academy}','Clay'),('${far}','${elsewhere}','Far');
    insert into public.students(id,academy_id,name) values ('${mira}','${academy}','Mira Shah'),('${mira2}','${academy}','Mira Rao'),('${kabir}','${academy}','Kabir Sen'),('${tara}','${academy}','Tara Bose'),('${dev}','${academy}','Dev Nair'),('${zoya}','${academy}','Zoya Khan'),('${omar}','${elsewhere}','Omar Ali');
    insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ('${academy}','${mira}','${art}',current_date-60,null),('${academy}','${mira2}','${art}',current_date-60,null),('${academy}','${kabir}','${art}',current_date-60,null),
      ('${academy}','${tara}','${art}',current_date-60,current_date-5),('${academy}','${dev}','${art}',current_date-1,null),('${academy}','${zoya}','${clay}',current_date-60,null),('${elsewhere}','${omar}','${far}',current_date-60,null);
    insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) select x.id::uuid,x.a::uuid,x.b::uuid,t.begins,t.begins+interval '1 hour' from (values ('${s2}','${academy}','${art}',2),('${s9}','${academy}','${art}',9),('${s16}','${academy}','${art}',16),('${soon}','${academy}','${art}',-1),('${c3}','${academy}','${clay}',3),('${f3}','${elsewhere}','${far}',3)) x(id,a,b,d),
      lateral (select date_trunc('day', now()) + interval '6 hours' - x.d * interval '1 day' as begins) t;
    insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by,revoked_at) values ('${academy}','${admin}','admin','{}','${owner}',null),('${academy}','${coach}','coach',array['${art}']::uuid[],'${owner}',null),('${academy}','${other}','coach',array['${clay}']::uuid[],'${owner}',null),('${academy}','${gone}','coach',array['${art}']::uuid[],'${owner}',now());
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${id(61)}','${parent}','Fictional Parent','Shah'),('${id(62)}','${parent2}','Fictional Parent','Sen');
    insert into public.family_children(id,family_id,name) values ('${id(63)}','${id(61)}','Mira'),('${id(64)}','${id(62)}','Kabir');
    insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,status,link_id,invite_id,parent_name,child_name) values ('${id(65)}','${academy}','${mira}','${id(61)}','${id(63)}','${parent}','u7@example.test','approved','${miraLink}','${id(67)}','P','Mira'),('${id(66)}','${academy}','${kabir}','${id(62)}','${id(64)}','${parent2}','u8@example.test','approved','${kabirLink}','${id(68)}','P','Kabir');
    insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ('${miraLink}','${academy}','${mira}','${id(61)}','${id(63)}','${parent}','u7@example.test',now(),'${owner}','${id(65)}'),('${kabirLink}','${academy}','${kabir}','${id(62)}','${id(64)}','${parent2}','u8@example.test',now(),'${owner}','${id(66)}');
    set session_replication_role = origin;`;
export async function v66World(files: string[] = V66_FILES): Promise<World> {
  const db = await liveDatabase(); for (const f of files) try { await db.exec(`reset role; ${sqlOf(f)}`); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); }
  const who = (u: string | null) => (u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; set request.jwt.claim.sub=''; set role anon;`);
  await db.exec(worldSql());
  const call = async (sql: string, params: unknown[] = []) => {
    await db.exec('savepoint c');
    try { const r = (await db.query<Record<string, unknown>>(sql, params)).rows[0]; await db.exec('release savepoint c'); return (r ? Object.values(r)[0] : undefined) as never; } catch (e) { await db.exec('rollback to savepoint c; release savepoint c'); const x = e as { code: string; hint?: string }; return `${x.code}:${x.hint ?? ''}` as never; }
  };
  return { db, call, as: async u => { await db.exec(who(u)); }, root: async () => { await db.exec(`reset role; set request.jwt.claim.sub=''`); }, server: async () => { await db.exec(`reset role; set request.jwt.claim.sub=''; set role service_role`); },
    fn: async (name, args) => { const keys = Object.keys(args); return call(`select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) r`, keys.map(k => { const v = args[k]; return v !== null && typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : v; })) as never; },
    rows: async (sql, params = []) => { const was = (await db.query<{ r: string; s: string }>(`select current_user r, coalesce(current_setting('request.jwt.claim.sub', true), '') s`)).rows[0]; await db.exec('reset role'); const out = (await db.query(sql, params)).rows; await db.exec(`set request.jwt.claim.sub='${was.s}'; ${['anon', 'authenticated', 'service_role'].includes(was.r) ? `set role ${was.r}` : ''}`); return out as never; } };
}
