-- Coach Plus V6 content library (23 Dec 2026; docs/product/coach-v6/06-CONTENT-LIBRARY.md). Four small tables:
--   library_item     ids that exist and are on offer (theme, palette, avatar, tone, font, text size); the content itself ships in the app
--   library_release  founders' picks: which copy option is live; append-only, newest wins, so undo = publish the older picks again
--   library_picture  every app picture: what it shows, for which subject and gender, and its address on the delivery network (no image bytes)
--   coach_look       one row per coach: ids only. Foreign keys make free text impossible (founder rule: no copy or tone of the coach's own)
-- Additive. APPLIED to parentplus-dev 23 Dec 2026. Seed rows come from src/library/data/look.json (tests/library-candidate.test.ts proves they match).
-- ROLLBACK: drop table public.library_picture; drop table public.coach_look; drop table public.library_release; drop table public.library_item; drop function public.coach_look_touch();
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

create table if not exists public.library_picture (
  id text primary key check (id ~ '^[a-z]+/[a-z0-9_-]{1,60}$'),
  kind text not null check (kind in ('character','scene','activity','week')),
  subject text not null check (subject ~ '^[a-z_]{2,30}$'),
  gender text check (gender in ('F','M')),
  path text not null unique check (path ~ '^/library/[a-z0-9_.-]+$'),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  offered boolean not null default true,
  constraint library_picture_person_has_gender check ((kind in ('character','scene')) = (gender is not null))
);
insert into public.library_picture(id, kind, subject, gender, path, width, height) values
  ('character/arts-female', 'character', 'arts', 'F', '/library/character-arts-female.f36d2f1a12.jpg', 217, 258),
  ('scene/arts-female', 'scene', 'arts', 'F', '/library/scene-arts-female.1f5e54f0b2.jpg', 419, 258),
  ('character/arts-male', 'character', 'arts', 'M', '/library/character-arts-male.3b1ed0ff4e.jpg', 217, 258),
  ('scene/arts-male', 'scene', 'arts', 'M', '/library/scene-arts-male.b0b5dee018.jpg', 419, 258),
  ('character/cricket-female', 'character', 'cricket', 'F', '/library/character-cricket-female.1973c120a7.jpg', 220, 262),
  ('scene/cricket-female', 'scene', 'cricket', 'F', '/library/scene-cricket-female.aa6d48eedc.jpg', 419, 262),
  ('character/cricket-male', 'character', 'cricket', 'M', '/library/character-cricket-male.2511983cec.jpg', 220, 262),
  ('scene/cricket-male', 'scene', 'cricket', 'M', '/library/scene-cricket-male.393014f5d9.jpg', 419, 262),
  ('character/dance-female', 'character', 'dance', 'F', '/library/character-dance-female.ffb53bcea3.jpg', 218, 260),
  ('scene/dance-female', 'scene', 'dance', 'F', '/library/scene-dance-female.5c08fcc7ca.jpg', 419, 260),
  ('character/dance-male', 'character', 'dance', 'M', '/library/character-dance-male.498d8387db.jpg', 218, 260),
  ('scene/dance-male', 'scene', 'dance', 'M', '/library/scene-dance-male.1273d33da5.jpg', 419, 260),
  ('character/drawing-female', 'character', 'drawing', 'F', '/library/character-drawing-female.fb17f68f2a.jpg', 220, 262),
  ('scene/drawing-female', 'scene', 'drawing', 'F', '/library/scene-drawing-female.d3b74ba4fd.jpg', 419, 262),
  ('character/drawing-male', 'character', 'drawing', 'M', '/library/character-drawing-male.8e27dfb485.jpg', 220, 262),
  ('scene/drawing-male', 'scene', 'drawing', 'M', '/library/scene-drawing-male.2c6e17cc4a.jpg', 419, 262),
  ('character/football-female', 'character', 'football', 'F', '/library/character-football-female.8035a180c3.jpg', 218, 260),
  ('scene/football-female', 'scene', 'football', 'F', '/library/scene-football-female.f11d891b42.jpg', 419, 260),
  ('character/football-male', 'character', 'football', 'M', '/library/character-football-male.deb0b9e810.jpg', 218, 260),
  ('scene/football-male', 'scene', 'football', 'M', '/library/scene-football-male.5d6e8a0ba4.jpg', 419, 260),
  ('character/gymnastics-female', 'character', 'gymnastics', 'F', '/library/character-gymnastics-female.1835f3c1bb.jpg', 218, 260),
  ('scene/gymnastics-female', 'scene', 'gymnastics', 'F', '/library/scene-gymnastics-female.ebabc81a72.jpg', 419, 260),
  ('character/gymnastics-male', 'character', 'gymnastics', 'M', '/library/character-gymnastics-male.9a9ce9220d.jpg', 217, 258),
  ('scene/gymnastics-male', 'scene', 'gymnastics', 'M', '/library/scene-gymnastics-male.e76d5af701.jpg', 419, 258),
  ('character/martial_arts-female', 'character', 'martial_arts', 'F', '/library/character-martial_arts-female.2d5e944b7b.jpg', 218, 260),
  ('scene/martial_arts-female', 'scene', 'martial_arts', 'F', '/library/scene-martial_arts-female.fb29a91aac.jpg', 419, 260),
  ('character/martial_arts-male', 'character', 'martial_arts', 'M', '/library/character-martial_arts-male.a5bddf02c4.jpg', 218, 260),
  ('scene/martial_arts-male', 'scene', 'martial_arts', 'M', '/library/scene-martial_arts-male.2788cd8a0a.jpg', 419, 260),
  ('character/music-female', 'character', 'music', 'F', '/library/character-music-female.5c10bedd5d.jpg', 218, 260),
  ('scene/music-female', 'scene', 'music', 'F', '/library/scene-music-female.9bc5c09da6.jpg', 419, 260),
  ('character/music-male', 'character', 'music', 'M', '/library/character-music-male.d3690ef6cb.jpg', 218, 260),
  ('scene/music-male', 'scene', 'music', 'M', '/library/scene-music-male.ff1ea1d88a.jpg', 419, 260),
  ('character/phonetics-female', 'character', 'phonetics', 'F', '/library/character-phonetics-female.f79927163e.jpg', 217, 258),
  ('scene/phonetics-female', 'scene', 'phonetics', 'F', '/library/scene-phonetics-female.a049f236df.jpg', 419, 258),
  ('character/phonetics-male', 'character', 'phonetics', 'M', '/library/character-phonetics-male.d6df8a3c53.jpg', 217, 258),
  ('scene/phonetics-male', 'scene', 'phonetics', 'M', '/library/scene-phonetics-male.929716d1d5.jpg', 419, 258),
  ('character/skating-female', 'character', 'skating', 'F', '/library/character-skating-female.d788f2dab1.jpg', 218, 260),
  ('scene/skating-female', 'scene', 'skating', 'F', '/library/scene-skating-female.44bc2e10da.jpg', 419, 260),
  ('character/skating-male', 'character', 'skating', 'M', '/library/character-skating-male.bc8a67f30b.jpg', 220, 262),
  ('scene/skating-male', 'scene', 'skating', 'M', '/library/scene-skating-male.8beba9160f.jpg', 419, 262),
  ('activity/drawing', 'activity', 'drawing', null, '/library/activity-drawing.100229ab47.jpg', 163, 138),
  ('week/drawing-1', 'week', 'drawing', null, '/library/week-drawing-1.fd28c4b0fd.svg', 200, 130),
  ('week/drawing-2', 'week', 'drawing', null, '/library/week-drawing-2.ea31424c4e.svg', 200, 130),
  ('week/drawing-3', 'week', 'drawing', null, '/library/week-drawing-3.5499abde2a.svg', 200, 130),
  ('week/drawing-4', 'week', 'drawing', null, '/library/week-drawing-4.3a34607cf4.svg', 200, 130),
  ('activity/phonetics', 'activity', 'phonetics', null, '/library/activity-phonetics.a3262c61b5.jpg', 206, 138),
  ('week/phonetics-1', 'week', 'phonetics', null, '/library/week-phonetics-1.0694c2560f.svg', 200, 130),
  ('week/phonetics-2', 'week', 'phonetics', null, '/library/week-phonetics-2.ec858bb6c6.svg', 200, 130),
  ('week/phonetics-3', 'week', 'phonetics', null, '/library/week-phonetics-3.466defdd21.svg', 200, 130),
  ('week/phonetics-4', 'week', 'phonetics', null, '/library/week-phonetics-4.911470a9db.svg', 200, 130),
  ('activity/gymnastics', 'activity', 'gymnastics', null, '/library/activity-gymnastics.2c2f63f972.jpg', 208, 138),
  ('week/gymnastics-1', 'week', 'gymnastics', null, '/library/week-gymnastics-1.0a2c16c73d.svg', 200, 130),
  ('week/gymnastics-2', 'week', 'gymnastics', null, '/library/week-gymnastics-2.899e1cd1cc.svg', 200, 130),
  ('week/gymnastics-3', 'week', 'gymnastics', null, '/library/week-gymnastics-3.99b43f8965.svg', 200, 130),
  ('week/gymnastics-4', 'week', 'gymnastics', null, '/library/week-gymnastics-4.c7d426a0da.svg', 200, 130),
  ('activity/football', 'activity', 'football', null, '/library/activity-football.f03e587ce3.jpg', 108, 66),
  ('week/football-1', 'week', 'football', null, '/library/week-football-1.7cd586bda3.svg', 200, 130),
  ('week/football-2', 'week', 'football', null, '/library/week-football-2.f9ae276591.svg', 200, 130),
  ('week/football-3', 'week', 'football', null, '/library/week-football-3.97c5a55d56.svg', 200, 130),
  ('week/football-4', 'week', 'football', null, '/library/week-football-4.002aef1ae6.svg', 200, 130)
on conflict (id) do update set path = excluded.path, width = excluded.width, height = excluded.height;
alter table public.library_picture enable row level security;
revoke all on public.library_picture from public, anon, authenticated;
grant select on public.library_picture to anon, authenticated;
drop policy if exists library_picture_read on public.library_picture;
create policy library_picture_read on public.library_picture for select to anon, authenticated using (true);

create table if not exists public.library_release (
  version integer primary key check (version > 0),
  choices jsonb not null check (jsonb_typeof(choices) = 'object' and octet_length(choices::text) <= 65536),
  note text not null default '' check (char_length(note) <= 300),
  published_at timestamptz not null default now()
);
alter table public.library_release enable row level security;
revoke all on public.library_release from public, anon, authenticated;
-- Named columns only: later files add who published. Running this file again also takes back the column added by 202612231100, so always run 202612231100, 1110 and 1120 after it.
grant select (version, choices, published_at) on public.library_release to anon, authenticated;
drop policy if exists library_release_read on public.library_release;
create policy library_release_read on public.library_release for select to anon, authenticated using (true);
-- No write grant on these tables: only the service role publishes, after npm run check:library passes.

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
