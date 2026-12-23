-- Coach Plus V6 content library (23 Dec 2026; docs/product/coach-v6/06-CONTENT-LIBRARY.md). Three small tables:
--   library_item     ids that exist and are on offer (theme, palette, avatar, tone, font, text size); the content itself ships in the app
--   library_release  founders' picks: which copy option is live; append-only, newest wins, so undo = publish the older picks again
--   coach_look       one row per coach: ids only. Foreign keys make free text impossible (founder rule: no copy or tone of the coach's own)
-- Additive. NOT APPLIED to parentplus-dev. Seed rows come from src/library/data/look.json (tests/library-candidate.test.ts proves they match).
-- ROLLBACK: drop table public.coach_look; drop table public.library_release; drop table public.library_item; drop function public.coach_look_touch();
create table if not exists public.library_item (
  id text primary key check (id ~ '^(theme|palette|avatar|tone|font|size):[A-Za-z0-9.-]{1,60}$'),
  offered boolean not null default true
);
insert into public.library_item(id) values
  ('theme:drawing.studio-peach'), ('theme:drawing.sketchbook'), ('theme:drawing.ink-night'), ('theme:phonetics.lavender-playroom'),
  ('theme:phonetics.story-corner'), ('theme:phonetics.sound-lab'), ('theme:gymnastics.mint-arena'), ('theme:gymnastics.sunrise-hall'),
  ('theme:gymnastics.night-court'), ('theme:football.pitch-purple'), ('theme:football.stadium-green'), ('theme:football.floodlight'),
  ('palette:drawing.mint'), ('palette:drawing.peach'), ('palette:drawing.rose'), ('palette:drawing.sky'),
  ('palette:drawing.gold'), ('palette:phonetics.lavender'), ('palette:phonetics.violet'), ('palette:phonetics.pink'),
  ('palette:phonetics.aqua'), ('palette:phonetics.gold'), ('palette:gymnastics.gold'), ('palette:gymnastics.mint'),
  ('palette:gymnastics.coral'), ('palette:gymnastics.sky'), ('palette:gymnastics.lilac'), ('palette:football.lime'),
  ('palette:football.purple'), ('palette:football.green'), ('palette:football.orange'), ('palette:football.gold'),
  ('avatar:f1'), ('avatar:f2'), ('avatar:m1'), ('avatar:m2'),
  ('avatar:n1'), ('avatar:n2'), ('tone:playful'), ('tone:friendly'),
  ('tone:professional'), ('font:rounded'), ('font:classic'), ('font:clean'),
  ('size:S'), ('size:M'), ('size:L')
on conflict (id) do nothing;
alter table public.library_item enable row level security;
revoke all on public.library_item from public, anon, authenticated;
grant select on public.library_item to anon, authenticated;
drop policy if exists library_item_read on public.library_item;
create policy library_item_read on public.library_item for select to anon, authenticated using (true);

create table if not exists public.library_release (
  version integer primary key check (version > 0),
  choices jsonb not null check (jsonb_typeof(choices) = 'object' and octet_length(choices::text) <= 65536),
  note text not null default '' check (char_length(note) <= 300),
  published_at timestamptz not null default now()
);
alter table public.library_release enable row level security;
revoke all on public.library_release from public, anon, authenticated;
grant select on public.library_release to anon, authenticated;
drop policy if exists library_release_read on public.library_release;
create policy library_release_read on public.library_release for select to anon, authenticated using (true);
-- No write grant on either table: only the service role publishes, after npm run check:library passes.

create table if not exists public.coach_look (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme_id text references public.library_item(id) check (theme_id like 'theme:%'),
  palette_id text references public.library_item(id) check (palette_id like 'palette:%'),
  avatar_id text references public.library_item(id) check (avatar_id like 'avatar:%'),
  tone_id text references public.library_item(id) check (tone_id like 'tone:%'),
  font_id text references public.library_item(id) check (font_id like 'font:%'),
  size_id text references public.library_item(id) check (size_id like 'size:%'),
  updated_at timestamptz not null default now(),
  constraint coach_look_same_subject check (theme_id is null or palette_id is null
    or split_part(split_part(theme_id, ':', 2), '.', 1) = split_part(split_part(palette_id, ':', 2), '.', 1))
);
alter table public.coach_look enable row level security;
revoke all on public.coach_look from public, anon, authenticated;
grant select, insert, update, delete on public.coach_look to authenticated;
drop policy if exists coach_look_owner on public.coach_look;
create policy coach_look_owner on public.coach_look for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create or replace function public.coach_look_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
revoke all on function public.coach_look_touch() from public, anon, authenticated;
drop trigger if exists coach_look_touch on public.coach_look;
create trigger coach_look_touch before update on public.coach_look for each row execute function public.coach_look_touch();
