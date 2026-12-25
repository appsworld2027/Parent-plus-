-- Coach Plus V6 Welcome: Today and Feedback photographed again, because both screens had changed since (QA-DEF-14405, V6-R-49). Data only: two addresses; no table, right or function changes.
-- Needs 202612240900_library_welcome_photos.sql. NOT APPLIED. Nothing in the app reads these rows; they are the register of its pictures. Re-runnable.
-- When scripts/photograph-welcome.mjs is run again after this file was applied, add a new file like it: tests/library-candidate.test.ts fails until the addresses agree.
-- ROLLBACK: the two addresses are in 202612240900_library_welcome_photos.sql.
update public.library_picture p set path = n.path from (values
  ('screen/today', '/library/screen-today.2b707e072e.jpg'),
  ('screen/feedback', '/library/screen-feedback.dd5d61de47.jpg')
) as n(id, path) where p.id = n.id and p.kind = 'screen';
