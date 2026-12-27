// V6-R-57: every class set up can be traced to a date, a time and a way, once (supabase/candidates/202612254000_v6_class_setups.sql).
// Disposable in-memory database, fictional data. Two calls at the same moment need two connections: they are checked on a real Postgres, see docs/engineering/DATABASE_CHANGES.md.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [owner, other, coach, admin, formerAdmin, stranger, unconfirmed] = [1, 2, 3, 4, 5, 6, 7].map(id);
const [academy, elsewhere, unconfirmedAcademy] = [11, 12, 13].map(id), [art, clay, far] = [21, 22, 23].map(id), [first, second, third] = [31, 32, 33].map(id);
const FILE = 'supabase/candidates/202612254000_v6_class_setups.sql', TABLES = ['class_setups', 'class_setup_items'];
const BEFORE = ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612161010_fb16_spaces', '202612161020_fb16_links_invites'];
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : `set request.jwt.claim.sub=''; set role anon;`}`);
type Item = { batch: unknown; day: unknown; start: unknown };
const item = (batch: string, day: number, start: string): Item => ({ batch, day, start });
const ART = [item(art, 0, '16:00'), item(art, 2, '16:00')], CLAY = [item(clay, 5, '10:00')];
/** The answer, or the code it was refused with. */
async function attempt<T>(run: () => Promise<T>): Promise<T | string> {
  await db.exec('savepoint a'); try { const r = await run(); await db.exec('release savepoint a'); return r; } catch (e) { await db.exec('rollback to savepoint a; release savepoint a'); return (e as { code: string }).code; }
}
const record = (setup: unknown, items: unknown, { way = 'voice' as unknown, to = academy as unknown } = {}) =>
  attempt(async () => (await db.query<{ r: object }>('select public.record_class_setup($1,$2,$3,$4::jsonb) r', [setup, to, way, items === null ? null : typeof items === 'string' ? items : JSON.stringify(items)])).rows[0].r);
const all = async () => { await db.exec('reset role'); return {
  setups: (await db.query<{ id: string }>('select id, user_id, way, classes, sessions from public.class_setups order by id')).rows,
  items: (await db.query<{ setup_id: string }>(`select setup_id, batch_id, day, starts::text from public.class_setup_items order by batch_id, day, starts`)).rows }; };
const session = (batch: string, at: string, status = 'scheduled') => db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at,status) select academy_id,id,$2::timestamptz,$2::timestamptz + interval '1 hour',$3 from public.batches where id=$1`, [batch, at, status]);

