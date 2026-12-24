-- Coach Plus V6 wording page: a published release holds only the lines whose words are a founder's (library_copy.founders; P125, 24 Dec 2026). Until now every release was a full copy, so after an app update phones kept the
-- earlier words of every line until a founder pressed Publish again. The app already shows its own words for a line that is not in the release (src/library/copy.ts, live).
--   coach_private.library_copy_words(jsonb)  what each line reads under a release: its words there, or else the app's own
--   library_release.changed_only  true for these releases, false for the full copies published before
--   library_copy_publish    refuses when the newest release already holds exactly this (a full copy: when every line already reads like that). An empty release is right: all lines are the app's own again
--   library_copy_history    counts the lines that read differently from the version before (the first: from the app's own)
--   library_copy_restore    a line that is not in the older version goes back to the app's own words. When a line has nine versions and the older words are not among them it asks to remove one; before, it
--                           dropped one a founder wrote (P266 on 202612252600). Whose words they are comes back too: a line in the version is the founder's, any other the app's
-- Releases published before this file hold every line. They keep working as they are and can be gone back to; the next Publish holds only what differs.
-- Known: going back to such a full release after an app update brings back the app's earlier words too, as that version had them.
-- NOT APPLIED. Run after 202612253000. Additive, re-runnable, no data changed, same names, arguments and rights. ROLLBACK: run library_copy_snapshot, library_copy_publish and library_copy_history of 202612231100
--   and library_copy_restore of 202612252600 again; drop function coach_private.library_copy_words(jsonb); alter table public.library_release drop column changed_only. Releases made meanwhile still show rightly, but publish once after the rollback.
alter table public.library_release add column if not exists changed_only boolean not null default false; -- not readable by the app: its grants name columns

create or replace function coach_private.library_copy_words(p_copy jsonb) returns table (id text, words text) language sql stable set search_path = '' as $$
  select c.id, coalesce(e.value, c.shipped ->> 0) from public.library_copy c left join jsonb_each_text(coalesce(p_copy, '{}'::jsonb)) e on e.key = c.id
$$;

create or replace function coach_private.library_copy_snapshot() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.id, c.options ->> (c.live - 1)), '{}'::jsonb) from public.library_copy c where c.founders
$$;

create or replace function public.library_copy_publish(p_note text default '') returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); last public.library_release; snap jsonb; v int;
begin
  perform pg_advisory_xact_lock(hashtext('library_copy_publish'));
  if not exists (select 1 from public.library_copy) then raise exception 'There is nothing to publish yet' using errcode = '22023'; end if;
  select * into last from public.library_release order by version desc limit 1;
  snap := coach_private.library_copy_snapshot();
  -- Same words on phones is not enough: a founder's sentence that the app took over must still go out once, or be taken out once, before the app changes that line (P266). A full copy is judged by its words.
  if (case when last.version is null or last.changed_only then snap = coalesce(last.copy, '{}'::jsonb)
      else not exists (select 1 from coach_private.library_copy_words(last.copy) w join public.library_copy c on c.id = w.id where w.words is distinct from c.options ->> (c.live - 1)) end) then
    raise exception 'The app already has this wording' using errcode = '22023'; end if;
  v := coalesce(last.version, 0) + 1;
  insert into public.library_release(version, copy, note, published_by, changed_only) values (v, snap, left(coalesce(p_note, ''), 300), me, true);
  return v;
end $$;

create or replace function public.library_copy_history() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.library_require_admin();
  return coalesce((select jsonb_agg(x) from (select r.version, r.note, r.published_at as at,
    (select count(*) from coach_private.library_copy_words(r.copy) w join coach_private.library_copy_words((select p.copy from public.library_release p where p.version < r.version order by p.version desc limit 1)) b on b.id = w.id
      where b.words is distinct from w.words) as changed
    from public.library_release r order by r.version desc limit 30) x), '[]'::jsonb);
end $$;

create or replace function public.library_copy_restore(p_version int) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); old jsonb; only_changed boolean := true; c record; at int;
begin
  perform pg_advisory_xact_lock(hashtext('library_copy_publish'));
  -- 0: the wording that came with the app, which is a version without any line.
  if p_version = 0 then old := '{}'::jsonb; else select r.copy, r.changed_only into old, only_changed from public.library_release r where r.version = p_version; end if;
  if old is null then raise exception 'That version does not exist' using errcode = '22023'; end if;
  for c in select l.*, w.words from public.library_copy l join coach_private.library_copy_words(old) w on w.id = l.id where w.words is distinct from l.options ->> (l.live - 1) order by l.sort, l.id for update of l loop
    select e.n into at from jsonb_array_elements_text(c.options) with ordinality e(txt, n) where e.txt = c.words limit 1;
    if at is null then
      if jsonb_array_length(c.options) >= 9 then raise exception 'Remove a version first: “%” (%) already has nine', left(c.options ->> (c.live - 1), 40), concat_ws(', ', nullif(c.place, ''), nullif(c.label, '')) using errcode = '22023'; end if;
      c.options := c.options || to_jsonb(c.words); at := jsonb_array_length(c.options);
    end if;
    update public.library_copy set options = c.options, live = at, updated_at = clock_timestamp(), updated_by = me where id = c.id;
  end loop;
  -- A full copy does not say whose words it holds: there the trigger of 202612253000 has judged each line by its words.
  if only_changed then update public.library_copy l set founders = old ? l.id where l.founders is distinct from old ? l.id; end if;
  return public.library_copy_publish(case when p_version = 0 then 'Went back to the wording that came with the app' else 'Went back to version ' || p_version end);
end $$;

revoke all on function coach_private.library_copy_words(jsonb), coach_private.library_copy_snapshot(), public.library_copy_publish(text), public.library_copy_history(), public.library_copy_restore(int) from public, anon, authenticated;
grant execute on function public.library_copy_publish(text), public.library_copy_history(), public.library_copy_restore(int) to authenticated;
