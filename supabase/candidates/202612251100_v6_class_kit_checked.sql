-- CANDIDATE (P291, V6 lane W7; QA-DEF-13563, V6-R-37). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612231830_v6_class_kit and 202612231835_v6_class_ages, and BEFORE the app that calls it is published: until it is there, an answer about kit or ages is not saved and the app says so (no lesson opens by it).
-- WHY: save_class_kit keeps the last answer only. A plan left open from before still asked about mats after the owner had said "Not yet"; one tap on "Yes" brought rolls and jumps back and nobody was told.
--   The answer about the children's ages had the same fault: lessons for 13 and over could stand on a class the owner had just called 3 to 5.
-- WHAT (additive): two functions, one for each answer. `seen_in` (`seen_band` for the ages) is the answer the coach was looking at: true, false or an age group, or null for "not answered yet". When the class has another answer by now, and it is not the one being given,
--   nothing is saved (P0409) and the app shows the answer that is there. Several things in one call are saved together or not at all. Who may answer, and which words are taken, is still decided by save_class_kit and save_class_ages.
--   The row of the class is held while it is decided, so of two people answering in the same moment the second is refused.
-- LEFT: save_class_kit and save_class_ages stay for app pages that are still open from before; a later candidate takes their grants away (P125, 24 Dec).
-- ROLLBACK: drop function public.save_class_kit_checked(uuid, text[], boolean, boolean); drop function public.save_class_ages_checked(uuid, text, text);
create or replace function public.save_class_kit_checked(target_batch uuid, items text[], have_in boolean, seen_in boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare b uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id)) for no key update;
  if b is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if exists (select 1 from unnest(items) i left join public.class_kit k on k.batch_id = b and k.item = lower(btrim(i)) where k.have is distinct from seen_in and k.have is distinct from have_in) then
    raise exception 'This was answered meanwhile' using errcode = 'P0409'; end if;
  perform public.save_class_kit(target_batch, items, have_in);
end $$;
revoke all on function public.save_class_kit_checked(uuid, text[], boolean, boolean) from public, anon;
grant execute on function public.save_class_kit_checked(uuid, text[], boolean, boolean) to authenticated;

create or replace function public.save_class_ages_checked(target_batch uuid, new_band text, seen_band text) returns void
language plpgsql security definer set search_path = '' as $$
declare b uuid; now_band text;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id)) for no key update;
  if b is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  select a.band into now_band from public.class_ages a where a.batch_id = b;
  if now_band is distinct from seen_band and now_band is distinct from new_band then raise exception 'This was answered meanwhile' using errcode = 'P0409'; end if;
  perform public.save_class_ages(target_batch, new_band);
end $$;
revoke all on function public.save_class_ages_checked(uuid, text, text) from public, anon;
grant execute on function public.save_class_ages_checked(uuid, text, text) to authenticated;