beforeAll(async () => {
  db = await supabaseDatabase();
  // A hosted project hands every new table and function to these three; the file has to take that back itself.
  await db.exec(`alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role`);
  for (const f of BEFORE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const f of ['202612070500_attendance_rls_set_form', '202612070510_attendance_staff_rls_set_form']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8').replace(/drop policy if exists staff_\w+ on public\.attendance_history[\s\S]*?;[\s\S]*?;/, ''));
  await db.exec(`alter table public.batches add column if not exists capacity integer; alter table public.batches add column if not exists instructor text not null default ''`);
  await db.exec(readFileSync('supabase/candidates/202612161040_fb16_duplicates_claims.sql', 'utf8'));
  const sql = readFileSync(FILE, 'utf8'); await db.exec(sql); await db.exec(sql); // a second run changes nothing
  await db.exec('reset role');
  for (const u of [owner, other, coach, admin, formerAdmin, stranger, unconfirmed]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,false)', [u, `u${u.slice(-1)}@example.test`, u === unconfirmed ? null : '2026-12-01T00:00:00Z']);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Art House'),($3,$4,'Fictional Far House'),($5,$6,'Fictional Unconfirmed')`, [academy, owner, elsewhere, other, unconfirmedAcademy, unconfirmed]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$3,'Fictional Art'),($2,$3,'Fictional Clay'),($4,$5,'Fictional Far')`, [art, clay, academy, far, elsewhere]);
  // In India: Monday and Wednesday 16:00, Saturday 10:00. The last one is Monday 00:30 there and still Sunday in UTC.
  await session(art, '2026-12-28T10:30:00Z'); await session(art, '2026-12-30T10:30:00Z'); await session(clay, '2026-12-26T04:30:00Z'); await session(clay, '2026-12-27T19:00:00Z'); await session(far, '2026-12-28T10:30:00Z');
  await db.query(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by,revoked_at) values ($1,$2,'coach',array[$3]::uuid[],$6,null),($1,$4,'admin','{}',$6,null),($1,$5,'admin','{}',$6,now())`, [academy, coach, art, admin, formerAdmin, owner]);
}, 120_000);
beforeEach(async () => { await db.exec('begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
afterAll(async () => { await db?.close(); });

describe('record_class_setup', () => {
  it('keeps who, when, by which way and which classes; the server counts and sets the time', async () => {
    await as(owner); expect(await record(first, [...ART, ...CLAY], { way: 'photo' })).toEqual({ classes: 2, sessions: 3 });
    expect(await all()).toEqual({ setups: [{ id: first, user_id: owner, way: 'photo', classes: 2, sessions: 3 }], items: [
      { setup_id: first, batch_id: art, day: 0, starts: '16:00:00' }, { setup_id: first, batch_id: art, day: 2, starts: '16:00:00' }, { setup_id: first, batch_id: clay, day: 5, starts: '10:00:00' }] });
    expect((await db.query<{ ok: boolean }>('select created_at = now() ok from public.class_setups')).rows).toEqual([{ ok: true }]);
  });
  it.each(['voice', 'photo', 'text', 'manual'])('takes the way %s', async way => { await as(owner); expect(await record(first, ART, { way })).toEqual({ classes: 1, sessions: 2 }); });
  it('the same record sent again changes nothing and gets the same answer, even with other words in it', async () => {
    await as(owner); const said = await record(first, ART), before = await all();
    await as(owner); expect(await record(first, ART)).toEqual(said); expect(await record(first, CLAY, { way: 'manual' })).toEqual(said); expect(await all()).toEqual(before);
  });
  it('the same number from another person or another academy is refused in the same words as everything that is not theirs', async () => {
    await as(owner); await record(first, ART); const before = await all(); await as(other);
    const words = async (setup: string, to: string, items: Item[]) => { await db.exec('savepoint w'); try { await db.query('select public.record_class_setup($1,$2,$3,$4::jsonb)', [setup, to, 'text', JSON.stringify(items)]); return ''; } catch (e) { return `${(e as { code: string }).code} ${(e as Error).message}`; } finally { await db.exec('rollback to savepoint w; release savepoint w'); } };
    const taken = await words(first, elsewhere, [item(far, 0, '16:00')]);
    expect(taken).toMatch(/^42501 /); expect(await words(second, academy, ART)).toBe(taken); expect(await words(second, elsewhere, ART)).toBe(taken); expect(await words(second, id(99), ART)).toBe(taken);
    expect(taken).not.toMatch(new RegExp(first)); expect(await all()).toEqual(before);
  });
  it('a class belongs to its first setup: a later one takes only what is new', async () => {
    await as(owner); await record(first, ART); expect(await record(second, [...ART, ...CLAY], { way: 'manual' })).toEqual({ classes: 1, sessions: 1 });
    expect((await all()).items.map(i => i.setup_id)).toEqual([first, first, second]);
  });
  it('a setup that made nothing new leaves no empty row, and may be sent again', async () => {
    await as(owner); await record(first, ART); expect(await record(second, ART)).toEqual({ classes: 0, sessions: 0 }); expect(await record(second, ART)).toEqual({ classes: 0, sessions: 0 });
    expect((await all()).setups).toHaveLength(1);
  });
  it('the same class twice in one record counts once', async () => { await as(owner); expect(await record(first, [...ART, ...ART])).toEqual({ classes: 1, sessions: 2 }); });
  it('two hours of one class are two classes, three days of one hour are one', async () => {
    await db.exec('reset role'); await session(art, '2026-12-28T12:30:00Z'); await as(owner);
    expect(await record(first, [...ART, item(art, 0, '18:00')])).toEqual({ classes: 2, sessions: 3 });
  });
});

describe('only classes that are there', () => {
  it('leaves out a day or an hour with no such class, and keeps the rest', async () => {
    await as(owner); expect(await record(first, [...ART, item(art, 3, '16:00'), item(art, 0, '16:05')])).toEqual({ classes: 1, sessions: 2 });
    expect(await record(second, [item(clay, 1, '09:00')])).toEqual({ classes: 0, sessions: 0 }); expect((await all()).setups).toHaveLength(1);
  });
  it('reads the weekday and the hour in the academy’s own time', async () => {
    await as(owner); expect(await record(first, [item(clay, 6, '19:00')])).toEqual({ classes: 0, sessions: 0 }); expect(await record(second, [item(clay, 0, '00:30')])).toEqual({ classes: 1, sessions: 1 });
    await db.exec('reset role'); await db.query(`update public.academies set timezone='America/New_York' where id=$1`, [academy]); await session(clay, '2027-07-06T20:00:00Z'); // Tuesday 16:00 in summer time
    await as(owner); expect(await record(third, [item(clay, 1, '16:00')])).toEqual({ classes: 1, sessions: 1 });
  });
  it('refuses the whole record when one class belongs to another academy or to none', async () => {
    await as(owner); for (const batch of [far, id(98)]) expect(await record(first, [...ART, item(batch, 0, '16:00')])).toBe('42501');
    expect(await all()).toEqual({ setups: [], items: [] });
  });
});

describe('a class that was there before this setup', () => {
  /** A weekly class of `n` dates, first written `ago`. */
  const weekly = async (batch: string, from: string, ago: string, n = 4) => { await db.exec('reset role'); await db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at,created_at) select b.academy_id,b.id,$2::timestamptz+g*interval '7 days',$2::timestamptz+g*interval '7 days'+interval '1 hour',now()-$3::interval+g*interval '1 second' from public.batches b, generate_series(0,$4::int-1) g where b.id=$1`, [batch, from, ago, n]); await as(owner); };
  const NEW = item(clay, 3, '16:00'), OLD = item(art, 4, '16:00'), THU = '2026-12-31T10:30:00Z', FRI = '2027-01-01T10:30:00Z';
  it('is left out beside new ones and not counted, whatever the app says', async () => { await weekly(art, FRI, '20 days'); await weekly(clay, THU, '5 minutes'); expect(await record(first, [OLD, NEW])).toEqual({ classes: 1, sessions: 1 }); expect((await all()).items.map(i => (i as unknown as { batch_id: string }).batch_id)).toEqual([clay]); });
  it('a record that comes nine days late is still whole, also when the week was carried on in between', async () => { await weekly(art, FRI, '9 days'); await weekly(clay, THU, '9 days 5 minutes'); await weekly(clay, '2027-01-28T10:30:00Z', '1 minute', 1); expect(await record(first, [OLD, NEW])).toEqual({ classes: 2, sessions: 2 }); });
  it('one old date that was moved to that day does not make the class an old one', async () => { await weekly(clay, '2027-02-04T10:30:00Z', '40 days', 1); await weekly(clay, THU, '1 minute'); await weekly(art, FRI, '1 minute'); expect(await record(first, [OLD, NEW])).toEqual({ classes: 2, sessions: 2 }); });
});

