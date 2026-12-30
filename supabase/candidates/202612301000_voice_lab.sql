-- CANDIDATE, NOT APPLIED. The Voice lab in the Admin portal (founder, 30 Dec 2026; docs/product/voice-lab/CONTRACT.md section 6). Needs 202611270023 (coach_private.provider_admins). Additions only, re-runnable.
-- voice_lab_uses     requests of a UTC day to each service, at most 20: counted before the call, so the lab cannot use up the free day of the live app
-- voice_lab_prompts  instructions a founder saved under a name
-- voice_lab_choices  what a founder chose; a new row each time, the newest counts
-- No sound, no transcript, no name of a child and no sent prompt is stored: no function here takes one. The names list never reaches the database.
-- Reached only through the functions below, and only by the server function voice-lab (service_role): it refuses names in a prompt first. Who asks was checked there; the functions that write look once more.
-- Lengths are checked before a row is made: a broken table rule would write the row into the database log. No message repeats what was sent.
-- Rollback: 202612301000_voice_lab.down.txt.
begin;
create table if not exists public.voice_lab_uses (
  day date not null, service text not null check (service in ('cloudflare', 'groq', 'sarvam')), n int not null check (n between 1 and 20), primary key (day, service)
);
create table if not exists public.voice_lab_prompts (
  id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 60), instruction text not null check (char_length(instruction) between 1 and 8000),
  made_by uuid references auth.users(id) on delete set null, at timestamptz not null default clock_timestamp()
);
create unique index if not exists voice_lab_prompts_name on public.voice_lab_prompts (lower(name));
create table if not exists public.voice_lab_choices (
  id bigint generated always as identity primary key, recorder text not null, transcriber text not null, second text, feedback text not null,
  prompt uuid references public.voice_lab_prompts(id) on delete set null, made_by uuid references auth.users(id) on delete set null, at timestamptz not null default clock_timestamp()
);
alter table public.voice_lab_uses enable row level security;      -- no policy and no grant: only the functions below
alter table public.voice_lab_prompts enable row level security;
alter table public.voice_lab_choices enable row level security;
revoke all on public.voice_lab_uses, public.voice_lab_prompts, public.voice_lab_choices from public, anon, authenticated, service_role;
revoke all on sequence public.voice_lab_choices_id_seq from public, anon, authenticated, service_role;

create or replace function coach_private.voice_lab_require_admin(p_user uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_user is null or not exists (select 1 from coach_private.provider_admins a where a.user_id = p_user) then raise exception 'Only a founder admin can use the Voice lab' using errcode = '42501', hint = 'admin'; end if;
end $$;
create or replace function coach_private.voice_lab_left(p_day date) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_object_agg(s.name, 20 - coalesce(u.n, 0)) from unnest(array['cloudflare', 'groq', 'sarvam']) s(name) left join public.voice_lab_uses u on u.day = p_day and u.service = s.name
$$;

-- Counts one request and gives what is left for each service. One statement: two calls at once cannot both take the last one.
create or replace function public.voice_lab_use(p_user uuid, p_service text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare today date := (clock_timestamp() at time zone 'utc')::date; used int;
begin
  perform coach_private.voice_lab_require_admin(p_user);
  if p_service is null or p_service not in ('cloudflare', 'groq', 'sarvam') then raise exception 'Not a service of the Voice lab' using errcode = '22023'; end if;
  insert into public.voice_lab_uses as u (day, service, n) values (today, p_service, 1) on conflict (day, service) do update set n = u.n + 1 where u.n < 20 returning u.n into used;
  if used is null then raise exception 'The requests of this day are used up' using errcode = 'P0409', hint = 'limit'; end if;
  return coach_private.voice_lab_left(today);
end $$;
create or replace function public.voice_lab_state() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare today date := (clock_timestamp() at time zone 'utc')::date;
begin return jsonb_build_object('left', coach_private.voice_lab_left(today), 'day', to_char(today, 'YYYY-MM-DD')); end $$;

create or replace function public.voice_lab_prompt_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'instruction', p.instruction, 'at', p.at) order by p.at desc, p.id), '[]'::jsonb) from public.voice_lab_prompts p
$$;
create or replace function public.voice_lab_prompt_save(p_user uuid, p_name text, p_instruction text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare called text := btrim(p_name); made public.voice_lab_prompts;
begin
  perform coach_private.voice_lab_require_admin(p_user);
  if called is null or char_length(called) not between 1 and 60 then raise exception 'The name needs 1 to 60 letters' using errcode = '22023'; end if;
  if p_instruction is null or btrim(p_instruction) = '' or char_length(p_instruction) > 8000 then raise exception 'The instruction needs 1 to 8000 letters' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('voice_lab_prompts'));   -- so that two at once cannot both become the fiftieth
  if exists (select 1 from public.voice_lab_prompts p where lower(p.name) = lower(called)) then raise exception 'There is a version with this name' using errcode = 'P0409', hint = 'taken'; end if;
  if (select count(*) from public.voice_lab_prompts) >= 50 then raise exception 'There are 50 versions' using errcode = 'P0409', hint = 'many'; end if;
  insert into public.voice_lab_prompts (name, instruction, made_by) values (called, p_instruction, p_user) returning * into made;
  return jsonb_build_object('id', made.id, 'name', made.name, 'instruction', made.instruction, 'at', made.at);
