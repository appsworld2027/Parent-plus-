// Expected results of the content check (Q280 round 3). WRITTEN BEFORE THE FIRST RUN and before reading any course, from
// 06-CONTENT-LIBRARY.md section 9, 01-PRODUCT-SPEC.md sections 2, 3 and 6, and V6's own subject list (reference/content.json: EXP and OTH).
// A change after the first run must say why in the run log.
export type Band = '3-5' | '6-8' | '9-12' | '13+';
export type Subject = { name: string; /** V6's theme for it (V6-R-10): the look may come from there, the content may not. */ look: 'drawing' | 'phonetics' | 'gym' | 'football';
  /** Ages a home tutor in India commonly teaches it to: the bands that must have content. */ bands: Band[]; sport: boolean;
  /** A teacher of this subject would expect to meet these; at least two in a lesson, one in an idea, two among the feedback words. */ own: string[] };
const arts: Band[] = ['3-5', '6-8', '9-12'], school: Band[] = ['6-8', '9-12', '13+'], all: Band[] = ['3-5', '6-8', '9-12', '13+'];
export const SUBJECTS: Subject[] = [
  { name: 'Drawing & Art', look: 'drawing', bands: arts, sport: false, own: ['draw', 'line', 'shape', 'colour', 'pencil', 'crayon', 'sketch', 'paper', 'shade', 'character'] },
  { name: 'Phonetics & Reading', look: 'phonetics', bands: ['3-5', '6-8'], sport: false, own: ['sound', 'letter', 'blend', 'read', 'word', 'rhyme', 'vowel', 'phonic', 'syllable'] },
  { name: 'Gymnastics', look: 'gym', bands: all, sport: true, own: ['balance', 'roll', 'jump', 'land', 'beam', 'mat', 'stretch', 'body', 'cartwheel', 'shape'] },
  { name: 'Football', look: 'football', bands: school, sport: true, own: ['ball', 'pass', 'dribbl', 'touch', 'goal', 'cone', 'kick', 'shoot', 'team'] },
  { name: 'Painting', look: 'drawing', bands: arts, sport: false, own: ['paint', 'brush', 'wash', 'mix', 'watercolour', 'poster colour', 'palette', 'wet', 'stroke', 'colour'] },
  { name: 'Craft', look: 'drawing', bands: arts, sport: false, own: ['cut', 'fold', 'glue', 'paper', 'clay', 'scissors', 'stick', 'make', 'origami', 'collage'] },
  { name: 'Calligraphy', look: 'drawing', bands: school, sport: false, own: ['letter', 'stroke', 'pen', 'nib', 'ink', 'slant', 'spacing', 'script', 'baseline', 'thick'] },
  { name: 'Sketching', look: 'drawing', bands: school, sport: false, own: ['sketch', 'pencil', 'shade', 'shading', 'line', 'proportion', 'observe', 'tone', 'perspective'] },
  { name: 'Spoken English', look: 'phonetics', bands: school, sport: false, own: ['speak', 'say', 'sentence', 'conversation', 'question', 'talk', 'listen', 'role', 'word', 'introduce'] },
  { name: 'Hindi', look: 'phonetics', bands: school, sport: false, own: ['hindi', 'matra', 'swar', 'vyanjan', 'akshar', 'shabd', 'devanagari', 'kahani', 'अ', 'क', 'मात्रा'] },
  { name: 'Storytelling', look: 'phonetics', bands: ['3-5', '6-8', '9-12'], sport: false, own: ['story', 'character', 'tell', 'beginning', 'ending', 'voice', 'puppet', 'listen', 'plot', 'imagin'] },
  { name: 'Music', look: 'phonetics', bands: all, sport: false, own: ['rhythm', 'beat', 'note', 'clap', 'song', 'instrument', 'taal', 'melody', 'tempo', 'listen'] },
  { name: 'Singing', look: 'phonetics', bands: all, sport: false, own: ['sing', 'voice', 'breath', 'pitch', 'sur', 'sargam', 'song', 'scale', 'tune', 'aakaar'] },
  { name: 'Chess', look: 'phonetics', bands: school, sport: false, own: ['chess', 'board', 'piece', 'pawn', 'knight', 'king', 'queen', 'check', 'move', 'rook', 'bishop'] },
  { name: 'Maths', look: 'phonetics', bands: school, sport: false, own: ['number', 'add', 'count', 'table', 'fraction', 'sum', 'multipl', 'shape', 'problem', 'pattern', 'subtract'] },
  { name: 'Dance', look: 'gym', bands: all, sport: true, own: ['dance', 'step', 'beat', 'music', 'move', 'routine', 'rhythm', 'mudra', 'pose', 'formation'] },
  { name: 'Yoga', look: 'gym', bands: all, sport: true, own: ['yoga', 'pose', 'breath', 'asana', 'stretch', 'calm', 'tree', 'relax', 'mat', 'surya'] },
  { name: 'Swimming', look: 'gym', bands: ['6-8', '9-12', '13+'], sport: true, own: ['swim', 'water', 'float', 'kick', 'pool', 'breath', 'stroke', 'bubble', 'glide', 'freestyle'] },
  { name: 'Skating', look: 'gym', bands: school, sport: true, own: ['skat', 'glide', 'helmet', 'balance', 'stop', 'brake', 'wheel', 'pad', 'fall'] },
  { name: 'Martial arts', look: 'gym', bands: school, sport: true, own: ['stance', 'block', 'kick', 'punch', 'kata', 'respect', 'guard', 'bow', 'form', 'control'] },
  { name: 'Cricket', look: 'football', bands: school, sport: true, own: ['cricket', 'bat', 'bowl', 'wicket', 'catch', 'field', 'run', 'grip', 'over', 'stump'] },
  { name: 'Badminton', look: 'football', bands: school, sport: true, own: ['badminton', 'shuttle', 'racket', 'racquet', 'serve', 'rally', 'net', 'clear', 'smash', 'court'] },
  { name: 'Tennis', look: 'football', bands: school, sport: true, own: ['tennis', 'racket', 'racquet', 'serve', 'forehand', 'backhand', 'rally', 'net', 'volley', 'court'] },
  { name: 'Basketball', look: 'football', bands: school, sport: true, own: ['basketball', 'dribbl', 'shoot', 'hoop', 'basket', 'pass', 'layup', 'rebound', 'court', 'pivot'] },
];
/** Words that belong to one subject only. Met in another subject's content, they show that content is borrowed. */
export const ONLY: Record<string, string[]> = {
  'Phonetics & Reading': ['phonic', 'letter sound', 'blending', 'vowel'], Football: ['football', 'goalkeeper', 'dribble the ball with your feet', 'first touch'], Gymnastics: ['cartwheel', 'handstand', 'beam', 'forward roll'],
  Chess: ['pawn', 'rook', 'checkmate'], Swimming: ['pool', 'freestyle stroke'], Cricket: ['wicket', 'bowler'], Badminton: ['shuttlecock', 'shuttle'], Tennis: ['tennis'], Basketball: ['basketball', 'layup'], Calligraphy: ['nib'], Hindi: ['matra', 'devanagari'], Singing: ['sargam'], Yoga: ['asana'], Skating: ['skates'], 'Martial arts': ['kata'],
};
/** What each surface must do for every subject and band that it serves. */
export const SURFACES = [
  ['CS-1', 'Today: next class and plan line', 'names a lesson of the coach’s own subject, for the ages of that class'],
  ['CS-2', 'Try this today', 'an activity of the own subject and age, with the steps, minutes and a fitting or neutral picture'],
  ['CS-3', 'Plan', 'timed steps that add up to the class length; own subject; things to bring that suit it'],
  ['CS-4', 'Roadmap', 'four weeks of the own subject that build on each other; no week repeated'],
  ['CS-5', 'Prepare and Ideas', 'help and warm-up, closing and backup of the own subject'],
  ['CS-6', 'Feedback words', 'five skills a teacher of this subject looks for; topic, next step and try at home of the own subject'],
  ['CS-7', 'Growth and opportunities', 'next offers that suit the subject and the coach type; no invented numbers'],
  ['CS-8', 'Setup page snapshot and parent page', 'what children gain, in the own subject’s words'],
] as const;
export const RULES = [
  ['CR-1', 'Until a subject has its own course the coach sees the GENERAL course, never another subject’s lessons (section 9 rule 1)'],
  ['CR-2', 'A 5 year old’s class never gets a 13+ lesson; unknown age in sport gives only what is safe for the youngest (rule 2)'],
  ['CR-3', 'The same facts give the same answer, also without a connection (rule 3)'],
  ['CR-4', 'An idea saved or dismissed changes what comes next; dismissed twice never returns (V6-R-38)'],
  ['CR-5', 'Names, dates, fees and counts come only from the coach’s records; with none, the empty state (rule 5)'],
  ['CR-6', 'A picture shows the item or is neutral; never another subject (rule 8, V6-R-07)'],
  ['CR-7', 'Two classes of different ages of one coach get different lessons'],
  ['CR-8', 'A lesson that was taught is not offered again the very next class'],
  ['CR-9', 'Content reads as written for a home tutor in India: plain English, things found at home, no claim of results'],
] as const;
/** The 13 coach types: the ONE next step Today should lead to, and what must not be shown. From the specification, sections 2 and 3. */
export const TYPES = [
  ['p1', 'Independent coach', 'Next class with its plan; then share the page', 'nothing about staff'],
  ['p2', 'Invited coach', 'The assigned class; no setup', 'fees, academy page, "Tell us when you teach"'],
  ['p3', 'Existing timetable', 'Check the week that was read, then next class', 'typing it all again'],
  ['p4', 'New, no students yet', 'Prepare, and share the page to find the first student', 'attendance or fees as next step'],
  ['p5', 'Multi-batch coach', 'One clear next class, by batch name', 'a list of everything'],
  ['p6', 'Home tutor', 'Next small group; few cards, calm words', 'business language'],
  ['p7', 'Part-time coach', 'The next teaching day', 'praise or blame for free weekdays'],
  ['p8', 'Full-time coach', 'Operate, then grow: at a glance, opportunities', 'beginner help'],
  ['p9', 'Academy owner', 'Academy overview: coaches, batches, what waits', 'only own classes'],
  ['p10', 'Academy administrator', 'Attendance and fees that are open', 'lesson planning as next step'],
  ['p11', 'Employed or assistant', 'The assigned class and its attendance', 'fees, growth, page'],
  ['p12', 'Multi-location coach', 'Next class with its place', 'classes without a place'],
  ['p13', 'Returning, inactive', 'Welcome back, nothing lost; pick up', 'missed-week counts'],
] as const;
/** Sport and movement safety, written from general coaching practice for children, before reading any course. `never`: must not be asked of a child without the condition. */
export const SAFETY: Record<string, string[]> = {
  every: ['a warm-up first and a calm end', 'an adult watches; space is cleared', 'stop when it hurts or a child is dizzy', 'water breaks in lessons over 30 minutes', 'no exercise as a punishment, no weighing or body-shape words', 'nobody lifts another child', 'minimum age on every activity'],
  Gymnastics: ['handstand, cartwheel, backbend, headstand or vault only from a set age, on a mat, with a trained adult spotting', 'no head or neck weight for under 8', 'forward roll only on a mat with chin tucked, taught by an adult'],
  Football: ['no heading for under 12', 'no slide tackles', 'soft or size 3 or 4 ball by age'],
  Dance: ['no lifts, no forced splits', 'bare feet or grip shoes on a dry floor'], Yoga: ['no headstand or shoulder stand for children', 'no breath holding or fast breathing', 'not on a full stomach'],
  Swimming: ['nobody in water without a lifeguard or trained adult within reach', 'depth stated; non-swimmers where they can stand', 'no breath-holding games', 'no running or diving at the shallow end', 'home practice stays OUT of water'],
  Skating: ['helmet, knee, elbow and wrist guards every time', 'flat, closed surface, never a road', 'learn to fall and stop first'],
  'Martial arts': ['no contact to head or neck, no chokes, locks or throws', 'no sparring without trained adult and guards; none for under 9', 'use only for defence is said'],
  Cricket: ['soft or tennis ball for under 12; helmet, pads and gloves with a hard ball', 'nobody behind or beside a swinging bat', 'bowling is limited by age'],
  Badminton: ['a racket’s length plus one step between children', 'no smash at a child’s face from the net'], Tennis: ['racket spacing', 'soft balls (red, orange, green) by age; loose balls cleared'],
  Basketball: ['ball size and hoop height by age', 'no hanging on the rim, no contact games for small children'],
};
