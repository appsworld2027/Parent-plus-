-- 202612231970 The steps of a teaching plan name no child (V6-R-26, AGENTS.md A8). NOT APPLIED until P125 applies it.
-- Why: every family of a class reads the shared plan (get_parent_teaching_paths), and its steps can be the coach's own words.
-- What: a trigger on public.batch_teaching_paths, so both ways of sharing are covered (publish_teaching_path, publish_teaching_path_versioned). Same rule as a class message (202612231930). No refusal says the name.
--   Lines that stand word for word in one of our ready courses are not the coach's words and are left out of the check: otherwise a class with a girl called Rhythm could never get the dance course.
--   The list is made from src/curriculum/packs and the library; tests/v6-plan-names-db.test.ts fails when a course changes. A line missing here is only checked like any other.
-- Additive, no data changed, safe to run again. Apply after 202612231930 and 202612141860. Refusal: 22023. Rollback: drop trigger child_names on public.batch_teaching_paths and the two functions below.
do $$ begin
  if to_regprocedure('coach_private.text_names_child(text,text[],text)') is null or to_regclass('public.batch_teaching_paths') is null then raise exception '202612231970: apply 202612231930 first; nothing applied'; end if;
end $$;

create or replace function coach_private.course_lines() returns text[] language sql immutable set search_path = '' as $f$
  select string_to_array($lines$A short form
Adding and taking away
Aim and shoot
Animal floor play
Animal moves
Animal poses
Animal poses and play
Balance and gliding
Balance and posture basics
Balance and standing tall
Ball control
Beginning, middle and end
Blend it together
Blend sounds into words
Body awareness and balance
Breakfalls on mats
Breath and body awareness
Breathing and awareness
Bring it all together
Bring it together
Building skills
Calm and focus
Calm test preparation
Character and expression
Characters come alive
Checking and fixing answers
Checkmate basics
Clap the beat
Colour mixing magic
Copy and compose
Copy and write my own
Counting the beat
Create characters and stories
Discover shapes and lines
Draw a story scene
Dribble and turn
Explore and practise
Explore colour and expression
Falling safely
Feel the beat
Feeling the beat
Find your balance
First joins
First notes and voices
First notes on the instrument
Flexible and calm
Folk steps together
Forming letters
From shapes to characters
Gentle sun flow
Gentle turns
Getting started
Getting to know the ball
Good starting ideas
Grip and posture
Grip, posture and patterns
Hearing high and low
High and low sounds
High, middle and low
Homework support
How the pieces move
Joined sentences
Joined words with even spacing
Joining letters
Jump and land
Kicks and safe breakfalls
Kicks into the air
Kit, balance and falling safely
Learning a gentle flow
Learning from mistakes
Letter formation
Letter sounds and shapes
Letter sounds: a, b, c
Lines that dance
Listen and discover sounds
Listen. Discover. Say.
Listening and rhythm
Little strength circuit
Look back, step forward
Look closely, draw slowly
Loops and flowing patterns
Loud and soft
Make a little piece
Making music together
Measure and think
Measure it
Mental maths games
Mini routine
Movement and expression
Moving together
Moving with a partner
Moving with the ball
My calm routine
My own story
New concept, step by step
Our mini routine
Our short form
Partner poses
Pass and receive
Passing and aiming
Pattern hunters
Patterns before letters
Pieces and safe moves
Play and review
Play it all together
Play together
Practise and grow
Punches and blocks in the air
Puppet theatre
Puppets and performance
Push and glide
Quick feet
Read and make notes
Reading and note-making
Ready, steady, move
Review and reflect
Revisiting key topics
Rhyme time
Rolling and landing safely
Rolling safely
Seeing numbers
Settling in and homework habits
Shapes all around
Shapes and freestyle
Shapes and patterns
Simple endings
Simple endings and review
Singing together
Size and spacing
Small-sided games
Sound show
Space and levels
Stance and control
Stance, bow and focus
Stopping with control
Stories from pictures
Storytelling through sounds
Strength and control
Stretch and calm
Subject revision
Tactical patterns
Tree and mountain
Understanding new concepts
Visual number concepts
Voice, pace and pause
Write my own story$lines$, E'\n')
$f$;

create or replace function coach_private.plan_names_nobody() returns trigger language plpgsql security definer set search_path = '' as $$
declare said text;
begin
  select string_agg(btrim(v #>> '{}'), E'\n') into said from jsonb_path_query(new.stages, 'strict $.**') v
    where jsonb_typeof(v) = 'string' and not (btrim(v #>> '{}') = any(coach_private.course_lines()));
  if coach_private.text_names_child(said, array(select s.name from public.students s where s.academy_id = new.academy_id and s.archived_at is null)) then
    raise exception 'The plan names a child. Every family reads it. Take the name out, then share it again.' using errcode = '22023';
  end if;
  return new;
end $$;

drop trigger if exists child_names on public.batch_teaching_paths;
create trigger child_names before insert or update of stages on public.batch_teaching_paths for each row execute function coach_private.plan_names_nobody();
revoke all on function coach_private.plan_names_nobody(), coach_private.course_lines() from public, anon, authenticated;
notify pgrst, 'reload schema';
