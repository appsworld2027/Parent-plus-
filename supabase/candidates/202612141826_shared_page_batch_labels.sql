-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.0 (P127, lane L5, 14 Dec 2026): batch labels on the shared page pass the public validator (MODULE-CONTRACTS 5.2 item 1).
-- Batches stay live (8.13: structured timings and seats need no republish), but a batch name is free text typed by the coach. A name that fails
-- coach_private.public_text_error (contact, address, claim, or a roster child's name) is shown to guests as "Class group"; the coach's batch is unchanged.
-- Also: no snapshot, no batches (a shared row without a published copy serves nothing, like get_shared_coach_page).
-- Depends on 202612061530_visitor_v4 and 202612141825_coach_page_snapshot. Validated on PGlite only (tests/v4plus/coach-page-snapshot-db.test.ts).
-- Rollback: re-create get_shared_page_batches from 202612061530_visitor_v4.
begin;
create or replace function public.get_shared_page_batches(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; toks text[];
begin
  if p_token is null or length(p_token) <> 64 then return '[]'::jsonb; end if;
  select c.user_id into owner from public.coach_pages c join public.provider_profiles pp using (user_id) join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and c.token = p_token;
  if owner is null then return '[]'::jsonb; end if;
  toks := coach_private.learner_tokens(owner);
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', case when coach_private.public_text_error(x.name, toks) is null then x.name else 'Class group' end,
      'seats', case when coach_private.trial_seats_free(x.id, null) > 0 then 'open' else 'full' end) order by x.name, x.id)
    from (select b.id, b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.archived_at is null order by b.name, b.id limit 50) x), '[]'::jsonb);
end $$;
revoke all on function public.get_shared_page_batches(text) from public, anon, authenticated;
grant execute on function public.get_shared_page_batches(text) to anon, authenticated;
commit;