end $$;
-- A version of the saved (newest) choice stays. An older choice loses its link when the version goes: nothing reads it.
create or replace function public.voice_lab_prompt_delete(p_id uuid) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('voice_lab_choices'));   -- a choice being saved at this moment is seen
  if not exists (select 1 from public.voice_lab_prompts p where p.id = p_id) then raise exception 'This version is no longer there' using errcode = 'P0002'; end if;
  if p_id = (select c.prompt from public.voice_lab_choices c order by c.id desc limit 1) then raise exception 'This version is in the saved choice' using errcode = 'P0409', hint = 'in-use'; end if;
  delete from public.voice_lab_prompts p where p.id = p_id; return p_id;
end $$;

create or replace function public.voice_lab_choice_read() returns jsonb language sql stable security definer set search_path = '' as $$
  select (select jsonb_build_object('recorder', c.recorder, 'transcriber', c.transcriber, 'second', c.second, 'feedback', c.feedback, 'prompt', c.prompt, 'at', c.at) from public.voice_lab_choices c order by c.id desc limit 1)
$$;
create or replace function public.voice_lab_choice_save(p_user uuid, p_recorder text, p_transcriber text, p_second text, p_feedback text, p_prompt uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  perform coach_private.voice_lab_require_admin(p_user);
  foreach v in array array[p_recorder, p_transcriber, coalesce(p_second, 'none'), p_feedback] loop
    if v is null or v !~ '^[a-z0-9][a-z0-9-]{1,39}$' then raise exception 'Not an option of the Voice lab' using errcode = '22023'; end if;
  end loop;
  perform pg_advisory_xact_lock(hashtext('voice_lab_choices'));
  if p_prompt is not null and not exists (select 1 from public.voice_lab_prompts p where p.id = p_prompt) then raise exception 'This version is no longer there' using errcode = 'P0002'; end if;
  insert into public.voice_lab_choices (recorder, transcriber, second, feedback, prompt, made_by) values (p_recorder, p_transcriber, p_second, p_feedback, p_prompt, p_user);
  return public.voice_lab_choice_read();
end $$;

revoke all on function coach_private.voice_lab_require_admin(uuid), coach_private.voice_lab_left(date) from public, anon, authenticated, service_role;
revoke all on function public.voice_lab_use(uuid, text), public.voice_lab_state(), public.voice_lab_prompt_list(), public.voice_lab_prompt_save(uuid, text, text), public.voice_lab_prompt_delete(uuid),
  public.voice_lab_choice_read(), public.voice_lab_choice_save(uuid, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.voice_lab_use(uuid, text), public.voice_lab_state(), public.voice_lab_prompt_list(), public.voice_lab_prompt_save(uuid, text, text), public.voice_lab_prompt_delete(uuid),
  public.voice_lab_choice_read(), public.voice_lab_choice_save(uuid, text, text, text, text, uuid) to service_role;
commit;
