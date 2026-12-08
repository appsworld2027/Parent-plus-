-- CANDIDATE (P116 item 4, C9, 7 Dec 2026): an unrecorded observation draft is readable only by its author. NOT APPLIED.
-- Follow-up from the #404 review: the Feedback screen hides other authors' drafts, but the database let any reader of the
-- academy's observations read them (observations, observation_recipients, observation_versions). Decision (P116, recommended,
-- reversible): author only, the owner included (an owner does not read a staff member's unsent draft).
-- Recorded observations are unchanged, including the earlier draft revisions in their history.
-- Additive only: one helper and three RESTRICTIVE select policies. Restrictive policies are ANDed with every permissive policy,
-- so a later read policy (for example staff read access) cannot re-open drafts. Writes go through SECURITY DEFINER functions
-- (save_observation and friends), which are not affected. Validate on a disposable database only; P28 applies to parentplus-dev.
-- ROLLBACK: drop policy draft_author_only on public.observations, public.observation_recipients, public.observation_versions;
--           drop function coach_private.observation_draft_hidden(uuid).
create or replace function coach_private.observation_draft_hidden(target_observation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.observations o where o.id = target_observation and o.status = 'draft' and o.author_id is distinct from (select auth.uid()));
$$;
revoke all on function coach_private.observation_draft_hidden(uuid) from public, anon;
grant execute on function coach_private.observation_draft_hidden(uuid) to authenticated;

drop policy if exists draft_author_only on public.observations;
create policy draft_author_only on public.observations as restrictive for select to authenticated
  using (status <> 'draft' or author_id = (select auth.uid()));
drop policy if exists draft_author_only on public.observation_recipients;
create policy draft_author_only on public.observation_recipients as restrictive for select to authenticated
  using (not coach_private.observation_draft_hidden(observation_id));
drop policy if exists draft_author_only on public.observation_versions;
create policy draft_author_only on public.observation_versions as restrictive for select to authenticated
  using (not coach_private.observation_draft_hidden(observation_id));
