-- CANDIDATE (Coach Plus V7, workshops and camps with an optional kit fee, S-42, W5-T4/T5). Applied to parentplus-dev only on 5 Dec 2026 (see DATABASE_CHANGES.md). Additive only; safe to run twice.
-- Requires migrations 001-014 (coach_private.owns_academy, academies, students). Validated on a disposable in-memory Postgres by testing/v4/db/progress/S-42-camp-kit-fee-lines.test.ts.
-- ROLLBACK: drop function public.create_workshop(uuid,uuid,text,date,date,integer,bigint,bigint), public.enrol_in_workshop(uuid,uuid,uuid,boolean,uuid), public.cancel_workshop(uuid,uuid,text);
-- the tables may stay (inert without the functions). Money is whole paise. Fee and kit are separate lines. Cancelling is in-app only and never refunds by itself.

create table if not exists public.workshops (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  title text not null check (length(btrim(title)) between 1 and 120),
  starts_on date not null, ends_on date not null check (ends_on >= starts_on),
  capacity integer not null check (capacity between 1 and 500),
  fee_paise bigint not null check (fee_paise between 0 and 100000000000),
  kit_fee_paise bigint not null default 0 check (kit_fee_paise between 0 and 100000000000),
  status text not null default 'open' check (status in ('open','cancelled')),
  cancel_reason text, cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, academy_id)
);
create table if not exists public.workshop_invoices (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  workshop_id uuid not null, student_id uuid not null references public.students(id),
  total_paise bigint not null check (total_paise >= 0), created_at timestamptz not null default now(),
  unique (id, academy_id), foreign key (workshop_id, academy_id) references public.workshops(id, academy_id)
);
create table if not exists public.workshop_invoice_lines (
  invoice_id uuid not null references public.workshop_invoices(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  position integer not null, kind text not null check (kind in ('fee','kit')),
  amount_paise bigint not null check (amount_paise >= 0), primary key (invoice_id, position)
);
create table if not exists public.workshop_enrolments (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  workshop_id uuid not null, student_id uuid not null references public.students(id),
  with_kit boolean not null default false,
  request_id uuid not null unique, invoice_id uuid not null references public.workshop_invoices(id),
  created_at timestamptz not null default now(),
  unique (workshop_id, student_id), foreign key (workshop_id, academy_id) references public.workshops(id, academy_id)
);
-- In-app notices only: ids and kind, never child content (src/contracts delivery rules).
create table if not exists public.workshop_notices (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  workshop_id uuid not null, student_id uuid not null references public.students(id),
  kind text not null check (kind in ('cancelled')), created_at timestamptz not null default now(),
  unique (workshop_id, student_id, kind), foreign key (workshop_id, academy_id) references public.workshops(id, academy_id)
);
do $$ declare t text; begin
  foreach t in array array['workshops','workshop_invoices','workshop_invoice_lines','workshop_enrolments','workshop_notices'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (coach_private.owns_academy(academy_id))', t || '_owner_read', t);
  end loop;
end $$;

create or replace function public.create_workshop(target_academy uuid, workshop_id uuid, title_in text, starts_on_in date, ends_on_in date, capacity_in integer, fee_paise_in bigint, kit_fee_paise_in bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  insert into public.workshops(id, academy_id, title, starts_on, ends_on, capacity, fee_paise, kit_fee_paise)
  values (coalesce(workshop_id, pg_catalog.gen_random_uuid()), target_academy, title_in, starts_on_in, ends_on_in, capacity_in, fee_paise_in, coalesce(kit_fee_paise_in, 0))
  on conflict (id) do nothing;
  return workshop_id;
end $$;

create or replace function public.enrol_in_workshop(target_academy uuid, target_workshop uuid, target_student uuid, with_kit boolean, enrol_request uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare w public.workshops%rowtype; inv uuid; kit boolean; taken integer; e public.workshop_enrolments%rowtype; lines jsonb; total bigint;
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  if enrol_request is null then raise exception 'A request id is required' using errcode = '22023'; end if;
  select * into e from public.workshop_enrolments where request_id = enrol_request and academy_id = target_academy;
  if not found then
    select * into w from public.workshops where id = target_workshop and academy_id = target_academy for update;
    if not found then raise exception 'Workshop unavailable' using errcode = '42501'; end if;
    if w.status <> 'open' then raise exception 'This workshop is cancelled' using errcode = '22023'; end if;
    if not exists (select 1 from public.students where id = target_student and academy_id = target_academy) then raise exception 'Child unavailable' using errcode = '42501'; end if;
    if exists (select 1 from public.workshop_enrolments where workshop_id = w.id and student_id = target_student) then raise exception 'This child is already enrolled' using errcode = '23505'; end if;
    select count(*) into taken from public.workshop_enrolments where workshop_id = w.id;
    if taken >= w.capacity then raise exception 'This workshop is full' using errcode = '22023'; end if;
    kit := coalesce(with_kit, false) and w.kit_fee_paise > 0;
    inv := pg_catalog.gen_random_uuid();
    insert into public.workshop_invoices(id, academy_id, workshop_id, student_id, total_paise) values (inv, target_academy, w.id, target_student, w.fee_paise + case when kit then w.kit_fee_paise else 0 end);
    insert into public.workshop_invoice_lines(invoice_id, academy_id, position, kind, amount_paise) values (inv, target_academy, 1, 'fee', w.fee_paise);
    if kit then insert into public.workshop_invoice_lines(invoice_id, academy_id, position, kind, amount_paise) values (inv, target_academy, 2, 'kit', w.kit_fee_paise); end if;
    insert into public.workshop_enrolments(academy_id, workshop_id, student_id, with_kit, request_id, invoice_id) values (target_academy, w.id, target_student, kit, enrol_request, inv)
    returning * into e;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('kind', l.kind, 'amount_paise', l.amount_paise) order by l.position), '[]'::jsonb), max(i.total_paise)
    into lines, total from public.workshop_invoices i join public.workshop_invoice_lines l on l.invoice_id = i.id where i.id = e.invoice_id;
  return jsonb_build_object('invoice_id', e.invoice_id, 'total_paise', total, 'lines', lines);
end $$;

create or replace function public.cancel_workshop(target_academy uuid, target_workshop uuid, cancel_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare w public.workshops%rowtype; n integer;
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode = '42501'; end if;
  select * into w from public.workshops where id = target_workshop and academy_id = target_academy for update;
  if not found then raise exception 'Workshop unavailable' using errcode = '42501'; end if;
  if cancel_reason is null or length(btrim(cancel_reason)) < 3 then raise exception 'Give a short reason' using errcode = '22023'; end if;
  if w.status = 'open' then
    update public.workshops set status = 'cancelled', cancel_reason = btrim($3), cancelled_at = pg_catalog.now() where id = w.id;
    insert into public.workshop_notices(academy_id, workshop_id, student_id, kind) select academy_id, workshop_id, student_id, 'cancelled' from public.workshop_enrolments where workshop_id = w.id on conflict do nothing;
  end if;
  select count(*) into n from public.workshop_notices where workshop_id = w.id and kind = 'cancelled';
  return jsonb_build_object('notified', n, 'channels', jsonb_build_array('in_app'), 'refunds', 0);
end $$;

revoke all on function public.create_workshop(uuid,uuid,text,date,date,integer,bigint,bigint), public.enrol_in_workshop(uuid,uuid,uuid,boolean,uuid), public.cancel_workshop(uuid,uuid,text) from public, anon;
grant execute on function public.create_workshop(uuid,uuid,text,date,date,integer,bigint,bigint), public.enrol_in_workshop(uuid,uuid,uuid,boolean,uuid), public.cancel_workshop(uuid,uuid,text) to authenticated;
