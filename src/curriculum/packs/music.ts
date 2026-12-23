// Music pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Uses only the coach's own or traditional
// unnamed tunes and claps; no named songs or recordings. Gentle voice use: short singing, no straining, water nearby.
import type { AgeBand } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { course, lesson, withVersions, type CourseExtras, SCHOOL, CHILD, MIDDLE } from './lesson';

const A: AgeBand[] = ['3-5', '6-8', '9-12'];
const OLDER: AgeBand[] = ['6-8', '9-12', '13+'];

const base: AnyPack = {
  ...PACK_MANIFESTS.music, version: 2,
  theme: { accent: 'sky', mood: ['Elegant', 'Sky', 'Melodic'] },
  avatarProps: ['music-note', 'keyboard', 'drum', 'metronome'],
  copy: {
    headlines: [['Small sounds.', 'Big feelings.'], ['Listen closely.', 'Play with heart.'], ['One beat at a time.', 'A world of music.']],
    roadmapTitle: 'A month of music awaits.', monthTheme: 'rhythm',
  },
  sessionTemplates: [...withVersions([
    template({ id: 'mu-listen-rhythm', title: 'Listening and rhythm', objective: 'Feel a steady beat and copy short rhythm patterns.', ageBands: A,
      stages: [stage('warmup', 'Hello beat', 1, 'Clap and pat knees to a steady beat while saying each child\'s name.'),
        stage('main', 'Echo patterns', 3, 'Coach claps a short pattern; children echo it.', 'Grow from two-beat to four-beat patterns.'),
        stage('explore', 'Body percussion', 2, 'Make a pattern with clap, stamp and click; children add their own sound.'),
        stage('close', 'Quiet listening', 1, 'Eyes closed, children count how many different sounds they can hear in the room.')],
      materials: ['a small drum or a tabletop', 'shakers with their caps taped shut by the coach'], observe: ['steady beat', 'listening', 'focus'] }),
    template({ id: 'mu-high-low', title: 'High and low sounds', objective: 'Hear and show the difference between high and low notes.', ageBands: A,
      stages: [stage('warmup', 'Voice warm-up', 1, 'Gentle humming, a siren sound from low to high, and a big yawn-sigh.'),
        stage('main', 'Up and down', 3, 'Coach plays or sings a high or a low note; children reach up for high and touch knees for low.'),
        stage('explore', 'Draw the tune', 2, 'Children draw a line that goes up and down as the coach plays a short made-up tune.'),
        stage('close', 'Echo goodbye', 1, 'Sing a short goodbye phrase; children echo it softly.')],
      materials: ['keyboard, harmonium or the coach\'s voice', 'paper', 'crayons'], observe: ['pitch awareness', 'listening', 'confidence'] }),
    template({ id: 'mu-loud-soft', title: 'Loud and soft', objective: 'Play and sing with different volumes on purpose.', ageBands: A,
      stages: [stage('warmup', 'Whisper and call', 1, 'Say a short rhyme in a whisper, then in a normal voice.'),
        stage('main', 'Volume signals', 3, 'Coach raises a hand for louder and lowers it for softer while children play shakers.', 'Louder stays short: count to eight, then a quiet minute. If you must raise your voice to be heard, it is too loud. Nobody plays close to an ear.'),
        stage('explore', 'Sound story', 2, 'Children add soft rain and loud thunder sounds to a story the coach tells.'),
        stage('close', 'Softest sound', 1, 'Each child makes the softest sound they can; the group listens.')],
      materials: ['closed plastic bottles with a little rice, caps taped shut by the coach', 'a small drum', 'spoons'], observe: ['dynamics', 'listening', 'self-control'] }),
    template({ id: 'mu-first-notes', title: 'First notes on the instrument', objective: 'Hold or sit at the instrument comfortably and play a few notes cleanly.', ageBands: OLDER,
      stages: [stage('warmup', 'Hands and posture', 1, 'Shoulder rolls, finger wiggles and sitting tall.'),
        stage('main', 'Three-note patterns', 3, 'Coach plays three notes slowly: sa re ga going up, then ga re sa coming down. On a keyboard use C D E.', 'Children copy one note at a time, then all three. On a drum use three strokes instead.', 'Coach checks hand shape and posture for each child.'),
        stage('explore', 'Make your own pattern', 2, 'Children arrange the same three notes in a new order, such as re sa ga, and play it.'),
        stage('close', 'Play for the group', 1, 'Each child plays their pattern once; the group claps the beat.')],
      materials: ['the child\'s instrument', 'a notebook'], observe: ['posture', 'finger control', 'steady beat'], levels: ['beginner', 'intermediate'] }),
    template({ id: 'mu-sing-together', title: 'Singing together', objective: 'Sing a short phrase in tune with others and keep the group beat.', ageBands: A,
      stages: [stage('warmup', 'Breath and hum', 1, 'Slow breaths in through the nose, then hum on one note.'),
        stage('main', 'Call and response', 3, 'Coach sings a short line from a traditional rhyme; the group sings it back.'),
        stage('explore', 'Rounds of claps', 2, 'Half the group claps a pattern while the other half sings.'),
        stage('close', 'Calm close', 1, 'A short humming goodbye and a sip of water.')],
      materials: ['the coach\'s voice', 'water bottles'], observe: ['pitch awareness', 'working with others', 'confidence'] }),
    template({ id: 'mu-make-music', title: 'Make a little piece', objective: 'Put sounds, rhythm and volume together into a short group piece.', ageBands: A,
      stages: [stage('warmup', 'Beat circle', 1, 'Pass a clap around the circle in time.'),
        stage('main', 'Build the piece', 3, 'Choose a beat, add a rhythm pattern, then plan where it is loud or soft.'),
        stage('explore', 'Perform and record', 2, 'Play the piece for the group; the coach records audio for the class only.'),
        stage('close', 'Listen back', 1, 'Listen to the recording and each child names one thing they noticed.')],
      materials: ['shakers with their caps taped shut by the coach', 'a small drum', 'instruments the children have'], observe: ['steady beat', 'creativity', 'working with others'] }),
  ], {
    'mu-listen-rhythm': ['Echo two claps.', 'Echo a pattern with a silent beat in it.'],
    'mu-high-low': ['Use two notes that are far apart.', 'Show three levels: low, middle, high.'],
    'mu-loud-soft': ['Use only loud and soft, with a clear sign.', 'Grow slowly from soft to loud over eight beats.'],
    'mu-first-notes': ['Play one note evenly four times.', 'Play the pattern from memory.'],
    'mu-sing-together': ['Sing one word on one note.', 'Sing the line while others clap the pattern.'],
    'mu-make-music': ['Use one beat and one sound.', 'Add a clear ending that everyone plays together.'],
  }),
    lesson('mu-read-rhythm', 'Read a rhythm', 'Read and write long, short and silent beats.', SCHOOL, {
      warm: ['Heartbeat', 'Tap a steady beat on the chest and keep it going while the coach talks.'],
      main: ['Four boxes', 'Draw four boxes: one box is one beat.', 'A tall line means one long sound, "ta". Two joined lines mean two quick sounds, "ti-ti". An empty box is a silent beat.', 'Point, say and clap four boxes. Then clap without saying.'],
      practise: ['Write your own', 'Fill four boxes, swap with someone or with the coach, and play it on the table.'],
      close: ['Silent beat', 'Clap the last pattern once more and really hear the silence.'],
      easier: 'Use only "ta" and silence.', harder: 'Read eight boxes without stopping.',
    }, ['paper', 'pencil', 'a small drum or tabletop'], ['steady beat', 'focus']),
    lesson('mu-keys', 'Five fingers on the keys', 'Find C to G and play a five-note tune with a relaxed hand.', SCHOOL, {
      warm: ['Round hand', 'Hold an orange. Keep that shape and put the hand on the table.'],
      main: ['Find home', 'Find a pair of black keys. The white key just to their left is C.', 'Right thumb on C, then one finger on each white key: C D E F G. Fingers are numbered 1 to 5.', 'Play up and down slowly. Each note stops as the next one begins.'],
      practise: ['Number tune', 'Play 1 1 2 3, 3 2 1. Make another tune with the same five numbers.'],
      close: ['Lift off', 'Play your tune once from memory and lift the hand gently.'],
      easier: 'Use three fingers and three notes.', harder: 'Play the same tune with the left hand. The little finger starts on a lower C, so the numbers become 5 5 4 3, 3 4 5.',
    }, ['keyboard, piano or harmonium', 'an orange or a soft ball', 'notebook'], ['focus', 'listening', 'steady beat']),
    lesson('mu-guitar', 'First sounds on the guitar', 'Hold the guitar, name the strings and strum a first chord in time.', SCHOOL, {
      warm: ['Sit and hold', 'Guitar on the thigh, neck tilted slightly up, shoulders loose.'],
      main: ['Strings and frets', 'The thinnest string is number 1 and the thickest is number 6. Pluck each and say its number.', 'Press just behind the metal fret, not on it. Short turns: fingertips get sore at first.', 'Try E minor: two fingers on the second fret, on strings 5 and 4. Strum all six.'],
      practise: ['Strum and count', 'Strum down on beat one and rest for three. Then strum on every beat.'],
      close: ['Which string buzzed?', 'Play the chord one string at a time and fix the one that buzzes. Rest the hand.'],
      easier: 'Strum open strings while the coach holds the chord.', harder: 'Change between E minor and another chord on a slow count of four.',
    }, ['a guitar that suits the child’s size', 'a tuner'], ['steady beat', 'focus', 'listening']),
    lesson('mu-tabla', 'First bols on the tabla', 'Say and play a few bols and the theka of keherwa.', SCHOOL, {
      warm: ['Say it first', 'Say "dha ge na ti, na ka dhi na" slowly with an even clap.'],
      main: ['Two drums', 'Sit with the back straight. The small drum is the dayan, the bass drum is the bayan.', 'Play "na" on the dayan and "ge" on the bayan. Both together make "dha".', 'Ti: the middle fingers flat on the black spot of the small drum. Ka: a flat hand on the bass drum, no ring. Dhi: an open ringing stroke together with ge.', 'Play the eight beats slowly while saying them. Follow the hand positions of your own teacher.'],
      practise: ['Keep the round', 'Play four rounds without a gap. The first "dha" always lands on beat one.'],
      close: ['Speak and rest', 'Say the theka once more with only the hands clapping. Cover the drums.'],
      easier: 'Play only "na" and "ge" while the coach speaks the rest.', harder: 'Say the bols at double speed, then play them.',
    }, ['tabla', 'a cushion', 'chalk powder'], ['steady beat', 'listening', 'focus']),
    lesson('mu-layers', 'Layers and replies', 'Keep your own part while another part plays around it.', SCHOOL, {
      warm: ['Hold the pulse', 'One person taps the pulse on the table. Others talk about their day. Did the pulse stay?'],
      main: ['Two parts', 'Part one repeats two notes, sa and pa or C and G, one for each pair of beats.', 'Part two plays a short tune of its own above it. The coach can take either part.', 'Swap parts without stopping the pulse.'],
      practise: ['Call and reply', 'Part two plays four beats, part one replies with four beats. Keep the low notes going in your head.'],
      close: ['Fade', 'Drop out one at a time until only the pulse is left.'],
      easier: 'Part one only taps.', harder: 'Reply with the same rhythm but new notes.',
    }, ['any two instruments, or one instrument and claps'], ['steady beat', 'listening', 'working with others'], ['beginner', 'intermediate']),
    lesson('mu-play-out', 'Play for others', 'Bring one short piece from this month to a small audience.', SCHOOL, {
      warm: ['Walk on, sit down', 'Practise coming in, sitting well and taking one easy breath before the first sound.'],
      main: ['Choose and polish', 'Pick what you know best: the number tune on the keys, the E minor strum, four rounds of keherwa, or your three-note pattern on any other instrument.', 'Play it four times without stopping while the coach hums or claps.', 'Decide on a clear ending: a long last note, a ringing chord or a final dha.'],
      practise: ['Small concert', 'Count four aloud and play for the family or the class. If you slip, stay with the beat and go on.'],
      close: ['Bow and breathe', 'Let the last sound fade, then bow. Say what you want to play next month.'],
      easier: 'Play along with the coach.', harder: 'Play two short pieces with no pause between them.',
    }, ['the child’s instrument', 'chairs for two or three listeners'], ['confidence', 'steady beat', 'focus']),
    lesson('mu-raga-mood', 'Listen to a raga', 'Hear how a raga goes up, comes down and creates a mood.', SCHOOL, {
      warm: ['Drone and breath', 'Sit with the drone and listen to three slow breaths.'],
      main: ['Up, down, home', 'The coach sings or plays one raga they know well, up and down. An easy one is Bhupali, called Mohanam in Carnatic music: sa re ga pa dha sa, then sa dha pa ga re sa.', 'Raise a hand when a new note appears. Point down when the tune comes home to sa.', 'Listen again. What time of day or weather does it bring to mind?'],
      practise: ['Three-note replies', 'Answer the coach’s phrase with three notes from the same raga.'],
      close: ['One word', 'Say one word for the mood. Different words are welcome.'],
      easier: 'Trace the tune in the air.', harder: 'Listen to two ragas and say which notes changed.',
    }, ['a drone', 'an instrument or the coach’s voice'], ['listening', 'pitch awareness', 'focus'], ['beginner', 'intermediate']),
  ],
  activities: [
    activity('mu-a-echo', 'Rhythm echo', 5, 'Listen and copy a short clapped rhythm.', ['Children sit in a circle.'], ['Coach claps a short pattern.', 'Children clap it back together, then one at a time.'], 'Use two-beat patterns with even claps.', 'Add a rest or a quick double clap.', A),
    activity('mu-a-statues', 'Musical statues', 5, 'Listen for when the music stops.', ['The coach plays a beat on a drum or keyboard.'], ['Move only while you hear the beat: sway, march or tap.', 'When it stops, freeze and stay still for three counts, breathing easily.', 'Listen: is the next beat fast or slow? Move to match.'], 'Stop the music slowly.', 'Freeze in a shape that shows loud or soft.', ['3-5', '6-8']),
    activity('mu-a-name-beat', 'Name rhythms', 5, 'Turn words into rhythm.', ['A list of the children\'s first names.'], ['Say a name and clap its parts: A-nan-ya, three claps.', 'Everyone claps it back twice.', 'Put two names side by side and keep the pattern going like a train.'], 'Start with short names.', 'Join two names into one longer pattern.', A),
    activity('mu-a-high-low', 'Up the ladder', 5, 'Hear high and low notes.', ['A keyboard, harmonium or the coach\'s voice.'], ['Listen to two notes. Which one is higher?', 'Step up an imagined ladder for higher and down for lower.', 'Shut your eyes and show it with one hand instead.'], 'Use notes that are far apart.', 'Use notes that are close together.', A),
    activity('mu-a-shaker', 'Shaker conductor', 5, 'Follow a leader for loud and soft.', ['One shaker each: a closed bottle with rice, its cap taped shut by the coach. Never louder than people talking.'], ['Agree on the signs: hand up for fuller, hand low for softer, fist for stop.', 'Play a steady beat and watch the conductor.', 'Change the conductor after a minute.'], 'The coach conducts.', 'Add signals for fast and slow.', A, ['shakers']),
    activity('mu-a-guess', 'Guess the sound', 5, 'Careful listening.', ['A few household objects that make sounds.'], ['Look at each thing and hear it once.', 'Close your eyes. The coach plays one.', 'Name it and say how the sound was made: tapped, shaken or crumpled.'], 'Show the objects first.', 'Play two sounds at once.', A, ['spoons, a bell, paper']),
    activity('mu-a-beat-walk', 'Beat walk', 5, 'Move in time with a steady beat.', ['Clear space in the room.'], ['Stand still and listen to four beats first.', 'Walk so that each foot lands on a beat.', 'When the drum changes speed, change with it. When it stops, stop.'], 'Keep one steady speed.', 'Clap on every second step.', A),
    activity('mu-a-question', 'Question and answer', 10, 'Make up a short musical reply.', ['An instrument or clapping hands.'], ['The coach plays or claps a short phrase that sounds unfinished.', 'Wait one beat, then answer with a phrase of the same length.', 'Do four in a row, like a conversation, and let the last answer sound like the end.'], 'Answer with the same pattern.', 'Answer with a pattern that ends on a long note.', OLDER),
    activity('mu-a-draw-sound', 'Draw the music', 10, 'Show what is heard as lines and shapes.', ['Paper and crayons for each child.'], ['Listen once with your eyes shut.', 'Listen again and let the crayon move with the tune: up, down, wiggly or still.', 'Follow your line with a finger while the coach plays it once more.'], 'Draw only up or down.', 'Use colour to show loud and soft.', A, ['paper', 'crayons']),
    activity('mu-a-finger', 'Finger warm-up', 5, 'Loose, ready fingers.', ['The child\'s instrument or a tabletop.'], ['Rest the hand on the table, round and loose.', 'Tap thumb to little finger, one at a time, saying 1 2 3 4 5. Then back.', 'Do it a little faster. If the wrist gets tight, slow down again.'], 'Tap only two fingers.', 'Tap a pattern that skips a finger.', OLDER),
    activity('mu-a-count-in', 'Count me in', 5, 'Start together after a count.', ['Shakers or claps.'], ['Listen to the count: one, two, three, four.', 'Everyone plays on the next "one" and stops after four beats.', 'Let a child count in at the speed they like.'], 'Count slowly and clearly.', 'Count only the first two beats aloud.', A),
    activity('mu-a-story-sounds', 'Sound story', 10, 'Use sounds to tell a story.', ['A short story the coach makes up.'], ['Invent one sound for each person in the story: a drum for the giant, a shaker for the mouse.', 'When the coach says a name, only that sound plays.', 'Play the whole story again without any words. Can you still follow it?'], 'Use only two sounds.', 'Children plan their own sound story in pairs.', A, ['shakers', 'a small drum']),
    activity('mu-a-bottle', 'Water glass tune', 15, 'Hear how water changes pitch.', ['Five strong steel tumblers or glasses set on a cloth by the coach, and a spoon. The coach pours and stays close.'], ['Tap an empty one, then one with a little water. Which is higher? The empty one: more water makes a lower sound.', 'Set five from high to low.', 'Play a short tune and write it as numbers.'], 'Use three tumblers.', 'Match the sound to notes on a keyboard.', SCHOOL, ['tumblers', 'a spoon'], true),
    activity('mu-a-loop', 'Layer by layer', 10, 'Build a piece from repeating parts.', ['Any instruments, claps or voices.'], ['One part keeps a beat.', 'Add a second short pattern that fits in the gaps, then a third.', 'Take the parts away one at a time.', 'With only the coach, one plays the beat and one plays the pattern.'], 'Use two parts.', 'Change one part without telling anyone. Who hears it?', SCHOOL),
    activity('mu-a-chord-mood', 'Bright or shady', 5, 'Hear the colour of two chords.', ['A keyboard or guitar.'], ['Play a major chord, then a minor one.', 'Stand tall for bright, curl in for shady.', 'Say what each reminds you of.'], 'Play each one three times.', 'Hear four chords in a row and write B or S for each.', SCHOOL),
    activity('mu-a-practice-plan', 'Ten-minute practice', 10, 'Practise with a plan.', ['A card and a watch.'], ['Two minutes: warm up. Five minutes: one hard bar, slowly. Three minutes: something you enjoy.', 'Write down what changed.'], 'Practise for five minutes with the coach.', 'Choose tomorrow’s hard bar now.', SCHOOL),
    activity('mu-a-slow-master', 'Slow it down', 5, 'Fix a difficult spot.', ['One short passage that keeps slipping.'], ['Play only that spot, half as fast.', 'Play it correctly three times, then add the note before and the note after.', 'Bring back the speed little by little.'], 'Clap the rhythm first.', 'Play it with your eyes shut.', SCHOOL),
    activity('mu-a-instrument-guess', 'Which instrument?', 5, 'Tell instruments apart by ear.', ['Sounds the coach can play, or short recordings the coach may use.'], ['Listen without looking: is it blown, plucked, bowed or struck?', 'Name it, or describe it: thin, round, buzzing.'], 'Choose between two pictures.', 'Name two instruments that play together.', MIDDLE),
    activity('mu-a-tala-clap', 'Clap and wave', 5, 'Feel a cycle of beats.', ['Sit so that everyone sees the hands.'], ['Count eight: this is keherwa. Clap on one, wave on five.', 'For Carnatic classes keep Adi tala: clap, little finger, ring finger, middle finger, clap, wave, clap, wave.', 'Say a rhyme over it and arrive on beat one together.'], 'Tap every beat.', 'Keep teental, sixteen beats: clap on 1, 5 and 13, wave on 9.', SCHOOL),
    activity('mu-a-compose', 'Tune from a name', 10, 'Compose with a simple rule.', ['A keyboard, any instrument or the voice. Paper.'], ['Give each letter group a note: a to e is one, f to j two, k to o three, p to t four, u to z five.', 'Turn a word into notes and play it.', 'Change the rhythm until you like it.'], 'Use a three-letter word.', 'Add a second line that answers the first.', SCHOOL),
  ],
  roadmaps: [
    { id: 'mu-month-1', title: 'Musical foundations', ageBands: ['6-8', '9-12'], weeks: [
      { theme: 'Feeling the beat', templateIds: ['mu-listen-rhythm', 'mu-loud-soft'] },
      { theme: 'Hearing high and low', templateIds: ['mu-high-low', 'mu-sing-together'] },
      { theme: 'First notes and voices', templateIds: ['mu-first-notes', 'mu-listen-rhythm'] },
      { theme: 'Making music together', templateIds: ['mu-make-music'] }] },
    { id: 'mu-month-3', title: 'Little music makers', ageBands: ['3-5'], weeks: [
      { theme: 'Hello, beat', templateIds: ['mu-listen-rhythm'] }, { theme: 'Loud and soft', templateIds: ['mu-loud-soft'] },
      { theme: 'High and low', templateIds: ['mu-high-low', 'mu-sing-together'] }, { theme: 'Our little piece', templateIds: ['mu-make-music'] }] },
    { id: 'mu-month-2', title: 'My instrument and me', ageBands: ['13+'], levels: ['beginner', 'intermediate'], weeks: [
      { theme: 'Read a rhythm', templateIds: ['mu-read-rhythm'] }, { theme: 'First notes on your instrument', templateIds: ['mu-first-notes'] },
      { theme: 'Layers and replies', templateIds: ['mu-layers', 'mu-raga-mood'] }, { theme: 'Practise and play for others', templateIds: ['mu-play-out'] }] },
    { id: 'mu-month-4', title: 'Keys, first month', ageBands: SCHOOL, weeks: [
      { theme: 'Find home on the keys', templateIds: ['mu-keys'] }, { theme: 'Read a rhythm', templateIds: ['mu-read-rhythm'] },
      { theme: 'Two hands take turns', templateIds: ['mu-keys', 'mu-layers'] }, { theme: 'Play for others', templateIds: ['mu-play-out'] }] },
    { id: 'mu-month-5', title: 'Guitar, first month', ageBands: SCHOOL, weeks: [
      { theme: 'Hold and pluck', templateIds: ['mu-guitar'] }, { theme: 'Read a rhythm', templateIds: ['mu-read-rhythm'] },
      { theme: 'One chord, steady strum', templateIds: ['mu-guitar', 'mu-layers'] }, { theme: 'Play for others', templateIds: ['mu-play-out'] }] },
    { id: 'mu-month-6', title: 'Tabla, first month', ageBands: SCHOOL, weeks: [
      { theme: 'Say the bols', templateIds: ['mu-tabla'] }, { theme: 'Read a rhythm', templateIds: ['mu-read-rhythm'] },
      { theme: 'Keep keherwa', templateIds: ['mu-tabla', 'mu-layers'] }, { theme: 'Play for others', templateIds: ['mu-play-out'] }] },
  ],
  observationDimensions: ['steady beat', 'listening', 'pitch awareness', 'confidence', 'working with others', 'focus'],
  faqDefaults: { learn: 'Rhythm, listening, singing and first notes on an instrument, progressing at each child\'s own pace.', bring: 'Their instrument if they have one, a notebook and a water bottle.' },
  opportunities: {
    weekend: ['Weekend rhythm and listening workshop', 'Parent-child music circle'], oneToOne: 'Individual instrument or voice session',
    short: ['Two-week holiday music camp', 'Four-week rhythm programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer music camp' }, { months: [10, 11], idea: 'Festive music circle' }],
    advanced: 'Intermediate instrument programme', onlineAllowed: true, complementary: ['Dance and rhythm', 'Storytelling'],
  },
  welcomeKit: { bring: ['Their instrument if they have one', 'A notebook', 'Water bottle'], howClassesRun: 'Every class starts with a listening or voice warm-up, practises rhythm and notes together, and ends with a calm close.' },
  review: { reviewer: 'AI-drafted, content rules applied; pending qualified music-teacher review', date: '2026-12-14', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    'steady beat': ['Keeps the beat to the end', 'Starts together with others', 'Next: count quietly while playing'],
    listening: ['Notices small changes', 'Waits and listens before playing', 'Next: listen for the last note'],
    'pitch awareness': ['Hears high and low', 'Finds the starting note', 'Next: hum the note before you play it'],
    confidence: ['Plays alone in front of others', 'Goes on after a slip', 'Next: play the ending a little stronger'],
    'working with others': ['Leaves space for others', 'Follows the leader', 'Next: look up at the group'],
    focus: ['Stays with a hard bar', 'Practises slowly', 'Next: repeat only the tricky part'],
  },
  parentQuestions: [
    { q: 'Which instrument should my child begin with?', a: 'One they like the sound of and can hold comfortably. Ask the coach before you buy anything. Borrowing one for a few weeks is a good start.' },
    { q: 'Do we need our own instrument at once?', a: 'Rhythm and listening can start without one. For regular practice an instrument at home helps; borrowing is fine.' },
    { q: 'How long should practice be?', a: 'Ten minutes on most days is a good start. Short and regular is easier to keep up than long and rare.' },
    { q: 'My child does not want to practise. What can we do?', a: 'Let them play something they enjoy first, then one small hard part. Tell the coach, who can change the piece.' },
  ],
  tips: [
    ['Say it, clap it, play it', 'A rhythm that has been spoken is much easier to play.'],
    ['One hard bar', 'Send one small spot home for practice, not the whole piece.'],
    ['Tune before class', 'Tune the instruments early so that the first sound is a good one.'],
  ],
  growthIdeas: [
    ['Home concert', 'Learners play one short piece each for families, sitting on the floor.'],
    ['Try an instrument day', 'A morning to hold and hear different instruments.'],
    ['Small group band', 'A small band meets to make one piece together each month.'],
  ],
  specialisationsOf: {
    'carnatic music': ['mu-raga-mood', 'mu-a-tala-clap'], 'hindustani music': ['mu-raga-mood', 'mu-a-tala-clap'], piano: ['mu-month-4', 'mu-keys', 'mu-a-chord-mood', 'mu-a-finger'],
    guitar: ['mu-month-5', 'mu-guitar', 'mu-a-chord-mood'], tabla: ['mu-month-6', 'mu-tabla', 'mu-a-tala-clap'], 'western vocals': ['mu-sing-together'],
  },
};
export const music = course('mu', base, extras);
