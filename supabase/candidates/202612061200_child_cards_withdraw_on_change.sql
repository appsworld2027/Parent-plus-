-- CANDIDATE (Coach Plus V7, S-27 G7 findings MEDIUM and LOW, P98, 6 Dec 2026). Additive only; safe to run twice.
-- Requires candidates/202612061000_child_cards.sql and candidates/202611290034_teaching_path.sql (public.text_reads_as_promise).
-- Validated on a disposable in-memory Postgres by tests/child-cards-withdraw-trigger-db.test.ts. Hosted: docs/engineering/DATABASE_CHANGES.md.
-- (1) The server withdraws an APPROVED child card whenever the records of that child's month change (attendance added, changed or
--     removed; a recorded note edited or removed; a child added to or removed from a note). Month = the academy's local month.
--     It never edits a card text and never touches what was already sent to a family (a sent card is a dated snapshot; DECISIONS_LOG 6 Dec).
-- (2) approve_child_card also refuses promise wording in the card body (same guard as the idea), not only in the idea.
-- ROLLBACK: drop trigger child_card_attendance_changed on public.attendance; drop trigger child_card_observation_changed on public.observations;
--   drop trigger child_card_recipient_changed on public.observation_recipients; drop function coach_private.child_card_attendance_changed(),
--   coach_private.child_card_observation_changed(), coach_private.child_card_recipient_changed(), coach_private.withdraw_child_card_for(uuid,uuid,timestamptz);
--   re-run candidates/202612061000_child_cards.sql to restore the earlier approve_child_card.

create or replace function coach_private.withdraw_child_card_for(target_academy uuid, target_student uuid, at_time timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare tz text;
begin
  if target_academy is null or target_student is null or at_time is null then return; end if;
  select coalesce(timezone, 'Asia/Kolkata') into tz from public.academies where id = target_academy;
  update public.child_cards set status = 'withdrawn', withdrawn_at = now()
   where academy_id = target_academy and student_id = target_student and status = 'approved'
     and month = to_char(at_time at time zone coalesce(tz, 'Asia/Kolkata'), 'YYYY-MM');
end $$;
revoke all on function coach_private.withdraw_child_card_for(uuid,uuid,timestamptz) from public, anon, authenticated;

create or replace function coach_private.child_card_attendance_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and (tg_op = 'DELETE' or (old.status, old.session_id, old.student_id) is distinct from (new.status, new.session_id, new.student_id)) then
    perform coach_private.withdraw_child_card_for(old.academy_id, old.student_id, (select starts_at from public.class_sessions where id = old.session_id));
  end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and (old.status, old.session_id, old.student_id) is distinct from (new.status, new.session_id, new.student_id)) then
    perform coach_private.withdraw_child_card_for(new.academy_id, new.student_id, (select starts_at from public.class_sessions where id = new.session_id));
  end if;
  return null;
end $$;

create or replace function coach_private.child_card_observation_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if tg_op = 'UPDATE' and (old.note, old.status, old.audience, old.recorded_at) is not distinct from (new.note, new.status, new.audience, new.recorded_at) then return null; end if;
  for r in select student_id from public.observation_recipients where observation_id = old.id loop
    perform coach_private.withdraw_child_card_for(old.academy_id, r.student_id, old.recorded_at);
    if tg_op = 'UPDATE' then perform coach_private.withdraw_child_card_for(new.academy_id, r.student_id, new.recorded_at); end if;
  end loop;
  return null;
end $$;

create or replace function coach_private.child_card_recipient_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
declare rec public.observation_recipients;
begin
  rec := case when tg_op = 'DELETE' then old else new end;
  perform coach_private.withdraw_child_card_for(rec.academy_id, rec.student_id, (select recorded_at from public.observations where id = rec.observation_id));
  return null;
end $$;
revoke all on function coach_private.child_card_attendance_changed(), coach_private.child_card_observation_changed(), coach_private.child_card_recipient_changed() from public, anon, authenticated;

drop trigger if exists child_card_attendance_changed on public.attendance;
create trigger child_card_attendance_changed after insert or update or delete on public.attendance for each row execute function coach_private.child_card_attendance_changed();
drop trigger if exists child_card_observation_changed on public.observations;
create trigger child_card_observation_changed after update or delete on public.observations for each row execute function coach_private.child_card_observation_changed();
drop trigger if exists child_card_recipient_changed on public.observation_recipients;
create trigger child_card_recipient_changed after insert or delete on public.observation_recipients for each row execute function coach_private.child_card_recipient_changed();

create or replace function public.approve_child_card(target_academy uuid, target_student uuid, card_month text, card_signature text, card_idea text, card_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid; clean_idea text := btrim(coalesce(card_idea, ''));
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  if not exists (select 1 from public.students where id = target_student and academy_id = target_academy) then raise exception 'Child unavailable' using errcode = '42501'; end if;
  if card_month is null or card_month !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'Month is not valid' using errcode = '22023'; end if;
  if card_signature is null or char_length(card_signature) not between 1 and 200 then raise exception 'Signature is not valid' using errcode = '22023'; end if;
  if card_body is null or btrim(card_body) = '' then raise exception 'There is nothing recorded to share yet.' using errcode = '22023'; end if;
  if char_length(card_body) > 4000 or char_length(clean_idea) > 200 then raise exception 'The card is too long' using errcode = '22023'; end if;
  if public.text_reads_as_promise(clean_idea) then raise exception 'The idea promises an outcome. Rewrite it as something to try.' using errcode = '22023'; end if;
  if public.text_reads_as_promise(card_body) then raise exception 'The card promises an outcome. Edit the note so it says what happened in class.' using errcode = '22023'; end if;
  insert into public.child_cards(academy_id, student_id, month, status, signature, idea, card_text, approved_by)
  values (target_academy, target_student, card_month, 'approved', card_signature, clean_idea, card_body, auth.uid())
  on conflict (academy_id, student_id, month) do update
    set status = 'approved', signature = excluded.signature, idea = excluded.idea, card_text = excluded.card_text,
        approved_by = excluded.approved_by, approved_at = now(), withdrawn_at = null
    where (public.child_cards.status, public.child_cards.signature, public.child_cards.idea, public.child_cards.card_text)
          is distinct from ('approved'::text, excluded.signature, excluded.idea, excluded.card_text)
  returning id into cid;
  if cid is null then select id into cid from public.child_cards where academy_id = target_academy and student_id = target_student and month = card_month; end if;
  return cid;
end $$;
revoke all on function public.approve_child_card(uuid,uuid,text,text,text,text) from public, anon;
grant execute on function public.approve_child_card(uuid,uuid,text,text,text,text) to authenticated;
