-- CANDIDATE (P277, V6 lane W4; review of #737). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612231800_v6_class_changes (move_class).
-- WHY: move a class without families hearing, cancel it, put it back: the class stood at its new time, marked as nothing to tell.
-- WHAT (additive): class_sessions remembers an untold move until families are told. Putting the class back then leaves it "not told".
--   The existing trigger function does the work, so move_class, cancel_class and mark_class_notice_sent stay as they are.
-- ROLLBACK: re-apply coach_private.class_notice_reset and its trigger from 202612051820; alter table public.class_sessions drop column moved_untold.
alter table public.class_sessions add column if not exists moved_untold boolean not null default false;
create or replace function coach_private.class_notice_reset() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.notice_state = 'sent' then new.moved_untold := false;
  elsif new.status = 'scheduled' and old.status = 'scheduled' and new.starts_at <> old.starts_at and new.notice_state = 'not_sent' then new.moved_untold := true; end if;
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    new.notice_state := case when new.moved_untold then 'not_sent' else 'none' end; new.notice_sent_at := null;
  end if;
  return new;
end $$;
drop trigger if exists class_notice_reset on public.class_sessions;
create trigger class_notice_reset before update on public.class_sessions for each row execute function coach_private.class_notice_reset();
