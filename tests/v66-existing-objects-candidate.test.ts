// Coach Plus V6.6, section 12 line 13: `main` is live on the same database. Everything that is there today is written down before and after the files of V6.6: what is not named here must be exactly as it was.
// Disposable in-memory database with every live file, fictional data. The older tests also run on a database with these files: testing/v6/p342/with-v66.sh.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { liveDatabase, sqlOf, V66_FILES } from './v66-database';

/** Every function, view, column, check, key, index, policy, trigger, right and bucket, each as one line of text. */
const CATALOG = `select k, v from (
  select 'function ' || p.oid::regprocedure k, md5(p.prosrc) || ' ' || p.prosecdef || ' ' || p.provolatile::text || ' ' || coalesce(p.proconfig::text, '') || ' ' || pg_get_function_result(p.oid) || ' ' || pg_get_function_arguments(p.oid) v from pg_proc p where p.pronamespace in ('public'::regnamespace, 'coach_private'::regnamespace, 'storage'::regnamespace) and p.prokind = 'f'
  union all select 'rights ' || p.oid::regprocedure, concat_ws(' ', has_function_privilege('anon', p.oid, 'execute'), has_function_privilege('authenticated', p.oid, 'execute'), has_function_privilege('service_role', p.oid, 'execute')) from pg_proc p where p.pronamespace in ('public'::regnamespace, 'coach_private'::regnamespace) and p.prokind = 'f'
  union all select 'relation ' || c.oid::regclass, c.relkind::text || ' ' || c.relrowsecurity || ' ' || coalesce(c.reloptions::text, '') || ' ' || coalesce((select string_agg(x::text, ',' order by x::text) from unnest(c.relacl) x), '') || case when c.relkind = 'v' then pg_get_viewdef(c.oid) else '' end from pg_class c where c.relnamespace in ('public'::regnamespace, 'coach_private'::regnamespace, 'storage'::regnamespace) and c.relkind in ('r', 'v', 'S')
  union all select 'column ' || a.attrelid::regclass || '.' || a.attname, format_type(a.atttypid, a.atttypmod) || ' ' || a.attnotnull || ' ' || coalesce(pg_get_expr(d.adbin, d.adrelid), '') from pg_attribute a join pg_class c on c.oid = a.attrelid left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where c.relnamespace in ('public'::regnamespace, 'coach_private'::regnamespace, 'storage'::regnamespace) and c.relkind in ('r', 'v') and a.attnum > 0 and not a.attisdropped
  union all select 'constraint ' || conrelid::regclass || ' ' || conname, pg_get_constraintdef(oid) from pg_constraint where conrelid <> 0 and contype <> 'n' and connamespace in ('public'::regnamespace, 'coach_private'::regnamespace, 'storage'::regnamespace)
  union all select 'index ' || schemaname || '.' || indexname, indexdef from pg_indexes where schemaname in ('public', 'coach_private', 'storage')
  union all select 'policy ' || schemaname || '.' || tablename || ' ' || policyname, concat_ws(' | ', permissive, roles::text, cmd, qual, with_check) from pg_policies
  union all select 'trigger ' || tgrelid::regclass || ' ' || tgname, pg_get_triggerdef(oid) || tgenabled::text from pg_trigger where not tgisinternal
  union all select 'bucket ' || id, to_jsonb(b)::text from storage.buckets b) x`;
const NEW = /^(function|rights|relation|column|constraint|index|policy|trigger) (public\.|coach_private\.)?(class_reviews|captures|capture_students|class_notes|class_note_skills|coach_reflections|class_activity_ticks|moment_shares|ai_uses|kept_requests|picture_deletions|save_class_review|save_capture|change_capture|delete_class_review|delete_capture|set_activity_done|class_memory|student_memory|my_teaching|my_captures|class_media_agreements|parent_media_choices|get_parent_media_choices|prepare_moment_picture|share_moment_picture|withdraw_moment_picture|reserve_ai_use|ai_child_names|moment_pictures_to_delete|moment_picture_deleted|v66_)/;
let db: PGlite, before: Map<string, string>, after: Map<string, string>;
const look = async () => new Map((await db.query<{ k: string; v: string }>(CATALOG)).rows.map(r => [r.k, r.v]));
const apply = async () => { for (const f of V66_FILES) await db.exec(`reset role; ${sqlOf(f)}`); };
beforeAll(async () => { db = await liveDatabase(); before = await look(); await apply(); after = await look(); }, 120_000);
afterAll(async () => { await db?.close(); });

