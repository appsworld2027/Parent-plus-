-- Coach Plus V6 roadmap screen: the small picture beside "Your 4-week plan", one per subject (V6-SCR-20). Additive: one more picture kind, four rows.
-- Needs 202612231200_library_screens.sql. NOT APPLIED. The files are the prototype's own small pictures until larger originals exist.
-- After this file, do not run 202612231200 again: it would set the older list of kinds.
-- ROLLBACK: delete from public.library_picture where kind = 'road'; then restore the check to ('character','scene','activity','week','screen').
alter table public.library_picture drop constraint if exists library_picture_kind_check;
alter table public.library_picture add constraint library_picture_kind_check check (kind in ('character','scene','activity','week','screen','road'));
insert into public.library_picture(id, kind, subject, gender, path, width, height) values
  ('road/drawing', 'road', 'drawing', null, '/library/road-drawing.d9760d23e6.jpg', 121, 110),
  ('road/phonetics', 'road', 'phonetics', null, '/library/road-phonetics.35406110aa.jpg', 116, 112),
  ('road/gymnastics', 'road', 'gymnastics', null, '/library/road-gymnastics.cf3d647dfe.jpg', 122, 116),
  ('road/football', 'road', 'football', null, '/library/road-football.02af52eedc.jpg', 133, 157)
on conflict (id) do nothing;
