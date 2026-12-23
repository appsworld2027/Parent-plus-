-- CANDIDATE (P280, S1, 23 Dec 2026). NOT applied to any hosted database; P125 applies it after independent review.
-- Needs: 202612010061 and 202612010062. Additive: no table, column or row changes. Safe to run twice.
-- Why: save_student_safety_card replaces the whole card and compares nothing. Phone A saved a new emergency number; phone B, which had opened the card
-- earlier, changed only who may pick up, and the OLD number came back with "Safety card saved". Nobody was told.
-- Now the app sends the card it had read. When the kept card is another one, nothing is written and the answer is P0409; the app shows both and the owner chooses.
-- ORDER: apply it when the new app is out. An app from before it can still make a child's first card, but can no longer change an existing card: it says "could not be saved".

-- 1. Save only over the card that was read. was_contact null: there was no card.
create or replace function public.save_safety_card_checked(target_student uuid, contact_text text, pickup_text text, was_contact text, was_pickup text)
returns void language plpgsql security definer set search_path = '' as $$
declare a uuid; c text := btrim(coalesce(contact_text, '')); p text := btrim(coalesce(pickup_text, '')); kept public.student_safety_cards%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select academy_id into a from public.students where id = target_student;
  if a is null or not coach_private.owns_academy(a) then raise exception 'Not available' using errcode = '42501'; end if;
  if c = '' or char_length(c) > 200 or char_length(p) > 300 then raise exception 'Invalid safety card' using errcode = '22023'; end if;
  if was_contact is null then
    insert into public.student_safety_cards(student_id, academy_id, emergency_contact, pickup, consent_recorded, updated_by)
    values (target_student, a, c, p, false, auth.uid()) on conflict (student_id) do nothing;
    if found then return; end if;
  end if;
  select * into kept from public.student_safety_cards where student_id = target_student for update; -- two phones at once: the second waits here, then sees the first one's card
  if kept.emergency_contact = c and kept.pickup = p then return; end if; -- already so, for example a second try after a lost answer
  if kept.student_id is null or was_contact is null or kept.emergency_contact is distinct from was_contact or kept.pickup is distinct from coalesce(was_pickup, '') then
    raise exception 'This card was changed on another phone' using errcode = 'P0409'; -- never says what is on the card
  end if;
  update public.student_safety_cards set emergency_contact = c, pickup = p, updated_by = auth.uid(), updated_at = now() where student_id = target_student;
end $$;
revoke all on function public.save_safety_card_checked(uuid, text, text, text, text) from public, anon;
grant execute on function public.save_safety_card_checked(uuid, text, text, text, text) to authenticated;

-- 2. The earlier function, same signature and grants: an older app says nothing about what it had read, so it may make the first card and never replaces a different one.
create or replace function public.save_student_safety_card(target_student uuid, contact_text text, pickup_text text, consent boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.save_safety_card_checked(target_student, contact_text, pickup_text, null, null);
end $$;
revoke all on function public.save_student_safety_card(uuid, text, text, boolean) from public, anon;
grant execute on function public.save_student_safety_card(uuid, text, text, boolean) to authenticated;

-- ROLLBACK (manual): re-run section 2 of 202612010062, then drop function public.save_safety_card_checked(uuid, text, text, text, text). The app then reads the card again before it saves.
