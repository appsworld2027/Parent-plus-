// P342, section 12 line 13: stands in for '@electric-sql/pglite' when the older tests run with vitest.with-v66.mts. Every database a test makes gets the V6.6 files just before its first row of data, so the test itself is unchanged and runs on the changed functions.
// A test that builds only a part of the schema cannot take the whole files. Then it gets what V6.6 changes on objects of today: the columns and checks of class_media, a moment_shares table, the two triggers, and the very same conditions put into the functions it has.
import { appendFileSync, readFileSync } from 'node:fs';
import { PGlite as Real } from '../../../node_modules/@electric-sql/pglite/dist/index.js';
export * from '../../../node_modules/@electric-sql/pglite/dist/index.js';

const FILES = ['1000_v66_agreements', '1010_v66_class_notes_tables', '1020_v66_class_notes_writes', '1030_v66_class_notes_reads', '1040_v66_ai_uses', '1050_v66_moment_pictures', '1070_v66_child_left_early'].map(f => readFileSync(`supabase/candidates/20261228${f}.sql`, 'utf8'));
const pictures = FILES[5], cut = (from: string, to: string) => pictures.slice(pictures.indexOf(from), pictures.indexOf(to));
const LOG = process.env.V66_LOG ?? '', DATA = /insert\s+into\s+(auth\.users|public\.\w+)/i;
const REPLACED: [string, [string, string][]][] = [
  ['coach_private.class_media_path_allowed(text,boolean)', [['coalesce(coach_private.media_consent_allowed(m.academy_id,m.subject_ids,m.kind,false),false)', 'coalesce(case when m.no_child then coach_private.owns_academy(m.academy_id) else coach_private.media_consent_allowed(m.academy_id,m.subject_ids,m.kind,false) end,false)']]],
  ['public.finish_class_media(uuid,uuid)', [['or not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,false),false)', "or (not media.no_child and not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,false),false)) or media.state='removed'"]]],
  ['public.queue_parent_feedback(uuid,uuid,integer,uuid,uuid[],uuid[])', [['or not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,true),false)', 'or (not media.no_child and not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,true),false))'],
    ['or exists(select 1 from unnest(selected_students) recipient where not recipient=any(media.subject_ids)) then', 'or (not media.no_child and exists(select 1 from unnest(selected_students) recipient where not recipient=any(media.subject_ids))) or (media.moment and not exists(select 1 from public.moment_shares s where s.media_id=media.id and s.observation_id=saved.id and s.withdrawn_at is null)) then']]],
  ['coach_private.parent_can_read_handoff(uuid)', [['and coach_private.current_media_permission(m.academy_id,m.subject_ids,m.kind)', 'and ((m.no_child and exists(select 1 from public.students k where k.id=h.student_id and k.archived_at is null)) or coach_private.current_media_permission(m.academy_id,m.subject_ids,m.kind))']]],
];
const SMALL = `do $h$ begin if to_regprocedure('coach_private.student_has_left(uuid,uuid)') is null then create function coach_private.student_has_left(academy uuid,student uuid) returns boolean language sql stable security definer set search_path='' as 'select false'; revoke all on function coach_private.student_has_left(uuid,uuid) from public,anon,authenticated; end if; end $h$;
  create table public.moment_shares(id uuid primary key, academy_id uuid, student_id uuid, media_id uuid, observation_id uuid, from_video boolean, shared_at timestamptz, withdrawn_at timestamptz, file_deleted_at timestamptz);
  ${cut('-- ---- The picture itself', 'create or replace function coach_private.class_media_path_allowed')} ${cut('-- ---- Ending a share', '-- ---- Sharing')}`;
const known = (sig: string) => `to_regprocedure('${sig}')`;

export class PGlite extends Real {
  #state: 'no' | 'busy' | 'done' = 'no';
  async #first(sql: string) {
    if (this.#state !== 'no' || !DATA.test(sql.replace(/\$(\w*)\$[\s\S]*?\$\1\$/g, ''))) return;
    this.#state = 'busy'; const run = (s: string) => super.exec(s), inside = await run('savepoint v66_try').then(() => true, () => false), was = (await super.query<{ r: string; there: boolean }>(`select current_user::text r, to_regclass('public.class_media') is not null there`)).rows[0];
    const attempt = async (sqls: string[]) => { await run(inside ? 'savepoint v66_a' : 'begin'); try { for (const s of sqls) await run(s); await run(inside ? 'release savepoint v66_a' : 'commit'); return ''; } catch (e) { await run(inside ? 'rollback to savepoint v66_a' : 'rollback'); return (e as Error).message; } };
    let how = 'none: no class_media yet';
    if (was.r === 'postgres' && was.there) {
      const why = await attempt([...FILES, 'reset role']); how = why ? '' : 'whole files';
      if (why) {
        const parts: string[] = [SMALL.replace(/^do \$\$ declare f text[\s\S]*$/m, ''), `alter table public.coach_media_consent_events add column if not exists allow_ai_notes boolean not null default false`];
        for (const [sig, swaps] of REPLACED) { const def = (await super.query<{ d: string | null }>(`select case when ${known(sig)} is not null then pg_get_functiondef(${known(sig)}) end d`)).rows[0].d; if (def) parts.push(swaps.reduce((d, [a, b]) => d.split(a).join(b), def)); }
        const again = await attempt(parts); how = again ? `NOT PUT IN: ${again} (whole files: ${why})` : 'the changed objects only';
      }
    } else if (was.there) how = `NOT PUT IN: the test was already ${was.r}`;
    this.#state = 'done'; if (LOG) appendFileSync(LOG, `${how}\n`);
  }
  override async exec(...a: Parameters<Real['exec']>) { await this.#first(a[0]); return super.exec(...a); }
  override async query<T>(...a: Parameters<Real['query']>) { await this.#first(a[0]); return super.query<T>(...a); }
}
