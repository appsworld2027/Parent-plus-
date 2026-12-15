-- Coach Plus V4+ founder test accounts seed (P143, 14 Dec 2026). TEST DATABASE parentplus-dev ONLY. Fictional data only (AGENTS.md A6, A8).
-- Gives the 7 founder test coaches a rich, personalised V4+ space. Idempotent: every row has a fixed id derived from the coach's user id
-- and a key (md5(user_id || ':' || key)::uuid), and every write path used is an upsert or "skip if already done", so running it twice
-- adds nothing new. (Run on a later day, it adds the classes of the new days in the window; nothing is ever duplicated.)
--
-- Write paths (the app's own, run under each coach's identity so RLS, guards and invariants hold):
--   create_academy, batches upsert (the roster screen's own table write under RLS), save_student_profile, save_class_session,
--   save_class_attendance_checked, save_observation, create_fee_invoice, record_manual_fee_payment, coach_persona_save.
-- Three direct writes as the postgres role, each scoped to the seeded coach's own academy or row (no app write path exists):
--   (1) enrolments.starts_on / created_at are moved back to before the first seeded class (save_student enrols "today", so past
--       attendance would otherwise be refused); only the seeded students' enrolments in the seeded batches;
--   (2) coach_persona.prefs.space = true plus the marker seededSpace = true (coach_persona_save refuses both keys by design),
--       these 7 users only, and only when the coach has not set 'space' themself;
--   (3) none other.
-- Not seeded (no app write path yet, or out of scope): equipment per venue (not stored anywhere yet; the venue text says it),
--   UPI settings (a UPI id looks like an e-mail address), parent links and families, staff.
-- Packs: skating and karate have no pack yet, so those coaches use 'general' (lane L7 is adding skating and martial-arts packs).
--
-- Prerequisite: the V4+ candidate supabase/candidates/202612131800_coach_persona.sql is applied (coach_persona, coach_persona_save).
-- Existing founder data is kept: an existing academy keeps its own name; a coach who already has a persona keeps their look
-- (the seeded persona is applied only to coaches with no persona row yet); founder-made batches, children and classes are untouched.
-- All 7 accounts must exist in auth.users; if any is missing the whole seed stops and changes nothing.
-- Run as the postgres role (Supabase SQL editor or execute_sql), as ONE statement batch. Rollback: testing/v4plus/seed/README.md.

begin;

do $seed$
declare
  spec jsonb := $spec$[
  {"email":"test_ankit_drawing_1@test.com","academy":"Ankit Art and Learning Corner","owner":"Ankit",
   "persona":{"displayName":"Ankit","avatar":{"style":"female","prop":"palette"},"themeKey":"peach","coachType":"independent","primary":"drawing","declaredCoachType":"independent"},
   "daysBack":70,"present":88,"leaveLastUnmarked":false,
   "batches":[
     {"key":"art","name":"Drawing and Colours (ages 6 to 8)","room":"Home studio","fee":150000,"days":[1,3],"at":"17:00","mins":60},
     {"key":"maths","name":"Maths Basics (ages 8 to 10)","room":"Home studio","fee":120000,"days":[2,4],"at":"16:00","mins":60},
     {"key":"english","name":"English Reading and Writing (ages 7 to 9)","room":"Home studio","fee":120000,"days":[6],"at":"10:00","mins":60}],
   "students":[
     {"name":"Aarav","age":7,"level":"beginner","batches":["art","english"]},
     {"name":"Myra","age":6,"level":"new","batches":["art"]},
     {"name":"Kabir","age":8,"level":"intermediate","batches":["art","maths"]},
     {"name":"Ira","age":9,"level":"intermediate","batches":["maths","english"]},
     {"name":"Vihaan","age":10,"level":"advanced","batches":["maths"]},
     {"name":"Anaya","age":7,"level":"beginner","batches":["english","art"]},
     {"name":"Reyansh","age":8,"level":"beginner","batches":["english"]},
     {"name":"Sara","age":9,"level":"intermediate","batches":["maths"]}],
   "notes":["Mixed colours on her own today and explained her choice. Next: try warm and cool colours side by side.",
            "Solved all the place-value cards without help. Ready for two-digit addition with carrying.",
            "Read the short story aloud with good expression. Practise the long vowel words at home."]},
  {"email":"test_ankit_gymnastic@test.com","academy":"Ankit Gymnastics Club","owner":"Ankit",
   "persona":{"displayName":"Coach Ankit","avatar":{"style":"male","prop":"mat"},"themeKey":"mint","coachType":"independent","primary":"gymnastics","declaredCoachType":"independent"},
   "daysBack":35,"present":80,"leaveLastUnmarked":true,
   "batches":[
     {"key":"floor","name":"Floor Gymnastics (ages 5 to 7)","room":"Society open area, open floor space only","fee":180000,"days":[6,7],"at":"08:00","mins":60},
     {"key":"tumble","name":"Tumbling and Balance (ages 8 to 11)","room":"Society open area, open floor space only","fee":200000,"days":[2,4],"at":"18:00","mins":60}],
   "students":[
     {"name":"Advik","age":6,"level":"new","batches":["floor"]},
     {"name":"Pihu","age":5,"level":"new","batches":["floor"]},
     {"name":"Arjun","age":7,"level":"beginner","batches":["floor"]},
     {"name":"Diya","age":6,"level":"beginner","batches":["floor"]},
     {"name":"Rudra","age":9,"level":"intermediate","batches":["tumble"]},
     {"name":"Kiara","age":10,"level":"intermediate","batches":["tumble"]},
     {"name":"Ayaan","age":8,"level":"beginner","batches":["tumble"]},
     {"name":"Navya","age":11,"level":"advanced","batches":["tumble"]}],
   "notes":["Held a steady front support for ten seconds. Next: tuck rolls on the floor with a soft landing.",
            "Forward roll is straight now. Keep the chin tucked; practise on the floor only."]},
  {"email":"test_ankit_skates@test.com","academy":"Ankit Skating Academy","owner":"Ankit",
   "persona":{"displayName":"Ankit Sir","avatar":{"style":"male","prop":"star"},"themeKey":"sky","coachType":"academy_owner","primary":"general","declaredCoachType":"academy_owner"},
   "daysBack":10,"present":85,"leaveLastUnmarked":false,
   "batches":[
     {"key":"begin","name":"Beginner Skating (ages 5 to 7)","room":"Academy rink","fee":250000,"days":[1,3,5],"at":"06:30","mins":45},
     {"key":"speed","name":"Speed Skating (ages 9 to 13)","room":"Academy rink","fee":300000,"days":[2,4,6],"at":"06:30","mins":60},
     {"key":"weekend","name":"Weekend Skate Fun (ages 6 to 10)","room":"Academy rink","fee":150000,"days":[7],"at":"07:00","mins":60}],
   "students":[
     {"name":"Ishaan","age":6,"level":"new","batches":["begin"]},
     {"name":"Zara","age":5,"level":"new","batches":["begin"]},
     {"name":"Dhruv","age":7,"level":"beginner","batches":["begin","weekend"]},
     {"name":"Avni","age":6,"level":"beginner","batches":["begin"]},
     {"name":"Shaurya","age":10,"level":"intermediate","batches":["speed"]},
     {"name":"Riya","age":12,"level":"advanced","batches":["speed"]},
     {"name":"Atharv","age":11,"level":"intermediate","batches":["speed"]},
     {"name":"Saanvi","age":9,"level":"beginner","batches":["speed","weekend"]},
     {"name":"Kian","age":8,"level":"beginner","batches":["weekend"]},
     {"name":"Tara","age":7,"level":"new","batches":["weekend"]}],
   "notes":["Stopped safely with the T-stop three times in a row. Next: gentle turns on both sides.",
            "Kept an even rhythm for two full laps. Next: crossover steps at slow speed."]},
  {"email":"test_ankit_music@test.com","academy":"Ankit Music at Home","owner":"Ankit",
   "persona":{"displayName":"Ankit","avatar":{"style":"female","prop":"book"},"themeKey":"gold","coachType":"independent","primary":"music","declaredCoachType":"home_tutor","lastSeenDaysAgo":20},
   "daysBack":42,"present":90,"leaveLastUnmarked":false,
   "batches":[
     {"key":"keys","name":"Keyboard Music Basics (ages 7 to 9)","room":"At the learner's home","fee":200000,"days":[1,4],"at":"18:00","mins":45},
     {"key":"vocal","name":"Vocal Music (ages 10 to 13)","room":"At the learner's home","fee":220000,"days":[3,6],"at":"17:00","mins":45}],
   "students":[
     {"name":"Meher","age":8,"level":"beginner","batches":["keys"]},
     {"name":"Arnav","age":7,"level":"new","batches":["keys"]},
     {"name":"Siya","age":9,"level":"intermediate","batches":["keys"]},
     {"name":"Neel","age":11,"level":"intermediate","batches":["vocal"]},
     {"name":"Aditi","age":12,"level":"advanced","batches":["vocal"]},
     {"name":"Yash","age":10,"level":"beginner","batches":["vocal"]}],
   "notes":["Played the first line of the scale with both hands slowly. Next: same scale, a little faster.",
            "Held the long note steadily for a full count of eight. Next: breathing exercise before the song."]},
  {"email":"test_ankit_dance@test.com","academy":"Ankit Dance and Flexibility Studio","owner":"Ankit",
   "persona":{"displayName":"Ankit","avatar":{"style":"female","prop":"star"},"themeKey":"rose","coachType":"independent","primary":"dance","declaredCoachType":"independent"},
   "daysBack":84,"present":83,"leaveLastUnmarked":false,
   "batches":[
     {"key":"bolly","name":"Bollywood Dance (ages 6 to 9)","room":"Society clubhouse hall","fee":160000,"days":[2,5],"at":"17:30","mins":60},
     {"key":"yoga","name":"Kids Yoga and Flexibility (ages 8 to 12)","room":"Society clubhouse hall","fee":120000,"days":[6,7],"at":"07:30","mins":45},
     {"key":"contemp","name":"Contemporary Dance (ages 11 to 14)","room":"Society clubhouse hall","fee":180000,"days":[3],"at":"18:30","mins":60}],
   "students":[
     {"name":"Aadhya","age":7,"level":"beginner","batches":["bolly"]},
     {"name":"Vivaan","age":8,"level":"beginner","batches":["bolly","yoga"]},
     {"name":"Prisha","age":6,"level":"new","batches":["bolly"]},
     {"name":"Krish","age":9,"level":"intermediate","batches":["bolly","yoga"]},
     {"name":"Mira","age":10,"level":"intermediate","batches":["yoga"]},
     {"name":"Ishita","age":12,"level":"advanced","batches":["yoga","contemp"]},
     {"name":"Om","age":11,"level":"beginner","batches":["contemp"]},
     {"name":"Tanvi","age":13,"level":"advanced","batches":["contemp"]},
     {"name":"Rehan","age":12,"level":"intermediate","batches":["contemp"]}],
   "notes":["Remembered the whole first verse of the routine. Next: match the arm moves to the beat.",
            "Forward bend is deeper this week and done slowly. Keep warming up before every stretch.",
            "Led the group warm-up with confidence. Next: try the turn sequence on the left side."]},
  {"email":"test_ankit_phonetics@test.com","academy":"Ankit Phonics Home Classes","owner":"Ankit",
   "persona":{"displayName":"Ankit Ma'am","avatar":{"style":"female","prop":"letter-card"},"themeKey":"lavender","coachType":"independent","primary":"phonetics","declaredCoachType":"home_tutor"},
   "daysBack":28,"present":92,"leaveLastUnmarked":false,
   "batches":[
     {"key":"start","name":"Phonics Starters (ages 4 to 5)","room":"Home classroom","fee":140000,"days":[1,3,5],"at":"16:00","mins":40},
     {"key":"read","name":"Phonics Readers (ages 6 to 7)","room":"Home classroom","fee":160000,"days":[2,4],"at":"16:30","mins":45}],
   "students":[
     {"name":"Anvi","age":4,"level":"new","batches":["start"]},
     {"name":"Rohan","age":5,"level":"beginner","batches":["start"]},
     {"name":"Kavya","age":5,"level":"beginner","batches":["start"]},
     {"name":"Ved","age":4,"level":"new","batches":["start"]},
     {"name":"Nitya","age":6,"level":"intermediate","batches":["read"]},
     {"name":"Parth","age":7,"level":"intermediate","batches":["read"]},
     {"name":"Eva","age":6,"level":"beginner","batches":["read"]}],
   "notes":["Said the s, a, t, p sounds clearly and blended sat and tap. Next: the i and n sounds.",
            "Read four short words without help. Next: tricky words the and was."]},
  {"email":"test_ankit_karate@test.com","academy":"Ankit Karate Academy","owner":"Ankit",
   "persona":{"displayName":"Sensei Ankit","avatar":{"style":"male","prop":"star"},"themeKey":"sky","coachType":"academy_owner","primary":"general","declaredCoachType":"academy_owner"},
   "daysBack":63,"present":78,"leaveLastUnmarked":true,
   "batches":[
     {"key":"white","name":"Karate White Belt (ages 6 to 9)","room":"Academy dojo","fee":180000,"days":[1,3],"at":"18:00","mins":60},
     {"key":"yellow","name":"Karate Yellow Belt (ages 10 to 14)","room":"Academy dojo","fee":200000,"days":[2,4],"at":"18:30","mins":60},
     {"key":"self","name":"Self Defence Basics (ages 8 to 12)","room":"Society open area","fee":120000,"days":[6],"at":"08:00","mins":60}],
   "students":[
     {"name":"Aryan","age":7,"level":"beginner","batches":["white"]},
     {"name":"Nysa","age":6,"level":"new","batches":["white"]},
     {"name":"Veer","age":8,"level":"beginner","batches":["white","self"]},
     {"name":"Aisha","age":9,"level":"beginner","batches":["white"]},
     {"name":"Laksh","age":7,"level":"new","batches":["white"]},
     {"name":"Samar","age":11,"level":"intermediate","batches":["yellow"]},
     {"name":"Inaya","age":12,"level":"intermediate","batches":["yellow","self"]},
     {"name":"Kabeer","age":13,"level":"advanced","batches":["yellow"]},
     {"name":"Roshni","age":10,"level":"beginner","batches":["yellow"]},
     {"name":"Dev","age":14,"level":"advanced","batches":["yellow"]},
     {"name":"Mahi","age":9,"level":"beginner","batches":["self"]},
     {"name":"Yuvan","age":10,"level":"beginner","batches":["self"]}],
   "notes":["Showed the first kata slowly with good balance. Next: same kata with a steady pace.",
            "Kept a safe distance in partner drills and listened to every stop call. Next: blocks on the weak side."]}
  ]$spec$::jsonb;
  c jsonb; b jsonb; s jsonb; p jsonb;
  missing text;
  me uuid; acad uuid; tz text; today date; d date; first_day date; cutoff timestamptz;
  bid uuid; sid uuid; kid uuid; inv uuid; enr uuid;
  starts timestamptz; ends timestamptz;
  ctx text; marks jsonb; rev integer; roll integer; n integer; mark text;
  last_past uuid; obs_i integer; note text; fee bigint;
  month_this date; month_last date;
begin
  -- 0. Every account must exist (fail closed: nothing is written when one is missing).
  select string_agg(e, ', ') into missing from jsonb_array_elements_text(
    (select jsonb_agg(x->'email') from jsonb_array_elements(spec) x)) e
    where not exists (select 1 from auth.users u where lower(u.email) = lower(e));
  if missing is not null then raise exception 'Founder seed: account(s) not found: %', missing; end if;

  for c in select value from jsonb_array_elements(spec) loop
    execute 'reset role';
    select u.id into me from auth.users u where lower(u.email) = lower(c->>'email');
    perform set_config('request.jwt.claim.sub', me::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', me, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';

    -- 1. Academy (returns the coach's existing academy if they already made one; its name is then left as it is).
    acad := (public.create_academy(c->>'academy', c->>'owner')).id;
    select a.timezone into tz from public.academies a where a.id = acad;
    today := (now() at time zone tz)::date;
    -- One cutoff per run (P148, flaky idempotency): "finished" means ended before the start of the coach's local day, so a class
    -- that ends between two runs on the same day is never marked by the second run.
    cutoff := today::timestamp at time zone tz;
    first_day := today - (c->>'daysBack')::int;

    -- 2. Batches: the roster screen's own upsert under RLS.
    for b in select value from jsonb_array_elements(c->'batches') loop
      insert into public.batches(id, academy_id, name, room, monthly_fee_paise)
        values (md5(me::text || ':batch:' || (b->>'key'))::uuid, acad, b->>'name', b->>'room', (b->>'fee')::bigint)
        on conflict (id) do update set name = excluded.name, room = excluded.room, monthly_fee_paise = excluded.monthly_fee_paise;
    end loop;

    -- 3. Students: first names only, no guardian or contact data.
    for s in select value from jsonb_array_elements(c->'students') loop
      perform public.save_student_profile(acad, md5(me::text || ':student:' || (s->>'name'))::uuid, s->>'name', (s->>'age')::int,
        '', '', '', array(select md5(me::text || ':batch:' || k)::uuid from jsonb_array_elements_text(s->'batches') k), s->>'level');
    end loop;

    -- 4. (postgres, owner-scoped) enrol the seeded students from before the first seeded class.
    execute 'reset role';
    update public.enrolments e set starts_on = least(e.starts_on, first_day - 1), created_at = least(e.created_at, (first_day - 2)::timestamptz)
      where e.academy_id = acad
        and e.batch_id in (select md5(me::text || ':batch:' || (x->>'key'))::uuid from jsonb_array_elements(c->'batches') x)
        and e.student_id in (select md5(me::text || ':student:' || (x->>'name'))::uuid from jsonb_array_elements(c->'students') x);
    execute 'set local role authenticated';

    -- 5. Classes: every weekly slot from daysBack ago to 14 days ahead.
    for b in select value from jsonb_array_elements(c->'batches') loop
      bid := md5(me::text || ':batch:' || (b->>'key'))::uuid;
      for d in select g::date from generate_series(first_day, today + 14, interval '1 day') g loop
        if extract(isodow from d)::int in (select k::int from jsonb_array_elements_text(b->'days') k) then
          starts := (d + (b->>'at')::time) at time zone tz;
          ends := starts + make_interval(mins => (b->>'mins')::int);
          sid := md5(me::text || ':session:' || (b->>'key') || ':' || d::text)::uuid;
          if not exists (select 1 from public.class_sessions cs where cs.id = sid) then
            perform public.save_class_session(acad, sid, bid, starts, ends, b->>'room', 'scheduled');
          end if;
        end if;
      end loop;
    end loop;

    -- 6. Attendance on finished classes (a realistic, deterministic mix). Classes already marked are left alone.
    select cs.id into last_past from public.class_sessions cs
      where cs.academy_id = acad and cs.ends_at <= cutoff and cs.batch_id in (select md5(me::text || ':batch:' || (x->>'key'))::uuid from jsonb_array_elements(c->'batches') x)
      order by cs.starts_at desc limit 1;
    for sid, bid, starts, ends, rev in
      select cs.id, cs.batch_id, cs.starts_at, cs.ends_at, cs.attendance_revision from public.class_sessions cs
       where cs.academy_id = acad and cs.ends_at <= cutoff and cs.status = 'scheduled'
         and cs.batch_id in (select md5(me::text || ':batch:' || (x->>'key'))::uuid from jsonb_array_elements(c->'batches') x)
       order by cs.starts_at loop
      continue when rev > 0;
      continue when (c->>'leaveLastUnmarked')::boolean and sid = last_past;
      marks := '[]'::jsonb;
      for kid in select e.student_id from public.enrolments e join public.students st on st.id = e.student_id
          where e.academy_id = acad and e.batch_id = bid and st.archived_at is null
            and e.starts_on <= (starts at time zone tz)::date and (e.ends_on is null or e.ends_on >= (starts at time zone tz)::date) loop
        roll := get_byte(decode(md5(sid::text || kid::text), 'hex'), 0) * 100 / 256;
        mark := case when roll < (c->>'present')::int then 'present' when roll < (c->>'present')::int + 6 then 'late' else 'absent' end;
        marks := marks || jsonb_build_object('student_id', kid, 'status', mark);
      end loop;
      continue when jsonb_array_length(marks) = 0;
      ctx := bid::text || '|' || to_char(starts at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|'
        || to_char(ends at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|scheduled';
      perform public.save_class_attendance_checked(sid, 0, ctx, marks);
    end loop;

    -- 7. A few recorded observations, one learner each, on recent marked classes (no other child named).
    obs_i := 0;
    for note in select value from jsonb_array_elements_text(c->'notes') loop
      obs_i := obs_i + 1;
      select a.session_id, a.student_id, a.batch_id into sid, kid, bid from public.attendance a
        where a.academy_id = acad and a.status = 'present'
          and a.batch_id = md5(me::text || ':batch:' || (c->'batches'->(least(obs_i, jsonb_array_length(c->'batches')) - 1)->>'key'))::uuid
        order by (select cs.starts_at from public.class_sessions cs where cs.id = a.session_id) desc, a.student_id limit 1;
      continue when sid is null;
      if not exists (select 1 from public.observations o where o.id = md5(me::text || ':obs:' || obs_i)::uuid) then
        perform public.save_observation(acad, md5(me::text || ':obs:' || obs_i)::uuid, 0, bid, sid, 'student', array[kid], note, 'recorded');
      end if;
    end loop;

    -- 8. Fees: last month paid for the first learner, last month overdue for the second, this month open for the third.
    --    (Fixed ids: create_fee_invoice and record_manual_fee_payment return the existing row on a re-run.)
    month_this := date_trunc('month', today)::date;
    month_last := (month_this - interval '1 month')::date;
    -- A coach who started this month (the new coach) is billed for this month only.
    if first_day - 1 >= month_this then month_last := month_this; end if;
    n := 0;
    for s in select value from jsonb_array_elements(c->'students') limit 3 loop
      n := n + 1;
      kid := md5(me::text || ':student:' || (s->>'name'))::uuid;
      bid := md5(me::text || ':batch:' || (s->'batches'->>0))::uuid;
      select e.id into enr from public.enrolments e where e.academy_id = acad and e.student_id = kid and e.batch_id = bid;
      select bt.monthly_fee_paise into fee from public.batches bt where bt.id = bid;
      inv := md5(me::text || ':invoice:' || n)::uuid;
      if n < 3 then
        perform public.create_fee_invoice(acad, inv, enr, month_last, least(month_last + 6, today - 1), fee);
      else
        perform public.create_fee_invoice(acad, inv, enr, month_this, month_this + 9, fee);
      end if;
      if n = 1 then
        perform public.record_manual_fee_payment(acad, inv, md5(me::text || ':payment:1')::uuid, fee, least(month_last + 4, today), 'cash', 'Paid in cash at class');
      end if;
    end loop;

    -- 9. Persona through its own write path, ONLY for a coach with no persona yet (a look the founder already chose is kept;
    --    on a re-run the row exists, so nothing is rewritten). Then the V4+ space switch (postgres, this coach's row only):
    --    set only when the coach has not chosen it; the marker seededSpace lets the rollback remove only what the seed set.
    if not exists (select 1 from public.coach_persona cp where cp.user_id = me) then
      p := (c->'persona') - 'lastSeenDaysAgo';
      if c->'persona' ? 'lastSeenDaysAgo' then
        p := p || jsonb_build_object('lastSeenAt', to_char((now() - make_interval(days => (c->'persona'->>'lastSeenDaysAgo')::int)) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
      end if;
      perform public.coach_persona_save(p);
    end if;
    execute 'reset role';
    update public.coach_persona set prefs = prefs || '{"space": true, "seededSpace": true}'::jsonb where user_id = me and not (prefs ? 'space');
  end loop;

  execute 'reset role';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
end
$seed$;

-- Read-back (one row per coach): academy, batches, students, classes, marked classes, observations, invoices, space flag.
select u.email, a.name as academy,
  (select count(*) from public.batches b where b.academy_id = a.id) as batches,
  (select count(*) from public.students s where s.academy_id = a.id) as students,
  (select count(*) from public.class_sessions cs where cs.academy_id = a.id) as classes,
  (select count(*) from public.class_sessions cs where cs.academy_id = a.id and cs.attendance_revision > 0) as marked,
  (select count(*) from public.observations o where o.academy_id = a.id) as observations,
  (select count(*) from public.fee_invoices f where f.academy_id = a.id) as invoices,
  (select p.prefs->>'space' from public.coach_persona p where p.user_id = u.id) as space
from auth.users u join public.academies a on a.owner_id = u.id
where lower(u.email) in ('test_ankit_drawing_1@test.com','test_ankit_gymnastic@test.com','test_ankit_skates@test.com','test_ankit_music@test.com',
  'test_ankit_dance@test.com','test_ankit_phonetics@test.com','test_ankit_karate@test.com')
order by u.email;

commit;
