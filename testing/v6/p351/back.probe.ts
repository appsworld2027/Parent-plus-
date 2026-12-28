// @ts-nocheck -- reads another checkout through the alias @tree (vitest.probe.mts), so its types are not known here
// P351, row 13-3: the way back of the SQL of V6.6. The schema before, and after there and back, must be one; data of main stays.
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import * as W from '@tree/tests/v66-database';
import { sayer } from './say';
const say = sayer('back');
const LOOK = {
  functions: `select n.nspname||'.'||p.oid::regprocedure::text||' '||md5(p.prosrc)||' '||coalesce(array_to_string(array(select unnest(p.proacl)::text order by 1),','),'') x from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') order by 1`,
  columns: `select table_schema||'.'||table_name||'.'||column_name||' '||data_type||' '||is_nullable||' '||coalesce(column_default,'') x from information_schema.columns where table_schema in ('public','coach_private') order by 1`,
  checks: `select conrelid::regclass::text||' '||conname||' '||pg_get_constraintdef(oid) x from pg_constraint where connamespace in ('public'::regnamespace,'coach_private'::regnamespace) order by 1`,
  'row rules': `select schemaname||'.'||tablename||' '||policyname||' '||cmd||' '||coalesce(qual,'')||' '||coalesce(with_check,'') x from pg_policies order by 1`,
  triggers: `select tgrelid::regclass::text||' '||pg_get_triggerdef(oid) x from pg_trigger where not tgisinternal order by 1`, indexes: `select indexdef x from pg_indexes where schemaname in ('public','coach_private') order by 1`,
  views: `select c.oid::regclass::text||' '||md5(pg_get_viewdef(c.oid))||' '||coalesce(array_to_string(c.reloptions,','),'')||' '||coalesce(array_to_string(array(select unnest(c.relacl)::text order by 1),','),'') x from pg_class c where relkind='v' and relnamespace in ('public'::regnamespace,'coach_private'::regnamespace) order by 1`,
};
test('there and back', async () => {
  const w = await W.v66World([]), look = async () => Object.fromEntries(await Promise.all(Object.entries(LOOK).map(async ([k, q]) => [k, (await w.rows(q)).map(r => r.x)]))), before = await look();
  await w.as(W.owner); const agreed = await w.db.exec('begin').then(() => w.fn('record_coach_media_consent', { target_academy: W.academy, target_student: W.mira, guardian_name: 'P', evidence_note: 'paper', allow_photos: true, allow_videos: true, allow_parent_sharing: true })); await w.db.exec('commit'); await w.root();
  const n = async () => (await w.rows(`select (select count(*) from public.students)||' '||(select count(*) from public.class_sessions)||' '||(select count(*) from public.coach_media_consent_events) x`))[0].x, had = await n();
  for (const f of W.V66_FILES) await w.db.exec(W.sqlOf(f)); const there = await look(); say('13-3', 'control: the files change something', there.functions.length > before.functions.length, `${there.functions.length - before.functions.length} functions more`);
  for (const f of ['202612281050_v66_moment_pictures', '202612281000_v66_class_notes']) { let r = 'ok'; try { await w.db.exec(`reset role; ${readFileSync(`supabase/candidates/${f}.down.txt`, 'utf8')}`); } catch (e) { r = e.message; try { await w.db.exec('rollback'); } catch { /* none open */ } } say('13-3', `way back ${f}`, r === 'ok', r); }
  const after = await look(); for (const k of Object.keys(LOOK)) { const less = before[k].filter(x => !after[k].includes(x)), more = after[k].filter(x => !before[k].includes(x)); say('13-3', `${k} as before`, !less.length && !more.length, less.length + more.length ? { less: less.slice(0, 6), more: more.slice(0, 6), counts: [less.length, more.length] } : `${before[k].length}`); }
  say('13-3', 'no data of main touched', await n() === had, [had, await n(), agreed]);
  let again = 'ok'; try { for (const f of W.V66_FILES) await w.db.exec(`reset role; ${W.sqlOf(f)}`); } catch (e) { again = e.message; } say('13-3', 'and there once more', again === 'ok', again); await w.db.close();
});
