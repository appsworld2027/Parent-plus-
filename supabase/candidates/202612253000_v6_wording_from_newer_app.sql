-- Coach Plus V6 wording page: the words of a newer app reach the database (P287, 24 Dec 2026; V6-R-48). Until now a line already in library_copy kept the words of the app that first loaded it, and the
-- next Publish sent those earlier words to every phone, over the app's newer ones.
--   library_copy.shipped_version  the number of the wording file (public/admin/copy-seed.json) a line was last loaded from. An older page never brings old words back
--   library_copy.founders         whose words are in use: true when a founder wrote or chose them, also when the app later takes the same sentence over (P266). A trigger keeps it right on every change of
--                                 the words in use, whichever function makes it; choosing the app's own words again clears it
--   library_copy_update           adds missing lines and renews changed ones. The words in use change only where they are the app's own: a founder's words, and a founder's choice of another version, stay.
--                                 A founder's longer line keeps its room (as in 202612231120), so no words are cut
--   library_copy_list             also says what the app itself says (shipped) and that number (v), so the page sends only what differs
-- library_copy_sync stays for pages that are still open or older.
-- NOT APPLIED. Run after 202612231120 and 202612252600, before or with the page. Additive, re-runnable, no words changed by running it.
-- ROLLBACK: drop function public.library_copy_update(int, jsonb); run the function library_copy_list of 202612231100 again; drop trigger library_copy_whose on public.library_copy; drop function coach_private.library_copy_whose();
--   alter table public.library_copy drop column shipped_version, drop column founders. (After 202612253100 roll that one back first.)
alter table public.library_copy add column if not exists shipped_version int not null default 0 check (shipped_version >= 0);
alter table public.library_copy add column if not exists founders boolean not null default false;
create or replace function coach_private.library_copy_whose() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.options ->> (new.live - 1) is distinct from old.options ->> (old.live - 1) then new.founders := new.options ->> (new.live - 1) is distinct from new.shipped ->> 0; end if;
  return new;
end $$;
revoke all on function coach_private.library_copy_whose() from public, anon, authenticated;
drop trigger if exists library_copy_whose on public.library_copy;
create trigger library_copy_whose before update on public.library_copy for each row execute function coach_private.library_copy_whose();
-- Words written before this file was run.
update public.library_copy c set founders = true where not c.founders and c.options ->> (c.live - 1) is distinct from c.shipped ->> 0;

create or replace function public.library_copy_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare last_copy jsonb;
begin
  perform coach_private.library_require_admin();
  select r.copy into last_copy from public.library_release r order by r.version desc limit 1;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'place', c.place, 'label', c.label, 'vars', c.vars, 'max', c.max_len, 'options', c.options, 'live', c.live,
    'inApp', coalesce(last_copy ->> c.id, c.shipped ->> 0), 'at', c.updated_at, 'shipped', c.shipped, 'v', c.shipped_version) order by c.sort, c.id) from public.library_copy c), '[]'::jsonb);
end $$;

create or replace function public.library_copy_update(p_version int, rows jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); r jsonb; o text; bad text; n int; done int := 0; c public.library_copy; w public.library_copy; at int; room int; names text[];
begin
  if p_version is null or p_version not between 1 and 100000 or jsonb_typeof(rows) is distinct from 'array' or jsonb_array_length(rows) > 2000 then raise exception 'Not a list of lines' using errcode = '22023'; end if;
  for r in select x from jsonb_array_elements(rows) x loop
    if jsonb_typeof(r -> 'options') is distinct from 'array' or jsonb_array_length(r -> 'options') not between 1 and 9 or jsonb_typeof(r -> 'vars') is distinct from 'array' or jsonb_typeof(r -> 'max') is distinct from 'number'
       or exists (select 1 from jsonb_array_elements(r -> 'options') e where jsonb_typeof(e) <> 'string') then raise exception '%: not a line of the app', r ->> 'id' using errcode = '22023'; end if;
    names := array(select jsonb_array_elements_text(r -> 'vars')); room := (r ->> 'max')::int;
    for o in select jsonb_array_elements_text(r -> 'options') loop
      bad := coach_private.library_text_problem(o, names, room);
      if bad is not null then raise exception '%: %', r ->> 'id', bad using errcode = '22023'; end if;
    end loop;
    insert into public.library_copy as l (id, place, label, vars, max_len, options, shipped, shipped_version, sort, updated_by)
    values (r ->> 'id', coalesce(r ->> 'place', ''), coalesce(r ->> 'label', ''), names, room, r -> 'options', r -> 'options', p_version, coalesce((r ->> 'sort')::int, 0), me) on conflict (id) do nothing;
    get diagnostics n = row_count; done := done + n; continue when n = 1;
    select * into c from public.library_copy l where l.id = r ->> 'id' for update;
    continue when p_version < c.shipped_version;
    w := c;
    if c.shipped is distinct from r -> 'options' and not c.founders then
      if c.options = c.shipped and c.live = 1 then w.options := r -> 'options';   -- nobody touched it
      else                                                                        -- other versions were written, but the app's own words are in use: those are renewed in their place
        select e.k into at from jsonb_array_elements_text(c.options) with ordinality e(txt, k) where e.txt = r #>> '{options,0}' limit 1;
        if at is null then w.options := jsonb_set(c.options, array[(c.live - 1)::text], r #> '{options,0}');
        elsif at <> c.live then w.options := c.options - (c.live - 1); w.live := at - (case when at > c.live then 1 else 0 end); end if;
      end if;
    end if;
    w.shipped := r -> 'options'; w.place := coalesce(r ->> 'place', ''); w.label := coalesce(r ->> 'label', ''); w.vars := names; w.sort := coalesce((r ->> 'sort')::int, 0);
    w.max_len := greatest(room, (select max(char_length(e)) from jsonb_array_elements_text(w.options) e));
    continue when w = c;
    update public.library_copy l set shipped = w.shipped, place = w.place, label = w.label, vars = w.vars, sort = w.sort, max_len = w.max_len, options = w.options, live = w.live, shipped_version = p_version,
      -- An open page can still save a line whose words, placeholders and room stayed the same.
      updated_at = case when (w.options, w.live, w.vars, w.max_len) is distinct from (c.options, c.live, c.vars, c.max_len) then clock_timestamp() else c.updated_at end where l.id = c.id;
    done := done + 1;
  end loop;
  return done;
end $$;
revoke all on function public.library_copy_list(), public.library_copy_update(int, jsonb) from public, anon, authenticated;
grant execute on function public.library_copy_list(), public.library_copy_update(int, jsonb) to authenticated;
