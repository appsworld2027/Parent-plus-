-- Coach Plus V6.6 Welcome: the four app screens photographed again, because the app had changed since (QA-DEF-15051, V6-R-49). Data only: four addresses; no table, right or function changes.
-- Needs 202612253200_library_welcome_photos_2.sql. NOT APPLIED. Nothing in the app reads these rows; they are the register of its pictures. Re-runnable.
-- When scripts/photograph-welcome.mjs is run again after this file was applied, add a new file like it: tests/library-candidate.test.ts fails until the addresses agree.
-- ROLLBACK: Today and Feedback are in 202612253200_library_welcome_photos_2.sql, Attendance and Fees in 202612240900_library_welcome_photos.sql.
update public.library_picture p set path = n.path from (values
  ('screen/today', '/library/screen-today.6c8ad9e6c1.jpg'),
  ('screen/attendance', '/library/screen-attendance.3453119ae6.jpg'),
  ('screen/feedback', '/library/screen-feedback.c6ec8207bf.jpg'),
  ('screen/fees', '/library/screen-fees.b7876edf32.jpg')
) as n(id, path) where p.id = n.id and p.kind = 'screen';
