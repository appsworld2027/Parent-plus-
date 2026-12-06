-- CANDIDATE (Coach Plus V7, child card, S-27 T9; prototype v4 V.card, state model "Child card"). Additive only; safe to run twice.
-- Requires migrations 001-014 (coach_private.owns_academy, academies, students, parent_coach_links) and
-- candidates/202611290034_teaching_path.sql (public.text_reads_as_promise, S-06 guard, 6 Dec 2026).
-- Validated on a disposable in-memory Postgres by tests/child-cards-db.test.ts. Hosted: see docs/engineering/DATABASE_CHANGES.md.
-- One card per child per month. Only an APPROVED card is ever readable by a parent, and only by the parent of an ACTIVE link to that child.
-- The card text is child content: it stays inside Parent Plus (read in the app through RLS); nothing here sends it anywhere.
-- The coach approves with a signature (fingerprint) of the records; when the records change the app withdraws the card and the coach approves again.
-- ROLLBACK: drop function public.approve_child_card(uuid,uuid,text,text,text,text), public.withdraw_child_card(uuid,uuid,text); drop table public.child_cards;

create table if not exists public.child_cards (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  student_id uuid not null,
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  status text not null check (status in ('approved', 'withdrawn')),
  signature text not null check (char_length(signature) between 1 and 200),
  idea text not null default '' check (char_length(idea) <= 200 and not public.text_reads_as_promise(idea)),
  card_text text not null check (char_length(btrim(card_text)) between 1 and 4000),
  approved_by uuid not null references auth.users(id),
  approved_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  unique (academy_id, student_id, month),
  foreign key (student_id, academy_id) references public.students(id, academy_id)
);
alter table public.child_cards enable row level security;
revoke all on public.child_cards from public, anon, authenticated;
grant select on public.child_cards to authenticated;
drop policy if exists child_cards_owner_read on public.child_cards;
create policy child_cards_owner_read on public.child_cards for select to authenticated using (coach_private.owns_academy(academy_id));
-- Parents: approved cards of a child they are actively linked to, nothing else (fail closed: no link, ended link or withdrawn card = no row).
drop policy if exists child_cards_parent_read on public.child_cards;
create policy child_cards_parent_read on public.child_cards for select to authenticated using (
  status = 'approved' and exists (
    select 1 from public.parent_coach_links l
     where l.active and l.parent_user_id = auth.uid() and l.academy_id = child_cards.academy_id and l.student_id = child_cards.student_id));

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

create or replace function public.withdraw_child_card(target_academy uuid, target_student uuid, card_month text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  update public.child_cards set status = 'withdrawn', withdrawn_at = now()
   where academy_id = target_academy and student_id = target_student and month = card_month and status = 'approved';
end $$;

revoke all on function public.approve_child_card(uuid,uuid,text,text,text,text), public.withdraw_child_card(uuid,uuid,text) from public, anon;
grant execute on function public.approve_child_card(uuid,uuid,text,text,text,text), public.withdraw_child_card(uuid,uuid,text) to authenticated;
