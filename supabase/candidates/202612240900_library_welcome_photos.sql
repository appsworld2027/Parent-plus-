-- Coach Plus V6 Welcome: the four app screens are now photographs of the finished app (V6-R-49, QA-DEF-13361), so their addresses change. Data only: no table, right or function changes.
-- Needs 202612231200_library_screens.sql. NOT APPLIED. Nothing in the app reads these rows; they are the register of its pictures. Re-runnable.
-- When scripts/photograph-welcome.mjs is run again after this file was applied, add a new file like it: tests/library-candidate.test.ts fails until the addresses agree.
-- ROLLBACK: the four addresses are in 202612231200_library_screens.sql.
update public.library_picture p set path = n.path from (values
  ('screen/today', '/library/screen-today.37b947a808.jpg'),
  ('screen/attendance', '/library/screen-attendance.2042fb844b.jpg'),
  ('screen/feedback', '/library/screen-feedback.1a73864e50.jpg'),
  ('screen/fees', '/library/screen-fees.f4cc4ff1de.jpg')
) as n(id, path) where p.id = n.id and p.kind = 'screen';
