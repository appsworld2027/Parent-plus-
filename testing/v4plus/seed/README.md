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

Every account has: 2 or 3 classes with a weekly timetable, ages in the class name and a venue; 6 to 12 children; classes from the start date up to 2 weeks ahead; attendance with a realistic mix (mostly present, some late or absent) on classes that ended before today (the coach's local day; today's classes stay unmarked, so a second run on the same day changes nothing); 2 or 3 written notes about one child each; and three fee bills (one paid in cash, one overdue, one for this month).

## How P125 runs it (parentplus-dev only)
1. Checkpoint in `docs/product/SESSION_STATE.md` (C8), then make sure the V4+ persona candidate `supabase/candidates/202612131800_coach_persona.sql` is applied (the seed needs `coach_persona` and `coach_persona_save`).
2. Run the whole of `founder-accounts.sql` once as the postgres role (one batch). If any of the 7 accounts is missing it stops and writes nothing. The last statement prints one line per coach (batches, students, classes, marked classes, notes, invoices, space flag) as the read-back.
3. Running it again is safe: nothing is duplicated. Run on a later day, it adds the classes of the new days only.

What it writes directly (not through an app function), each limited to the seeded coach: the start date of the seeded children's enrolments is moved back before the first seeded class (the app enrols a child "today"), and `coach_persona.prefs.space = true` (the app's save function does not allow that key on purpose).

## What the seed leaves alone
- **An academy the founder already made keeps its own name** (the seed adds its classes to that academy; the "academy" names in the table are used only for a new academy).
- **A look the founder already chose is kept**: the seeded persona (name, avatar, colour, subject, coach type) is applied only to a coach who has no persona yet. Such a coach's look, coach type and "returning" setting come from their own choices, not from the table above.
- **The founder's own space choice is kept**: the space switch is set only when the coach has not set it; the seed marks what it set (`prefs.seededSpace`).
- Batches, children, enrolments, classes, notes and fees the founder made are never changed.

## Rollback (removes only the rows the seed made, and only the space switch the seed set)
Every seeded row has an id made from its coach's user id (`md5(user_id || ':' || key)`), so the rollback finds exactly those rows: the 18 seeded batches (and everything inside them: classes, attendance and its history, enrolments, notes and invoices on those enrolments, payments on those invoices), the seeded children (whose id matches their own name), the seeded notes and invoices. The founder's own rows, the accounts, academies, profiles and persona looks stay. Invoices cannot normally be deleted, so this uses the dev-only cleanup gate (service-role claim plus the transaction-local `parentplus.qa_cleanup` flag, candidate 202612070100, applied on parentplus-dev). Run as the postgres role, as one batch:

```sql
begin;
select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.role', 'service_role', true),
       set_config('parentplus.qa_cleanup', 'on', true);
create temp table seed_owner on commit drop as
  select u.id as user_id, a.id as academy_id from auth.users u join public.academies a on a.owner_id = u.id
  where lower(u.email) in ('test_ankit_drawing_1@test.com','test_ankit_gymnastic@test.com','test_ankit_skates@test.com','test_ankit_music@test.com',
    'test_ankit_dance@test.com','test_ankit_phonetics@test.com','test_ankit_karate@test.com');
create temp table seed_batch on commit drop as
  select b.id from public.batches b join seed_owner o on o.academy_id = b.academy_id
  where b.id in (select md5(o.user_id::text || ':batch:' || k)::uuid from unnest(array['art','maths','english','floor','tumble','begin','speed','weekend',
    'keys','vocal','bolly','yoga','contemp','start','read','white','yellow','self']) k);
create temp table seed_student on commit drop as
  select s.id from public.students s join seed_owner o on o.academy_id = s.academy_id where s.id = md5(o.user_id::text || ':student:' || s.name)::uuid;
create temp table seed_enrolment on commit drop as
  select e.id from public.enrolments e where e.batch_id in (select id from seed_batch) or e.student_id in (select id from seed_student);
create temp table seed_session on commit drop as select cs.id from public.class_sessions cs where cs.batch_id in (select id from seed_batch);
create temp table seed_invoice on commit drop as
  select f.id from public.fee_invoices f join seed_owner o on o.academy_id = f.academy_id
  where f.enrolment_id in (select id from seed_enrolment) or f.id in (select md5(o.user_id::text || ':invoice:' || i)::uuid from generate_series(1, 3) i);
create temp table seed_note on commit drop as
  select ob.id from public.observations ob join seed_owner o on o.academy_id = ob.academy_id
  where ob.batch_id in (select id from seed_batch) or ob.session_id in (select id from seed_session)
     or ob.id in (select md5(o.user_id::text || ':obs:' || i)::uuid from generate_series(1, 3) i)
     or ob.id in (select r.observation_id from public.observation_recipients r where r.student_id in (select id from seed_student));
delete from public.fee_payments where invoice_id in (select id from seed_invoice);
delete from public.fee_invoices where id in (select id from seed_invoice);
delete from public.observation_recipients where observation_id in (select id from seed_note);
delete from public.observation_versions where observation_id in (select id from seed_note);
delete from public.observations where id in (select id from seed_note);
delete from public.attendance_history where session_id in (select id from seed_session) or student_id in (select id from seed_student);
delete from public.attendance where session_id in (select id from seed_session) or student_id in (select id from seed_student);
delete from public.class_sessions where id in (select id from seed_session);
delete from public.enrolments where id in (select id from seed_enrolment);
delete from public.student_contacts where student_id in (select id from seed_student);
delete from public.students where id in (select id from seed_student);
delete from public.batches where id in (select id from seed_batch);
update public.coach_persona set prefs = prefs - 'space' - 'seededSpace'
  where user_id in (select user_id from seed_owner) and prefs->'seededSpace' = 'true'::jsonb;
commit;
```

If a delete fails because another table points at these rows (for example a parent link made while testing), the whole rollback is undone and nothing changes; remove that row first or ask the orchestrator.
