-- Coach Plus V4+ (14 Dec 2026, lane L3, P129; P125-approved follow-up on #477; requirement 1.10, AGENTS.md A8).
-- The persona display name can reach parents and the public, so the server applies the same shared public-text rules as
-- the coach page: coach_private.public_text_error with the caller's own learner names (candidate 1826). Refused with 22023
-- and the shared message (coach_private.page_field_message). Covers coach_persona_save and any direct table write.
-- Only a new or changed, non-empty name is checked: an unchanged name never blocks saving other fields. A write to another
-- coach's row (user_id <> auth.uid()) is refused with 42501 first, before any roster is read (QA #483, no cross-tenant probe).
-- Apply order: after 202612131800_coach_persona.sql and 202612141826_coach_page_snapshot.sql. Additive only. Lane L3 range
-- 1800-1849. NOT APPLIED to parentplus-dev.
-- ROLLBACK: drop trigger coach_persona_name_check on public.coach_persona; drop function coach_private.coach_persona_name_check().
create or replace function coach_private.coach_persona_name_check() returns trigger language plpgsql security definer set search_path = '' as $$
declare e jsonb;
begin
  -- QA #483 (A8): refuse a write to another coach's row BEFORE reading any roster, so the error never reveals whether a name is one
  -- of that coach's learners (22023 vs 42501). App users carry a JWT subject; server roles (service_role, postgres) have none.
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if new.display_name is null or btrim(new.display_name) = '' then return new; end if;
  if tg_op = 'UPDATE' and new.display_name is not distinct from old.display_name then return new; end if;
  e := coach_private.public_text_error(new.display_name, coach_private.learner_tokens(new.user_id));
  if e is not null then
    raise exception '%', coach_private.page_field_message(e->>'kind') using errcode = '22023';
  end if;
  return new;
end $$;
revoke all on function coach_private.coach_persona_name_check() from public, anon, authenticated;
drop trigger if exists coach_persona_name_check on public.coach_persona;
create trigger coach_persona_name_check before insert or update of display_name on public.coach_persona
  for each row execute function coach_private.coach_persona_name_check();