describe('what may be sent', () => {
  const bad: [string, unknown][] = [['nothing', null], ['json null', 'null'], ['an empty list', []], ['an object', { batch: art, day: 0, start: '16:00' }], ['a word', '"x"'], ['a list of words', ['x']], ['a list in a list', [[art, 0, '16:00']]], ['null in the list', [null]],
    ['no day', [{ batch: art, start: '16:00' }]], ['no class', [{ day: 0, start: '16:00' }]], ['no hour', [{ batch: art, day: 0 }]], ['day 7', [item(art, 7, '16:00')]], ['day -1', [item(art, -1, '16:00')]], ['half a day', [{ batch: art, day: 0.5, start: '16:00' }]], ['a day in words', [{ batch: art, day: '0', start: '16:00' }]],
    ['a day beyond numbers', `[{"batch":"${art}","day":1e400,"start":"16:00"}]`], ['24:00', [item(art, 0, '24:00')]], ['4 pm', [item(art, 0, '4 pm')]], ['16:00:30', [item(art, 0, '16:00:30')]], ['an hour with a line after it', [item(art, 0, '16:00\n')]], ['an hour as a number', [{ batch: art, day: 0, start: 16 }]],
    ['a class that is no id', [item('art', 0, '16:00')]], ['a name beside it', [{ ...item(art, 0, '16:00'), name: 'Fictional Art' }]], ['211 of them', Array.from({ length: 211 }, () => ART[0])], ['a long text', [item('x'.repeat(200_000), 0, '16:00')]]];
  it.each(bad)('refuses %s', async (_what, items) => { await as(owner); expect(await record(first, items)).toBe('22023'); expect(await all()).toEqual({ setups: [], items: [] }); });
  it.each(['fax', '', null, 'Voice', '<b>photo</b>'])('refuses the way %j', async way => { await as(owner); expect(await record(first, ART, { way })).toBe('22023'); });
  it('refuses a record without a number', async () => { await as(owner); expect(await record(null, ART)).toBe('22023'); });
  it('takes 210', async () => { await as(owner); expect(await record(first, Array.from({ length: 210 }, (_, i) => ART[i % 2]))).toEqual({ classes: 1, sessions: 2 }); });
});

