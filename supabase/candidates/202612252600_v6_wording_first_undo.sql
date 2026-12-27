-- Coach Plus V6 wording page: the first publish can be undone too (QA-DEF-14442, V6-R-48 "every publish can be undone"). library_copy_restore(0) publishes the wording that came with the app;
-- any other number works as before. What a founder wrote stays on each line as a version to choose.
-- NOT APPLIED. Run after 202612231100. Same name, arguments and rights; no data changed; re-runnable. ROLLBACK: run the function library_copy_restore of 202612231100 again.
create or replace function public.library_copy_restore(p_version int) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); old jsonb; c public.library_copy; t text; at int;
begin
  perform pg_advisory_xact_lock(hashtext('library_copy_publish'));
  -- 0: what each line said when it came with the app. It is kept beside every line, so the first publish can be undone too.
  if p_version = 0 then select jsonb_object_agg(l.id, l.shipped ->> 0) into old from public.library_copy l; else select r.copy into old from public.library_release r where r.version = p_version; end if;
  if old is null or old = '{}'::jsonb then raise exception 'That version does not exist' using errcode = '22023'; end if;
  for c in select * from public.library_copy for update loop
    t := old ->> c.id;
    continue when t is null or t = c.options ->> (c.live - 1);
    select e.n into at from jsonb_array_elements_text(c.options) with ordinality e(txt, n) where e.txt = t limit 1;
    if at is null then
      if jsonb_array_length(c.options) >= 9 then c.options := c.options - (case when c.live = 1 then 1 else 0 end); end if;
      c.options := c.options || to_jsonb(t); at := jsonb_array_length(c.options);
    end if;
    update public.library_copy set options = c.options, live = at, updated_at = clock_timestamp(), updated_by = me where id = c.id;
  end loop;
  return public.library_copy_publish(case when p_version = 0 then 'Went back to the wording that came with the app' else 'Went back to version ' || p_version end);
end $$;
revoke all on function public.library_copy_restore(int) from public, anon, authenticated;
grant execute on function public.library_copy_restore(int) to authenticated;
