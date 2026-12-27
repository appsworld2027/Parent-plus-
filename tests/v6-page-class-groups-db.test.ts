// QA-DEF-13546: which rows of the page's times belong to one class. supabase/candidates/202612254110_v6_page_class_groups.sql on a DISPOSABLE in-memory database. Fictional names only. GROUPS_RED=1 runs it without the file.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { academy, hidden, namesDatabase, owner, shown } from './support/namesDatabase';

const FILE = '202612254110_v6_page_class_groups', sqlFile = () => readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8'), id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let db: PGlite, token = '', before: unknown[], old: any, oldOwn: any;
type Row = { label?: string; name?: string; day: string | number; time: string; group?: number };
const one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const rights = async () => { await db.exec('reset role'); return (await db.query(`select p.oid::regprocedure::text f, p.proacl::text a, p.prosecdef d, p.provolatile v, p.proconfig::text c from pg_proc p where p.proname in ('page_timings','v6_page_extra') order by 1`)).rows; };
const guest = async () => { await as(null); return one<{ timings: Row[] }>('select public.public_coach_page_v2($1)', [token]); };
const own = async () => { await as(owner); return one<{ classes: Row[] }>('select public.v6_page_extra(null)'); };
const without = (rows: Row[]) => rows.map(({ group: _, ...r }) => r), groups = (rows: Row[]) => [...new Set(rows.map(r => r.group))].sort();
beforeAll(async () => {
  ({ db, token } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612232010_v6_publish_leaves_old_text_out', '202612252400_v6_old_text_answers_nobody', '202612252800_v6_page_called']));
  // The class "Beginners" is there. Two more carry a child's name, at the same hour; the second also meets two days later.
  await db.query('update public.batches set show_on_page = true, name = $2 where id = $1', [hidden, 'Mira special']); await db.query('insert into public.batches(id,academy_id,name,show_on_page) values ($1,$2,$3,true)', [id(33), academy, 'Mira group two']);
  await db.exec(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select academy_id, '${id(33)}', starts_at + d, ends_at + d from public.class_sessions, (values (interval '0'), (interval '2 days')) x(d) where batch_id = '${hidden}'`);
  old = await guest(); oldOwn = await own(); before = await rights(); if (process.env.GROUPS_RED !== '1') { await db.exec(sqlFile()); await db.exec(sqlFile()); } await db.exec('reset role');
}, 180_000);
afterAll(async () => { await db?.close(); });

it('two classes with a hidden name are two, though they meet at the same hour; each class keeps one number on all its days', async () => {
  for (const rows of [(await guest()).timings, (await own()).classes]) {
    expect(rows).toHaveLength(4); expect(groups(rows)).toEqual([1, 2, 3]); const secret = rows.filter(r => (r.label ?? r.name) === 'Class group'); expect(groups(secret)).toHaveLength(2);
    const twice = rows.filter(r => rows.filter(x => x.group === r.group).length === 2); expect(twice).toHaveLength(2); expect(new Set(twice.map(r => r.day)).size).toBe(2);
  }
});
it('it says nothing else about a class: a small number, no id and no name', async () => {
  const g = await guest(), said = JSON.stringify(g); expect(said).not.toMatch(/Mira|special|group two/); for (const b of [shown, hidden, id(33)]) expect(said).not.toContain(b); for (const r of g.timings) expect(Object.keys(r).sort()).toEqual(['day', 'group', 'label', 'minutes', 'seats', 'time']);
  for (const r of (await own()).classes) expect(Object.keys(r).sort()).toEqual(['day', 'group', 'name', 'time']);
});
it('everything else is as it was: the same rows once doubles are left out, the same order, the other keys, a visitor gets no classes here', async () => {
  const g = await guest(), o = await own(), once = (rows: Row[]) => without(rows).filter((r, i, all) => all.findIndex(x => JSON.stringify(x) === JSON.stringify(r)) === i);
  expect(once(g.timings)).toEqual(old.timings); expect(once(o.classes)).toEqual(oldOwn.classes); expect({ ...g, timings: 0 }).toEqual({ ...old, timings: 0 }); expect({ ...o, classes: 0 }).toEqual({ ...oldOwn, classes: 0 });
  await as(null); expect((await one('select public.v6_page_extra($1)', [token])).classes).toEqual([]); expect(await rights()).toEqual(before);
});
it('no class falls off a large page: 32 classes on two days, 30 of them hidden, for a visitor and for the coach (P316 G1)', async () => {
  await db.exec('reset role; begin');
  try {
    await db.exec(`update public.batches set show_on_page = false where academy_id = '${academy}'`);
    await db.exec(`insert into public.batches(id,academy_id,name,show_on_page) select ('00000000-0000-0000-0000-' || lpad((700 + n)::text, 12, '0'))::uuid, '${academy}', case n when 31 then 'Weekend batch' when 32 then 'Beginners batch' else 'Mira group ' || n end, true from generate_series(1, 32) n`);
    await db.exec(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select '${academy}', b.id, now() + d + n * interval '1 minute', now() + d + n * interval '1 minute' + interval '1 hour' from (select id, row_number() over (order by id) n from public.batches where academy_id = '${academy}' and show_on_page) b, (values (interval '1 day'), (interval '3 days')) x(d)`);
    for (const rows of [(await guest()).timings, (await own()).classes]) { expect(rows).toHaveLength(64); expect(groups(rows)).toHaveLength(32); for (const name of ['Weekend batch', 'Beginners batch']) expect(rows.filter(r => (r.label ?? r.name) === name), name).toHaveLength(2); }
  } finally { await db.exec('rollback; reset role'); }
});
it('named classes come first should the limit ever be reached', () => { expect(sqlFile().match(/order by hid, nr, dow, tm\s+limit 1000\)/g)).toHaveLength(2); expect(sqlFile()).not.toMatch(/limit [56]0\b/); });
it('is plain ASCII, and stops on a function it does not know', async () => {
  expect(sqlFile()).toMatch(/^[\x0a\x20-\x7e]*$/); await db.exec(`reset role; begin; create or replace function coach_private.page_timings(owner uuid) returns jsonb language sql stable security definer set search_path = '' as $$ select '[]'::jsonb $$`);
  await expect(db.exec(sqlFile())).rejects.toThrow(/page_timings/); await db.exec('rollback');
});
