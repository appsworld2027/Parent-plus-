-- Candidate 202612160800 (lane draft-rpc, requirement 3.02 residual): atomic INSERT-IF-EMPTY for the automatic private page draft.
-- Problem 1 (the race): src/space/ensureDraft.ts read get_my_coach_page, then wrote with save_coach_page, an UPSERT. Two devices that both read "empty"
--   would both write and the second would overwrite the first (or a coach edit made between the read and the write). One statement fixes it:
--   public.ensure_coach_page_draft does INSERT ... ON CONFLICT (user_id) DO NOTHING, so the database, not the client, decides who is first. A second
--   concurrent caller waits on the unique key, then does nothing. An existing row is returned unchanged; it is never updated, never published.
-- Problem 2 (found while testing, 16 Dec): the draft has no area and usually no age group (those are unknown, never invented), but the V4 column checks
--   (202611290040) demand area 2..80, age_group 1..60 and about 20..600 characters, so save_coach_page refused every automatic draft with 'Invalid page'.
--   Fix, relaxing only the MINIMUM length of age_group and area (and re-stating the other rules unchanged): an EMPTY value is allowed in a private draft. The old
--   'about' minimum (20) is kept, because the draft's about text is always at least that long (pack text). So nothing blank can reach guests:
--   trigger coach_private.page_shared_needs_fields refuses status 'shared' (publish, or any later save of a shared page) while about, age_group or area is blank
--   (errcode 23514, which save_coach_page already maps to 22023 'Invalid page'). Publish also still runs page_field_errors on the text.
-- Additive: one function, one trigger function + trigger, two constraints replaced by weaker-minimum versions. No table or column is added or dropped; no data changes.
-- SECURITY DEFINER review (AGENTS C9): set search_path = ''; owner is auth.uid() (no user id parameter); email-verified and provider-profile gate as save_coach_page;
--   revoke all from public, anon, authenticated; grant execute to authenticated only; fails closed (42501 not verified, 22023 invalid or nothing to draft).
-- Depends on 202611290040 (and its chain). Validated on PGlite only (tests/v4plus/ensure-draft-rpc-db.test.ts). NOT APPLIED: the orchestrator applies it under C2/C8.
-- ROLLBACK: drop function public.ensure_coach_page_draft(text,text,text,text,text); drop trigger page_shared_needs_fields on public.coach_pages; drop function
--   coach_private.page_shared_needs_fields(); re-add coach_pages_age_group_check (char_length(age_group) between 1 and 60) and coach_pages_area_check from 202611290040
--   (only possible once no draft row has an empty age_group or area).
-- Until applied, the client falls back to the old read-then-save_coach_page path (which, until this is applied, is refused for drafts with an empty area).
begin;

alter table public.coach_pages drop constraint if exists coach_pages_age_group_check;
alter table public.coach_pages add constraint coach_pages_age_group_check check (char_length(age_group) <= 60);
alter table public.coach_pages drop constraint if exists coach_pages_area_check;
alter table public.coach_pages add constraint coach_pages_area_check check (area = '' or (char_length(area) between 2 and 80 and area !~ '[0-9०-९٠-٩۰-۹০-৯௦-௯౦-౯೦-೯]' and area !~* '\y(flats?|houses?|plots?|doors?|streets?|st|roads?|rd|lanes?|apartments?|apt|cross|floors?|blocks?|sector|avenues?|ave|villas?|towers?|colony|society|residency|marg|my home|my house|my place)\y'));

-- A page can be (or stay) shared only when its required fields are filled in. Blank is allowed in a private draft only.
create or replace function coach_private.page_shared_needs_fields() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'shared' and (char_length(new.about) < 20 or char_length(btrim(new.age_group)) < 1 or char_length(new.area) < 2) then
    raise exception 'Fill in about, age group and area before sharing' using errcode = '23514';
  end if;
  return new;
end $$;
drop trigger if exists page_shared_needs_fields on public.coach_pages;
create trigger page_shared_needs_fields before insert or update on public.coach_pages for each row execute function coach_private.page_shared_needs_fields();

-- Insert-if-empty. Returns the page exactly as get_my_coach_page does, plus created (true only when THIS call made the row).
create or replace function public.ensure_coach_page_draft(p_activity text, p_about text, p_age_group text, p_area text, p_price_note text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare made integer;
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid()) then raise exception 'Get verified first' using errcode = '42501'; end if;
  if btrim(coalesce(p_activity, '')) = '' and btrim(coalesce(p_about, '')) = '' then raise exception 'Nothing to draft' using errcode = '22023'; end if;
  begin
    insert into public.coach_pages (user_id, activity, about, age_group, area, price_note)
    values (auth.uid(), btrim(coalesce(p_activity, '')), btrim(coalesce(p_about, '')), btrim(coalesce(p_age_group, '')), btrim(coalesce(p_area, '')), btrim(coalesce(p_price_note, '')))
    on conflict (user_id) do nothing;
    get diagnostics made = row_count;
  exception when check_violation then raise exception 'Invalid page' using errcode = '22023';
  end;
  return public.get_my_coach_page() || jsonb_build_object('created', made = 1);
end $$;
revoke all on function public.ensure_coach_page_draft(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.ensure_coach_page_draft(text, text, text, text, text) to authenticated;
commit;