describe('what the files of V6.6 do to what is live', () => {
  it('nothing that is there goes away', () => { expect([...before.keys()].filter(k => !after.has(k))).toEqual([]); expect(before.size).toBeGreaterThan(4000); });
  it('changes exactly these, and no signature, right or policy among them', () => {
    const changed = [...before].filter(([k, v]) => after.get(k) !== v).map(([k]) => k).sort();
    expect(changed).toEqual(['constraint class_media class_media_check', 'constraint class_media class_media_state_check', 'constraint class_media class_media_subject_ids_check', 'function coach_private.class_media_path_allowed(text,boolean)', 'function coach_private.parent_can_read_handoff(uuid)', 'function finish_class_media(uuid,uuid)', 'function queue_parent_feedback(uuid,uuid,integer,uuid,uuid[],uuid[])', 'relation coach_media_consents']);
    for (const k of changed.filter(x => x.startsWith('function '))) expect(after.get(k)!.slice(32)).toBe(before.get(k)!.slice(32)); // only the text: definer, search path, answer and arguments are the same
  });
  it('adds exactly these to tables that are there', () => {
    expect([...after.keys()].filter(k => !before.has(k) && !NEW.test(k)).sort()).toEqual(['column class_media.moment', 'column class_media.no_child', 'column coach_media_consent_events.allow_ai_notes', 'column coach_media_consents.allow_ai_notes', 'constraint class_media class_media_no_child_is_a_moment', 'constraint coach_media_consent_events ai_notes_only_from_a_parent', 'index public.class_media_moments', 'trigger class_media v66_picture_row_deleted', 'trigger coach_media_consent_events v66_agreement_changed', 'trigger parent_feedback_handoffs v66_handoffs_ended'].sort());
    expect(after.get('column class_media.moment')).toBe('boolean true false'); expect(after.get('column class_media.no_child')).toBe('boolean true false'); expect(after.get('column coach_media_consent_events.allow_ai_notes')).toBe('boolean true false');
  });
  it('every new foreign key has an index that starts with its columns, so that removing a class or child stays quick', async () => {
    const bare = await db.query(`select c.conrelid::regclass::text t, c.conname from pg_constraint c where c.contype = 'f' and c.conrelid::regclass::text ~ '^(coach_private.)?(class_reviews|captures|capture_students|class_notes|class_note_skills|coach_reflections|class_activity_ticks|moment_shares|ai_uses|kept_requests)$'
      and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and (i.indkey::int2[])[0:0] <@ c.conkey and c.conkey[1] = i.indkey[0]) order by 1, 2`); expect(bare.rows).toEqual([]);
  });
  it('applied a second time they change nothing', async () => { await apply(); expect(await look()).toEqual(after); }, 60_000);
  it('the last file stops, whole, when a function is not the one it was written for', async () => {
    const f = '202612281050_v66_moment_pictures'; await db.exec('begin'); await db.exec(`create or replace function public.finish_class_media(target_academy uuid, target_media uuid) returns uuid language sql as $$ select null::uuid $$`); await expect(db.exec(sqlOf(f))).rejects.toThrow(/finish_class_media.*nothing applied/); await db.exec('rollback');
  });
  it('the way back of the pictures gives the old texts and checks, and stops while a shared picture is there', async () => {
    const down = readFileSync('supabase/candidates/202612281050_v66_moment_pictures.down.txt', 'utf8'); await db.exec(`insert into coach_private.picture_deletions(path) values ('x')`); await expect(db.exec(down)).rejects.toThrow(/still there/); await db.exec(`rollback; delete from coach_private.picture_deletions`); await db.exec(down); const back = await look();
    expect([...before].filter(([k, v]) => back.get(k) !== v).map(([k]) => k)).toEqual(['relation coach_media_consents']); await db.exec(sqlOf('202612281050_v66_moment_pictures')); expect(await look()).toEqual(after);
  }, 60_000);
  it('the way back of everything leaves the database exactly as it was, and wants the pictures first', async () => {
    const down = (f: string) => readFileSync(`supabase/candidates/${f}.down.txt`, 'utf8'), all = '202612281000_v66_class_notes'; await expect(db.exec(down(all))).rejects.toThrow(/first; nothing changed/); await db.exec('rollback'); expect(await look()).toEqual(after);
    await db.exec(down('202612281050_v66_moment_pictures')); await db.exec(down(all)); expect(await look()).toEqual(before);
  }, 60_000);
});
