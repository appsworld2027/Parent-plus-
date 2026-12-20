-- CANDIDATE (Q134 Lane 5, #17/#20): server-side Teaching Path drafts so web coaches never lose drafts on tab close.
-- Additive only. Owner/coach only (never parent-readable). Approved versions remain in batch_teaching_paths.
-- ROLLBACK: drop function public.clear_teaching_path_draft(uuid), public.save_teaching_path_draft(uuid, jsonb, text),
--   public.get_teaching_path_draft(uuid); drop table public.batch_teaching_path_drafts;

create table if not exists public.batch_teaching_path_drafts (
  batch_id uuid primary key references public.batches(id) on delete cascade,
  academy_id uuid not null references public.academies(id) on delete cascade,
  stages jsonb not null default '[]'::jsonb,
  source text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid not null references auth.users(id)
);

alter table public.batch_teaching_path_drafts enable row level security;
revoke all on public.batch_teaching_path_drafts from public, anon, authenticated;
grant select on public.batch_teaching_path_drafts to authenticated;

drop policy if exists teaching_path_drafts_read on public.batch_teaching_path_drafts;
create policy teaching_path_drafts_read on public.batch_teaching_path_drafts
  for select to authenticated
  using (coach_private.owns_academy(academy_id));

create or replace function public.get_teaching_path_draft(target_batch uuid)
returns table(batch_id uuid, academy_id uuid, stages jsonb, source text, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  return query
    select d.batch_id, d.academy_id, d.stages, d.source, d.updated_at
    from public.batch_teaching_path_drafts d
    where d.batch_id = target_batch and coach_private.owns_academy(d.academy_id);
end $$;

create or replace function public.save_teaching_path_draft(target_batch uuid, draft_stages jsonb, draft_source text)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare acad uuid; ts timestamptz := now();
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select b.academy_id into acad from public.batches b where b.id = target_batch and coach_private.owns_academy(b.academy_id);
  if acad is null then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  if jsonb_typeof(coalesce(draft_stages, '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid draft stages' using errcode = '22023';
  end if;
  insert into public.batch_teaching_path_drafts(batch_id, academy_id, stages, source, updated_at, updated_by)
  values (target_batch, acad, coalesce(draft_stages, '[]'::jsonb), left(coalesce(draft_source, ''), 120), ts, auth.uid())
  on conflict (batch_id) do update
    set stages = excluded.stages,
        source = excluded.source,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by;
  return ts;
end $$;

create or replace function public.clear_teaching_path_draft(target_batch uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  delete from public.batch_teaching_path_drafts d
  where d.batch_id = target_batch and coach_private.owns_academy(d.academy_id);
end $$;

revoke all on function public.get_teaching_path_draft(uuid), public.save_teaching_path_draft(uuid, jsonb, text), public.clear_teaching_path_draft(uuid) from public, anon;
grant execute on function public.get_teaching_path_draft(uuid), public.save_teaching_path_draft(uuid, jsonb, text), public.clear_teaching_path_draft(uuid) to authenticated;
