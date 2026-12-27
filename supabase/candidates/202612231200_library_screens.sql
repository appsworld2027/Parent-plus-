-- Coach Plus V6 Welcome: four app screens shown between the coach characters (V6-R-49). Additive: one more picture kind, four rows.
-- Needs 202612231000_content_library.sql. The files are placeholders from the prototype until the finished app is photographed.
-- ROLLBACK: delete from public.library_picture where kind = 'screen'; then restore the check to ('character','scene','activity','week').
alter table public.library_picture drop constraint if exists library_picture_kind_check;
alter table public.library_picture add constraint library_picture_kind_check check (kind in ('character','scene','activity','week','screen'));
insert into public.library_picture(id, kind, subject, gender, path, width, height) values
  ('screen/today', 'screen', 'any', null, '/library/screen-today.a1d3429026.jpg', 520, 938),
  ('screen/attendance', 'screen', 'any', null, '/library/screen-attendance.1a472a0a10.jpg', 520, 938),
  ('screen/feedback', 'screen', 'any', null, '/library/screen-feedback.ce27cf125e.jpg', 520, 938),
  ('screen/fees', 'screen', 'any', null, '/library/screen-fees.b8b9d104bb.jpg', 520, 938)
on conflict (id) do nothing;
