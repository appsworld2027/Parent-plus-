-- CANDIDATE (Coach Plus V7, S-42 G7 finding HIGH, P98, 6 Dec 2026). Additive only; safe to run twice.
-- Requires candidates/202612051600_workshops.sql (workshop_notices) and migrations 001-014 (parent_coach_links).
-- Validated on a disposable in-memory Postgres by tests/workshop-notices-parent-db.test.ts. Hosted: docs/engineering/DATABASE_CHANGES.md.
-- A family reads the in-app camp cancellation notice of a child they are ACTIVELY linked to (same academy and student).
-- workshop_notices holds ids, kind and created_at only: no child name, reason, fee or other child content (fail closed: no link or ended link = no row).
-- ROLLBACK: drop policy if exists workshop_notices_parent_read on public.workshop_notices;

drop policy if exists workshop_notices_parent_read on public.workshop_notices;
create policy workshop_notices_parent_read on public.workshop_notices for select to authenticated using (
  exists (select 1 from public.parent_coach_links l
           where l.active and l.parent_user_id = auth.uid()
             and l.academy_id = workshop_notices.academy_id and l.student_id = workshop_notices.student_id));
