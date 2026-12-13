-- Coach Plus V4+ W0.9 (13 Dec 2026; requirements 1.01, 1.10, 16.01, 16.09): one persona row per coach. Stores what the
-- coach declared or changed (overrides); derived values are recomputed in the app (src/persona). Owner-only RLS; no anon
-- access; no child data, no contact data. Additive only. Lane L9 migration range 1800-1899.
-- ROLLBACK: drop table public.coach_persona; drop function public.coach_persona_touch().
create table if not exists public.coach_persona (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  expertise text[] not null default '{}' check (expertise <@ array['drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','general']::text[]),
  specialisations text[] not null default '{}' check (cardinality(specialisations) <= 10 and octet_length(array_to_string(specialisations, '')) <= 400),
  coach_type text check (coach_type in ('independent','academy_owner','academy_employed')),
  avatar jsonb not null default '{}'::jsonb check (jsonb_typeof(avatar) = 'object' and octet_length(avatar::text) <= 512),
  theme_key text check (theme_key in ('peach','lavender','mint','gold','rose','sky')),
  language text not null default 'en' check (language in ('en','hi')),
  prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(prefs) = 'object' and octet_length(prefs::text) <= 4096),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.coach_persona enable row level security;
revoke all on public.coach_persona from public, anon, authenticated;
grant select, insert, update, delete on public.coach_persona to authenticated;
drop policy if exists coach_persona_owner on public.coach_persona;
create policy coach_persona_owner on public.coach_persona for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Keep updated_at true on every change (review note on PR #438).
create or replace function public.coach_persona_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists coach_persona_touch on public.coach_persona;
create trigger coach_persona_touch before update on public.coach_persona for each row execute function public.coach_persona_touch();
