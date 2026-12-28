-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026), file 5 of 6: how often a coach may use AI (10-V6.6-CHANGES.md 6.3, 6.4). In 24 hours for one person: words 20, sort 20, moment 10. Claude's default, not separately approved.
-- Who and when, never what. Only the server counts and nobody reads it; review-words, review-sort and moment-notes call it after they have checked who asks. Over the limit: P0409, hint "limit"; the coach is not stopped, the fixed rules and their own words go on.
-- ai_child_names: the names to hide before an AI is asked: every child of the academy, archived ones too, with every written spelling. For the server only; in one value, so that no limit of rows can cut the list.
-- Additive: one table, two functions. Safe to run twice. After 202612281020 (it uses its refusal).
-- ROLLBACK: supabase/candidates/202612281000_v66_class_notes.down.txt (files 1000 to 1040 together, after the way back of 1050).
do $$ begin if to_regprocedure('coach_private.v66_refuse(text,text)') is null or to_regclass('coach_private.child_spellings') is null then raise exception '202612281040: apply 202612281020 and the names files first; nothing applied'; end if; end $$;
do $$ begin perform pg_catalog.set_config('lock_timeout', '500ms', true); end $$;
create table if not exists public.ai_uses (
  id bigint generated always as identity primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('words', 'sort', 'moment')),
  at timestamptz not null default now()
);
create index if not exists ai_uses_user_kind_at on public.ai_uses(user_id, kind, at);
create index if not exists ai_uses_academy on public.ai_uses(academy_id);
alter table public.ai_uses enable row level security;
revoke all on public.ai_uses from public, anon, authenticated, service_role;

create or replace function public.reserve_ai_use(p_academy uuid, p_user uuid, p_kind text) returns void language plpgsql security definer set search_path = '' as $$
declare most integer := case p_kind when 'words' then 20 when 'sort' then 20 when 'moment' then 10 end;
begin
  if most is null or p_academy is null or p_user is null then perform coach_private.v66_refuse('form'); end if;
  if not exists (select 1 from public.academies a where a.id = p_academy and a.owner_id = p_user) and not exists (select 1 from public.academy_staff s where s.academy_id = p_academy and s.user_id = p_user and s.revoked_at is null) then perform coach_private.v66_refuse('access'); end if;
  -- Calls of one person wait for each other, so two at once cannot both take the last place.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text, 202612281040));
  if (select count(*) from public.ai_uses u where u.user_id = p_user and u.kind = p_kind and u.at > pg_catalog.now() - interval '1 day') >= most then raise exception 'Daily limit' using errcode = 'P0409', hint = 'limit'; end if;
  insert into public.ai_uses(academy_id, user_id, kind) values (p_academy, p_user, p_kind);
end $$;
create or replace function public.ai_child_names(p_academy uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', s.id, 'names', pg_catalog.jsonb_build_array(s.name) || coalesce((select pg_catalog.jsonb_agg(distinct w.written) from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.written <> s.name), '[]'::jsonb)) order by s.id), '[]'::jsonb)
    from public.students s where s.academy_id = p_academy
$$;
revoke all on function public.reserve_ai_use(uuid,uuid,text), public.ai_child_names(uuid) from public, anon, authenticated;
grant execute on function public.reserve_ai_use(uuid,uuid,text), public.ai_child_names(uuid) to service_role;
notify pgrst, 'reload schema';