describe('who may read and write', () => {
  const people: [string, string | null, number][] = [['the owner', owner, 1], ['an administrator', admin, 1], ['an administrator who has left', formerAdmin, 0], ['an invited coach', coach, 0], ['a stranger', stranger, 0], ['the owner of another academy', other, 0]];
  it.each(people)('%s', async (_who, user, rows) => {
    await as(owner); await record(first, [ART[0]]); await as(user);
    for (const t of TABLES) expect((await db.query(`select * from public.${t}`)).rows).toHaveLength(rows);
    if (user !== owner) { expect(await record(second, ART)).toBe('42501'); expect(await record(first, ART)).toBe('42501'); }
    for (const t of TABLES) for (const write of [`insert into public.${t} select * from public.${t}`, `update public.${t} set academy_id = academy_id`, `delete from public.${t}`, `truncate public.${t} cascade`]) expect(await attempt(() => db.query(write))).toBe('42501');
    expect((await all()).items).toHaveLength(1);
  });
  it('a visitor may neither call nor read', async () => {
    await as(null); expect(await record(first, ART)).toBe('42501'); for (const t of TABLES) expect(await attempt(() => db.query(`select * from public.${t}`))).toBe('42501');
  });
  it('an owner whose e-mail is not confirmed is refused', async () => { await as(unconfirmed); expect(await record(first, ART, { to: unconfirmedAcademy })).toBe('42501'); });
  it('the server key may read and not write, and the function answers a signed-in person only', async () => {
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role service_role`);
    for (const t of TABLES) { expect(await attempt(() => db.query(`select * from public.${t}`))).toMatchObject({ rows: [] }); expect(await attempt(() => db.query(`delete from public.${t}`))).toBe('42501'); }
    expect(await record(first, ART)).toBe('42501');
  });
});

describe('when something goes away or is joined', () => {
  const left = async () => { const a = await all(); return [a.setups.length, a.items.length]; };
  it('a class that is removed takes its lines with it', async () => {
    await as(owner); await record(first, [...ART, ...CLAY]); await db.exec('reset role');
    await db.query('delete from public.class_sessions where batch_id=$1', [clay]); await db.query('delete from public.batches where id=$1', [clay]); expect(await left()).toEqual([1, 2]);
  });
  it('these rows never stand in the way of removing an academy or a person', async () => {
    await as(owner); await record(first, ART); await db.exec('reset role');
    for (const t of ['academy_links', 'academy_staff', 'class_sessions', 'batches']) await db.query(`delete from public.${t} where academy_id=$1`, [academy]);
    await db.query('delete from public.academies where id=$1', [academy]); expect(await left()).toEqual([0, 0]); await db.query('delete from auth.users where id=$1', [owner]);
  });
  it('a person who is removed while the academy stays (it was handed on) takes the record along', async () => {
    await as(owner); await record(first, ART); await db.exec('reset role'); await db.query('update public.academies set owner_id=$2 where id=$1', [academy, stranger]);
    await db.query('delete from public.academy_staff where academy_id=$1', [academy]); await db.query('delete from auth.users where id=$1', [owner]); expect(await left()).toEqual([0, 0]);
  });
  it('two classes made one: the old class stays as archived with its sessions, so both can still be traced, also when the record comes late', async () => {
    await as(owner); await record(first, ART); await db.query('select public.merge_batches($1,$2)', [clay, art]);
    expect((await all()).items.map(i => i.setup_id)).toEqual([first, first]);
    expect((await db.query(`select b.merged_into, s.way from public.batches b join public.class_setup_items i on i.batch_id=b.id join public.class_setups s on s.id=i.setup_id where b.id=$1 limit 1`, [art])).rows).toEqual([{ merged_into: clay, way: 'voice' }]);
    await db.exec('reset role; delete from public.class_setups'); await as(owner); expect(await record(second, ART)).toEqual({ classes: 1, sessions: 2 });
  });
});

it('holds no words: only ids, a way, days, hours, counts and the moment', async () => {
  await db.exec('reset role'); const r = await db.query<{ c: string }>(`select column_name || ' ' || data_type c from information_schema.columns where table_schema='public' and table_name = any($1) order by table_name desc, ordinal_position`, [TABLES]);
  expect(r.rows.map(x => x.c)).toEqual(['id uuid', 'academy_id uuid', 'user_id uuid', 'way text', 'classes smallint', 'sessions smallint', 'created_at timestamp with time zone', 'setup_id uuid', 'academy_id uuid', 'batch_id uuid', 'day smallint', 'starts time without time zone']);
});
it('setups of one academy wait for each other: the call holds the academy until it ends', async () => {
  const held = async () => (await db.query(`select 1 from pg_locks where locktype='advisory' and granted and (classid::bigint << 32 | objid::bigint) = hashtextextended($1, 202612254000)`, [academy])).rows.length;
  await db.exec('reset role'); expect(await held()).toBe(0); await as(owner); await record(first, ART); await db.exec('reset role'); expect(await held()).toBe(1);
});
it('only a signed-in person has the right to call it at all', async () => {
  await db.exec('reset role'); expect((await db.query(`select r, has_function_privilege(r, 'public.record_class_setup(uuid,uuid,text,jsonb)', 'execute') ok from unnest(array['anon','authenticated','service_role']) r`)).rows).toEqual([{ r: 'anon', ok: false }, { r: 'authenticated', ok: true }, { r: 'service_role', ok: false }]);
});
it('every link to another table has an index that begins with it', async () => {
  const r = await db.query<{ c: string }>(`select c.conrelid::regclass || ' ' || pg_get_constraintdef(c.oid) c from pg_constraint c where c.contype='f' and c.conrelid = any(array['public.class_setups','public.class_setup_items']::regclass[])
    and not exists (select 1 from pg_index i where i.indrelid=c.conrelid and (select array_agg(k order by k) from unnest(c.conkey) k) = (select array_agg(k order by k) from unnest((i.indkey::int2[])[0:cardinality(c.conkey)-1]) k))`);
  expect(r.rows).toEqual([]);
});
