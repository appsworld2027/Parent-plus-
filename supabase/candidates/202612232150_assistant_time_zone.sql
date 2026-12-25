-- QA-DEF-13348: an assistant's class list wrote times in the phone's time zone. assistant_my_access() now also says the academy's time zone.
-- Additive: one more key in the answer, same signature, same grants, no row changes. Apps that do not know the key ignore it. Safe to run twice.
-- Undo: run the function assistant_my_access() of 202611300079 again.
create or replace function public.assistant_my_access()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select ag.id, ag.academy_id into g from coach_private.active_assistant(auth.uid()) ag limit 1;
  if g.id is null then return null; end if;
  return (select pg_catalog.jsonb_build_object('academy_id', a.id, 'academy_name', a.name, 'expires_at', x.expires_at, 'timezone', a.timezone,
    'batches', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', b.id, 'name', b.name) order by b.name) from public.academy_assistant_batches ab join public.batches b on b.id = ab.batch_id and b.academy_id = ab.academy_id and b.archived_at is null where ab.assistant_id = g.id), '[]'::jsonb))
    from public.academy_assistants x join public.academies a on a.id = x.academy_id where x.id = g.id);
end $$;
