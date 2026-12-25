-- Coach Plus V6, lane identity (V6-SCR-39). "Publish adds every class with coming sessions that the coach has not left off."
-- show_on_page alone cannot tell "left off" from "never chosen". page_left_off is set by the database when a class is taken
-- off the page and cleared when it is put on, so the earlier editor needs no change. Additive; NOT applied to any hosted project.
-- Backfill, once: where an academy already has a class on its page, its other classes count as left off (publishes nothing new).
-- ROLLBACK: drop trigger batch_page_left_off on public.batches; drop function coach_private.batch_page_left_off(); alter table public.batches drop column page_left_off;
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'batches' and column_name = 'page_left_off') then
    alter table public.batches add column page_left_off boolean not null default false;
    update public.batches b set page_left_off = true
      where not b.show_on_page and exists (select 1 from public.batches o where o.academy_id = b.academy_id and o.show_on_page and o.archived_at is null);
  end if;
end $$;

create or replace function coach_private.batch_page_left_off() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.show_on_page then new.page_left_off := false;
  elsif old.show_on_page then new.page_left_off := true;
  end if;
  return new;
end $$;
revoke all on function coach_private.batch_page_left_off() from public, anon, authenticated;
drop trigger if exists batch_page_left_off on public.batches;
create trigger batch_page_left_off before update of show_on_page on public.batches for each row execute function coach_private.batch_page_left_off();
