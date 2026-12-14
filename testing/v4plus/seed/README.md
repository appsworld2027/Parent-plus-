# Founder test accounts: what each coach will see

Seed file: [founder-accounts.sql](founder-accounts.sql). It fills the 7 founder test accounts on the **test database (parentplus-dev)** with made-up classes, children, attendance, notes and fees, and switches on the new Coach Plus V4+ space for these 7 accounts only. Everything is fictional: first names only, no phone numbers, e-mail addresses or home addresses anywhere. Proven on a throw-away database by `tests/v4plus/founder-seed-db.test.ts`.

Sign in with each account on the Vercel preview link. "Today" is the first screen; "studio" is the subject area; the look (colour, avatar) comes from the coach's subject and choices.

| Account | Subject and look | How long teaching (what Today says) | What to try |
|---|---|---|---|
| test_ankit_drawing_1@test.com | Drawing, plus Maths and English classes. Peach colour, female avatar with a paint palette. Independent coach, home studio. 3 classes, 8 children. | About 10 weeks: an **established** coach. | Open the next drawing class and its plan; then open a Maths class and see the plan change subject. Check Fees: one paid, one overdue, one open. |
| test_ankit_gymnastic@test.com | Gymnastics. Mint colour, male avatar with a mat. Independent coach in a **society open area, open floor space only**. 2 classes, 8 children. | About 5 weeks: **active**. The most recent class is left **unmarked**, so Today asks for attendance. | Mark the waiting attendance. Look at plans and ideas: they should stay at ground level (floor work). Note: the app does not yet store a venue's equipment, so the "floor only" rule is in the venue name; the safety lane adds the real check. |
| test_ankit_skates@test.com | Skating, shown with the **general** subject pack (no skating pack yet; lane L7 is adding one). Sky colour, male avatar with a star. Academy owner, academy rink. 3 classes, 10 children. | Started **10 days ago**: a **new** coach. | See the welcome-style Today for a coach who has just begun; fees are for this month only. |
| test_ankit_music@test.com | Music (no music pack yet, so general ideas). Gold colour, female avatar with a book. **Home tutor** who travels to learners' homes. 2 classes, 6 children. | About 6 weeks, but last seen 20 days ago: **returning** ("Welcome back"). | Today should greet you back first. After you open it once, it becomes a normal active Today. |
| test_ankit_dance@test.com | Dance, plus a **Yoga and Flexibility** class (second subject). Rose colour, female avatar with a star. Independent coach, society clubhouse hall. 3 classes, 9 children. | About 12 weeks: **established**. | Compare the dance class with the yoga class. Look at the notes on a child's page. |
| test_ankit_phonetics@test.com | Phonetics (phonics). Lavender colour, female avatar with a letter card. **Home tutor** teaching at home. 2 classes, 7 children aged 4 to 7. | About 4 weeks: **active**. | Open a phonics class plan and the "try this" idea; check the youngest class (ages 4 to 5). |
| test_ankit_karate@test.com | Karate, shown with the **general** pack (no martial-arts pack yet; L7 is adding one with strict safety). Sky colour, male avatar with a star. Academy owner with classes at an **academy dojo** and a **society open area**. 3 classes, 12 children. | About 9 weeks: **established**. The most recent class is **unmarked**. | Mark the waiting attendance; compare the dojo classes with the society class. |

Every account has: 2 or 3 classes with a weekly timetable, ages in the class name and a venue; 6 to 12 children; classes from the start date up to 2 weeks ahead; attendance with a realistic mix (mostly present, some late or absent); 2 or 3 written notes about one child each; and three fee bills (one paid in cash, one overdue, one for this month).

## How P125 runs it (parentplus-dev only)
1. Checkpoint in `docs/product/SESSION_STATE.md` (C8), then make sure the V4+ persona candidate `supabase/candidates/202612131800_coach_persona.sql` is applied (the seed needs `coach_persona` and `coach_persona_save`).
2. Run the whole of `founder-accounts.sql` once as the postgres role (one batch). If any of the 7 accounts is missing it stops and writes nothing. The last statement prints one line per coach (batches, students, classes, marked classes, notes, invoices, space flag) as the read-back.
3. Running it again is safe: nothing is duplicated. Run on a later day, it adds the classes of the new days only.

What it writes directly (not through an app function), each limited to the seeded coach: the start date of the seeded children's enrolments is moved back before the first seeded class (the app enrols a child "today"), and `coach_persona.prefs.space = true` (the app's save function does not allow that key on purpose).

## Rollback (removes the seeded rows of these 7 coaches' academies only)
Keeps the 7 accounts, their academies and profiles. Invoices cannot normally be deleted, so this uses the dev-only cleanup gate (service-role claim plus the transaction-local `parentplus.qa_cleanup` flag, candidate 202612070100, applied on parentplus-dev). Run as the postgres role, as one batch:

```sql
begin;
select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.role', 'service_role', true),
       set_config('parentplus.qa_cleanup', 'on', true);
create temp table seed_academies on commit drop as
  select a.id from public.academies a join auth.users u on u.id = a.owner_id
  where lower(u.email) in ('test_ankit_drawing_1@test.com','test_ankit_gymnastic@test.com','test_ankit_skates@test.com','test_ankit_music@test.com',
    'test_ankit_dance@test.com','test_ankit_phonetics@test.com','test_ankit_karate@test.com');
delete from public.fee_payments where academy_id in (select id from seed_academies);
delete from public.fee_invoices where academy_id in (select id from seed_academies);
delete from public.observation_recipients where academy_id in (select id from seed_academies);
delete from public.observation_versions where academy_id in (select id from seed_academies);
delete from public.observations where academy_id in (select id from seed_academies);
delete from public.attendance_history where academy_id in (select id from seed_academies);
delete from public.attendance where academy_id in (select id from seed_academies);
delete from public.class_sessions where academy_id in (select id from seed_academies);
delete from public.enrolments where academy_id in (select id from seed_academies);
delete from public.student_contacts where academy_id in (select id from seed_academies);
delete from public.students where academy_id in (select id from seed_academies);
delete from public.batches where academy_id in (select id from seed_academies);
update public.coach_persona set prefs = prefs - 'space' where user_id in (select owner_id from public.academies where id in (select id from seed_academies));
commit;
```

If a delete fails because another table points at these rows (for example a parent link made while testing), the whole rollback is undone; remove that row first or ask the orchestrator.
