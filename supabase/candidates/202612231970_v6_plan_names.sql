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
  select string_to_array($lines$A comic in four boxes
A face in proportion
A fair test
A finished painting
A finished study
A gentle flow
A little concert
A message on paper
A page that reads well
A page to keep
A poster people can read
A short form
A steady angle
A style of my own
Abacus: friends of ten
Acrylic in layers
Adding and taking away
Aim and shoot
Aim your bowling
All letters and brush pressure
All letters and capitals
Animal and seated poses
Animal floor play
Animal moves
Animal play
Animal poses
Animal shapes, calm feet
Animals step by step
Arms and breathing
Ask good questions
Backhand and rally
Balance and gliding
Balance and posture basics
Balance and standing tall
Balance on lines
Balanced kicks
Ball control
Ball explorers
Ballet: tall and light
Bat grip and stance
Bat with a straight swing
Be the character
Beginning, middle and end
Behind the stumps
Bend and sway
Bend, sway and step
Bharatanatyam beginnings
Bharatanatyam: first steps
Blend it together
Blend sounds into words
Board, rook, bishop and queen
Body awareness and balance
Both sides
Bow and listen
Bowl to a spot
Breakfalls on mats
Breath and body awareness
Breath and first swaras
Breath and flow
Breath that lasts
Breathing and awareness
Bring it all together
Bring it together
Building skills
Call, run and play
Calm and flexible
Calm and focus
Calm games
Calm in a tight space
Calm test preparation
Care and comfort range
Catch the action
Character and expression
Characters
Characters come alive
Check, mate and castling
Checking and fixing answers
Checkmate basics
Chest and bounce pass
Choose and compete kindly
Choose in a game
Clap the beat
Clay and clean waste
Clay and puppets
Clear and easy to follow
Clear voice, kind hands
Close shots and lay-ups
Colour magic
Colour mixing magic
Colour play
Come to the net
Contemporary: breath and flow
Control in tight spaces
Copy and compose
Copy and write my own
Counting the beat
Create characters and stories
Design a character
Design for someone
Design it for someone
Devanagari with a broad pen
Different classes, one table
Discover shapes and lines
Down the road
Draw a story scene
Dribble and look up
Dribble and turn
Dribble with eyes up
EVS: life around us
Easy breaths
Endings and review
Everything is a form
Explore and practise
Explore colour and expression
Falling safely
Fast and still clear
Fast arm, soft touch
Feel the beat
Feeling the beat
Feelings in motion
Feet and forehand
Festival lanterns
Field with quick feet
Film-style steps
Find home on the keys
Find the groove
Find your balance
Find your singing voice
Find your voice
Finish and show
First Carnatic lessons
First bols on the tabla
First bounces
First bowling
First bowling action
First consonants
First folds
First joins
First letter families
First notes and voices
First notes on the instrument
First notes on your instrument
First overhead serve
First sounds on the guitar
First steps on the abacus
First stitches
Five fingers on the keys
Fix and prepare
Flexible and calm
Folk steps together
Forehand on the bounce
Form and strong voice
Forming letters
Fractions and percent
Fractions you can see
Friends of ten
Friends with the ball
From letters to words
From shapes to characters
Garba in a circle
Garba together
Gentle sun flow
Gentle turns
Get to know each other
Getting started
Getting to know the ball
Glide and lemons
Go down safely
Good starting ideas
Good starts
Good starts and a friendly game
Grand capitals
Grip and drive
Grip and long shots
Grip and posture
Grip and serve
Grip and shuttle balance
Grip, posture and patterns
Guard and rebound fairly
Guard without touching
Guard, rebound, pass
Half-court games
Handle and look up
Hands ready
Hearing high and low
Hello and goodbye
Hello, I am…
Hello, beat
Help from the ground
High and long
High and low
High and low sounds
High, middle and low
High, middle, low
Hip hop: find the groove
Hit it high
Hold and pluck
Hold the angle
Hold the bat, stop the ball
Homework support
How letters begin
How the others move
How the pieces move
I like, I want
I think so because…
Interviews and introductions
Joined letters
Joined sentences
Joined words with even spacing
Joining letters
Jump and land
Jump, catch, protect
Jumps and flow
Kathak footwork and sharing
Kathak: footwork and hands
Keep and field
Keep it going
Keep keherwa
Keep the balance
Keep the tala
Kick from the hips
Kicks and safe breakfalls
Kicks into the air
King, knight and pawn
Kit on, kit checked
Kit, balance and falling safely
Knee up, foot out
Lay-up steps
Layers and replies
Layout and finished piece
Learning from mistakes
Lemon shapes
Letter families
Letter formation
Letter sounds: b, f, l
Letter sounds: e, u, r, h
Letter sounds: g, o, c, k
Letter sounds: i, n, m, d
Letter sounds: j to z, and qu
Letter sounds: s, a, t, p
Letters in families
Life around us
Light and action
Light and dark
Light and ink
Light feet
Light feet, loose grip
Light makes form
Light to dark
Light, quick feet
Lines that dance
Listen and discover sounds
Listen and join in
Listen and retell
Listen to a raga
Listen, bow, move
Listen, join in, retell
Listen, then sing
Listen. Discover. Say.
Listening and rhythm
Little strength circuit
Long body, easy kicks
Long shapes on land
Look after the king
Look after your voice
Look and draw
Look back and link
Look back and practise
Look back, step forward
Look closely, draw slowly
Loops and flowing patterns
Loud and soft
Low beam walk
Madhubani fish
Make a little piece
Make a plan
Make a routine
Make your own dance
Makers’ table
Making music together
Mandala from the middle
Matras in sentences
Measure and place
Measure and solve
Measure it
Measure with your pencil
Meet and greet
Meet and tell
Meet someone new
Meet the ball
Meet the board
Meet the brush
Meet the chess board
Meet the dip pen
Meet the rods
Mental maths games
Mini matches
Mini routine
Mix with a plan
More letter families
More matras
Move and judge the bounce
Move and listen
Move and say
Move as a pair
Move how I feel
Move in every direction
Move to help
Move, play and say
Movement and expression
Moving together
Moving with a partner
Moving with the ball
My calm routine
My cartoon character
My day
My finished painting
My first show
My little show
My one-minute talk
My own practice
My own shapes
My own small project
My own story
Neat folds
Needle and thread
New concept, step by step
New eyes on an old tale
New life for a box
Nib and Devanagari
Numbers and neat sums
On a small stage
One chord, steady strum
One more, one less
One skill in small steps
One-foot moments
Ones and tens
Ones, tens, hundreds
Open class
Opinions and reasons
Our little piece
Our mini routine
Our short form
Out and about
Over and under
Paint a feeling
Paint a fruit that looks round
Paint and present
Pairs cricket
Pairs that make ten
Paper bag puppet
Paper lantern
Partner poses
Pass and receive
Pass and shoot from close
Pass, choose, play
Pass, dribble or shoot?
Passing and aiming
Pattern and patience
Pattern hunters
Patterns and tala
Patterns before letters
Patterns everywhere
Patterns from Mithila
Patterns: alankar
Pencil and simple forms
Percent at the shop
Pinch pot
Pins and skewers
Place value and tables
Places and senses
Places and times
Places, times and causes
Play and choose
Play and find space
Play and review
Play for others
Play in pairs
Play it all together
Play together
Play your points
Practise and grow
Practise and play for others
Print and feel
Print with everyday things
Punch, step and block
Punches and blocks in the air
Puppet theatre
Puppets and performance
Puppets say hello
Push, glide and stop
Put it all together
Puzzle lab
Quick feet
Quick ways that make sense
Racket and ball control
Racket control
Rally and play
Rally as a team
Rally with a friend
Reach, pull, finish
Read a rhythm
Read and make notes
Reading and note-making
Ready shape
Ready to field
Ready, steady, move
Ready, throw and catch
Real situations
Review and reflect
Revisiting key topics
Rhyme time
Ribbon patterns
Roll it, aim it
Roll, bounce, catch
Rolling and landing safely
Rolling safely
Rows, columns and tables
Run and call
Safe hands in goal
Safe hands, good aim
Safe scissors
Safe start again
Safety rules first
Say it on stage
Say the bols
Scarves and big shapes
Scarves and flow
Science: a fair test
Scissor skills
Seated shapes
See it, choose it
Seeing numbers
Serve and net
Serve with rhythm
Set shot form
Settling in and homework habits
Shade with a pen
Shapes all around
Shapes and freestyle
Shapes and lines
Shapes with faces
Share a song
Share the floor
Shoot and step
Short vowels
Short vowels in the middle
Show our work
Side breakfall
Signals and space
Simple endings
Sing in two parts
Singing together
Size and spacing
Sketch what is around you
Slow edges
Small steps
Small-sided games
Smooth swings on both sides
Social studies: places and times
Soft at the net
Soft hands at the net
Songs with actions
Sound show
Space and levels
Space and signals
Speak to persuade
Speed and comfort
Split step and shuffle
Stance and control
Stance, bow and focus
Stand wide and strong
Start the point
Start with a serve
Steep, not hard
Step and hit straight
Step, block, return
Stop it, send it back
Stop, turn and bounce
Stop, turn, balance
Stopping with control
Stories and poems
Stories from pictures
Story scene and showcase
Storytelling through sounds
Straight and slanting roads
Straight roads, slanting roads
Streets and faces
Strength and control
Strength and safe rolls
Stretch and calm
Strong stances
Strong voice, safe steps
Strong, still shapes
Subject revision
Sums and games
Tactical patterns
Talk about a picture
Talk about pictures
Tall and light
Tall and seated
Tall and still
Tear and paste
Tear and paste a picture
Tell what happened
Test an idea
The first class
The first matras
The last families, first words
The last letters
The rest of the alphabet
The vowels
Thick and thin
Thin up, thick down
Three corners
Three-a-side
Three-a-side fun
Throw and catch
Throw and catch the shuttle
Tidy feet, handling, passing
Tiger, crane, bear
Tiptoe and line paths
Tree and mountain
Tricky words
Turns and one foot
Twist and point of view
Two colours make a third
Two hands take turns
Two letters, one sound
Two on a side
Two parts, one song
Two pencils, one letter
Two-handed backhand
Underarm serve
Understanding new concepts
Values and special moves
Village stories
Visual number concepts
Voice, pace and pause
Vowels and their words
Warli village scene
Warrior and triangle
Water and sky
Water safety on land
Watercolour skies
Weather and feelings
Weave and reuse
What a pencil can do
Where does it happen?
White space matters
Word play and mini story
Words that agree
Words with feeling
Words without matra
Working in layers
Write a full answer
Write a paragraph
Write and share
Write my own story
Your bowling action
कविता पाठ: say a poem
नमस्ते! Meet and greet
बाज़ार में: at the market
मात्रा: आ, इ, ई
मात्रा: उ, ऊ, ए, ऐ, ओ, औ
मेरा दिन: write a paragraph
लड़का, लड़की: words that agree
व्यंजन: letter groups
व्यंजन: the other letters
संयुक्त अक्षर: joined letters
सा रे ग म: first swaras
सुनो कहानी: listen and tell
स्वर: the vowels$lines$, E'\n')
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
