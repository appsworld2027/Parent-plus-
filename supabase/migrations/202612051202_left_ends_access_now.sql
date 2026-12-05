-- Lane L3 (families), 5 Dec 2026. ADDITIVE ONLY. Apply to parentplus-dev only, after 202612051200.
-- S-41: when the coach saves an end date that has already passed on a child's last enrolment, parent access ends at that
-- moment (not at the next families sweep). Uses coach_private.end_left_access from 1200, which acts only when no
-- enrolment remains current or future, so leaving one of two batches or a future end date keeps access.
begin;
do $$ begin
  if to_regprocedure('coach_private.end_left_access(uuid)') is null then raise exception 'Apply 202612051200 first'; end if;
end $$;

create or replace function coach_private.end_access_when_left() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.ends_on is not null and new.ends_on is distinct from old.ends_on then
    perform coach_private.end_left_access(new.student_id);
  end if;
  return null;
end $$;
revoke all on function coach_private.end_access_when_left() from public,anon,authenticated;
drop trigger if exists end_access_when_left on public.enrolments;
create trigger end_access_when_left after update of ends_on on public.enrolments for each row execute function coach_private.end_access_when_left();

do $$ begin if to_regclass('coach_private.schema_migrations') is not null then insert into coach_private.schema_migrations(version) values('202612051202') on conflict do nothing; end if; end $$;
notify pgrst,'reload schema';
commit;
