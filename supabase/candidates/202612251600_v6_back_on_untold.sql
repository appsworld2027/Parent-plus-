-- CANDIDATE (P292, V6; QA-DEF-13740, S2). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612231820_v6_moved_untold, whose trigger function it replaces.
-- WHY: a class was cancelled and families were told. The coach puts it back on, and that message fails or may not be sent. The class was then marked as "nothing to tell", so the app offered no second try and families went on
--   believing that it is cancelled.
-- WHAT (additive): class_sessions remembers that families have read "cancelled" (cancel_told) until a message about the class as it is on has reached them. Put back on before that, and still to come, it is "not told".
--   This also holds where the class is put back, cancelled again and put back without a word. A class whose families never heard of the cancellation owes nothing, as before; nor does one whose time is over.
--   Classes that were cancelled and told before this file count too, without a change to their rows. An untold move is remembered as before.
--   cancel_class, move_class, save_class_session, cancel_classes_for_day and mark_class_notice_sent stay as they are. Nothing is sent by this. No policy or grant changes, no child data.
-- ROLLBACK: re-apply coach_private.class_notice_reset and its trigger from 202612231820; alter table public.class_sessions drop column cancel_told.
alter table public.class_sessions add column if not exists cancel_told boolean not null default false;
create or replace function coach_private.class_notice_reset() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.notice_state = 'sent' then
    new.moved_untold := false;
    -- What families were told is about the class as it stands: only an update that leaves its status alone is a message.
    if new.status = old.status then new.cancel_told := new.status = 'cancelled'; end if;
  elsif new.status = 'scheduled' and old.status = 'scheduled' and new.starts_at <> old.starts_at and new.notice_state = 'not_sent' then new.moved_untold := true; end if;
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    new.cancel_told := old.cancel_told or old.notice_state = 'sent';
    new.notice_state := case when new.moved_untold or (new.cancel_told and new.status = 'scheduled' and new.starts_at > now()) then 'not_sent' else 'none' end; new.notice_sent_at := null;
  end if;
  return new;
end $$;
drop trigger if exists class_notice_reset on public.class_sessions;
create trigger class_notice_reset before update on public.class_sessions for each row execute function coach_private.class_notice_reset();
