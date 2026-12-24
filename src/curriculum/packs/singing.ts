// Singing course v1. AI-drafted 23 Dec 2026, content review pending with a voice teacher (not separately approved).
// Comfortable pitch, short turns and water. Traditional exercises and the coach's own tunes; no named songs or recordings.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { ALL, CHILD, course, lesson, MIDDLE, OLDER, SCHOOL, YOUNG, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.singing, version: 3,
  theme: { accent: 'rose', mood: ['Melodic', 'Rose', 'Joyful'] },
  avatarProps: ['star', 'book'],
  copy: {
    headlines: [['Breathe in.', 'Let it sing.'], ['One note.', 'Then a melody.'], ['Small voices.', 'Beautiful songs.']],
    roadmapTitle: 'A month of melody awaits.', monthTheme: 'melody',
  },
  sessionTemplates: [
    lesson('sn-find-voice', 'Find your singing voice', 'Feel the difference between speaking, shouting and singing.', YOUNG, {
      warm: ['Wake up', 'Stretch like a cat, yawn and sigh from high to low.'],
      main: ['Four voices', 'Say "good morning" in a whisper, a speaking voice, a calling voice and a singing voice.', 'Slide like a bird from low to high and back.', 'Hold one easy note together: "ooo". Stop before it feels tired.'],
      practise: ['Animal song', 'Sing a two-note tune the coach makes up, as a mouse, then as an elephant. Big does not mean shouting.'],
      close: ['Humming home', 'Hum the last note while you sit down. Sip water.'],
      easier: 'Echo single sounds.', harder: 'Sing a line alone on two notes.',
    }, ['drinking water', 'open floor space'], ['tune', 'confidence', 'listening']),
    lesson('sn-breath', 'Breath that lasts', 'Breathe low and let the air out slowly to hold a phrase.', SCHOOL, {
      warm: ['Shoulders stay down', 'Lift the shoulders, drop them, and keep them there. Hands on the lower ribs.'],
      main: ['Low breath', 'Breathe in through the nose for three counts and feel the ribs widen.', 'Let the air out on "sss" for six counts, then eight. Stop if you feel dizzy and breathe normally.', 'Sing "ma" on one easy note for the same count.'],
      practise: ['Mark the breaths', 'Take a line of a song. Mark where the sentence allows a breath and sing it that way.'],
      close: ['Long and easy', 'Sing the line once more. Was the last word as clear as the first?'],
      easier: 'Lie on a mat with a light book on the tummy and watch it rise.', harder: 'Sing two short phrases in one breath, without pushing.',
    }, ['a watch', 'words of a short song', 'water', 'a mat and a light book'], ['breath', 'posture', 'focus']),
    lesson('sn-sargam', 'सा रे ग म: first swaras', 'Sing the seven swaras up and down, steady with a drone.', SCHOOL, {
      warm: ['Meet your sa', 'Listen to a tanpura or harmonium drone. Hum until your sa melts into it.'],
      main: ['Climb and return', 'Sing sa re ga ma pa dha ni sa slowly, going up, then come down.', 'Use a pitch that suits the child. For many children sa near middle C, or one or two notes higher, is easy.', 'If the upper sa is shouted, go lower. If the lower sa growls, go higher.', 'Hold each swara for two beats. Listen before the next one.'],
      practise: ['Hand steps', 'Raise a hand a little for each swara. Then the coach shows a step and learners sing it.'],
      close: ['Rest on sa', 'Sit with the drone and sing sa three times, softer each time.'],
      easier: 'Sing only sa re ga and back.', harder: 'Jump from sa to pa and back, in tune.',
    }, ['a harmonium, a tanpura or a drone sound', 'mats'], ['tune', 'listening', 'posture']),
    lesson('sn-alankar', 'Patterns: alankar', 'Sing swara patterns evenly at two speeds.', SCHOOL, {
      warm: ['Clap the three', 'Clap an even count of three and say sa on each beat.'],
      main: ['Three at a time', 'Learn: sa re ga, re ga ma, ga ma pa, ma pa dha, pa dha ni, dha ni sa.', 'Come down the same way: sa ni dha, ni dha pa, and so on.', 'Keep every swara the same length, one group to each count of three.'],
      practise: ['Double it', 'Sing once at an easy speed, then twice as fast while the clap stays the same.'],
      close: ['Aa instead', 'Sing the first pattern on "aa" and keep the swaras clear.'],
      easier: 'Sing pairs: sa re, re ga, ga ma.', harder: 'Sing it over a count of four and hold the third swara for two beats.',
    }, ['drone or harmonium', 'notebook'], ['tune', 'rhythm', 'memory'], ['beginner', 'intermediate']),
    lesson('sn-carnatic-start', 'First Carnatic lessons', 'Sing the first basic exercise while keeping Adi tala with the hand.', SCHOOL, {
      warm: ['Tune to sa', 'Listen to the sruti and settle on sa, pa and the higher sa.'],
      main: ['Hand and voice', 'Learn Adi tala: a clap and three finger counts, then clap, wave, clap, wave. That makes eight.', 'Sing sa ri ga ma pa da ni sa, one swara for each count, then come down.', 'The usual first raga for this is Mayamalavagowla. Listen to its swaras carefully with the coach.'],
      practise: ['Second speed', 'Sing two swaras for each count. The hand does not go any faster.'],
      close: ['Tala only', 'Keep the tala silently for two rounds and end together.'],
      easier: 'Keep the tala while the coach sings.', harder: 'Sing it in "aa" with the tala.',
    }, ['sruti box or drone', 'mats'], ['rhythm', 'tune', 'memory'], ['beginner', 'intermediate']),
    lesson('sn-listen-echo', 'Listen, then sing', 'Match a note and echo short tunes accurately.', CHILD, {
      warm: ['Silent ears', 'Close your eyes and count the sounds you hear.'],
      main: ['Copy the tune', 'Sing a tune of three notes on "la". Pause, let them hear it inside, then they sing.', 'Change one note. Can they hear which one?', 'Move the starting note if it is too low or too high for the child.'],
      practise: ['Singing questions', 'Sing "Where is your shoe?" The learner sings an answer on any notes.'],
      close: ['Note to keep', 'Hum the last note, stay silent for five counts and hum it again. Is it the same?'],
      easier: 'Use two notes and hand signs.', harder: 'Echo five notes with a jump.',
    }, ['a keyboard, harmonium or the coach’s voice'], ['listening', 'tune', 'memory']),
    lesson('sn-words-feeling', 'Words with feeling', 'Sing words clearly and show what they mean.', SCHOOL, {
      warm: ['Chew the words', 'Say the words of a song with a big, slow mouth, then lightly.'],
      main: ['Say, whisper, sing', 'Read the words aloud like a poem. What are they about?', 'Whisper them clearly, then sing. Keep the ends of words.', 'Choose one line to sing softly and one to let grow.'],
      practise: ['Two moods', 'Sing the same line as good news, then as a goodbye. Change the voice, not the tune.'],
      close: ['Which word?', 'A listener names the word that touched them most.'],
      easier: 'Add one action for each line.', harder: 'Sing with eyes and face only, hands still.',
    }, ['words of a traditional or self-made song'], ['expression', 'clear words', 'confidence']),
    lesson('sn-beat-tala', 'Keep the tala', 'Sing in time with a repeating count.', SCHOOL, {
      warm: ['Walk the beat', 'Walk on the spot to a steady beat and clap on the first of every four.'],
      main: ['Six and eight', 'Feel dadra in six: ONE two three FOUR five six. Feel keherwa in eight: ONE two three four FIVE six seven eight.', 'Sing a simple line over each. Which one swings? Most people feel dadra swing, like a cradle.', 'Find the first beat, the sam, and land on it together.'],
      practise: ['Drop out', 'Keep the count silently for one round and come back in on the first beat.'],
      close: ['Tap and hum', 'Tap softly and hum the tune until it fades.'],
      easier: 'Tap the knee on every beat while the coach sings.', harder: 'Try teental in sixteen: clap on 1, 5 and 13, wave on 9.',
    }, ['a tabla, a drum or a tabletop', 'a simple song line'], ['rhythm', 'listening', 'memory'], ['beginner', 'intermediate']),
    lesson('sn-action-songs', 'Songs with actions', 'Join a short song with movement and remember its order.', YOUNG, {
      warm: ['Finger friends', 'Make a clear, dry space first, two big steps between children, with nothing to bump into.', 'Wiggle each finger and give each a tiny sung hello.'],
      main: ['Add a line at a time', 'Teach a four-line song. One to use: "Rain is tapping on my hand, / rain is tapping on the land, / little frog, jump up and play, / rain has come to us today."', 'Sing lines one and three on sa sa re re ga ga re, and lines two and four on ga ga re re sa sa sa. Sing a line, they echo it.', 'Give each line one action.', 'Put the four lines together.'],
      practise: ['Silent line', 'Leave out one line and only do its action. Sing the rest.'],
      close: ['Lullaby end', 'Sing it once more, very slowly and softly.'],
      easier: 'Do the actions while others sing.', harder: 'Change a word in each line, such as the animal.',
    }, ['open floor space', 'the four lines of the song on a card for the coach'], ['memory', 'listening', 'joining in']),
    lesson('sn-together', 'Sing in two parts', 'Hold your own line while someone sings another.', OLDER, {
      warm: ['One note, many vowels', 'Sing a long note and change slowly from "oo" to "aa" to "ee". Match the voices.'],
      main: ['Drone and tune', 'The coach holds sa on "oo". The learner sings sa re ga re sa above it. Change over.', 'Try a round, but only with a tune made for it, such as the old French round "Frère Jacques". The second part begins when the first starts its second line.', 'Go on to the round only when both parts stay steady. Listen for the other part instead of singing louder.'],
      practise: ['Echo and answer', 'Arrange a song: who begins, who answers, where everyone joins.'],
      close: ['Blend check', 'Sing the last line so that no single voice stands out.'],
      easier: 'The coach holds the second part.', harder: 'Add a harmony a third above for one line.',
    }, ['a drone or keyboard', 'a simple tune'], ['listening', 'tune', 'rhythm'], ['beginner', 'intermediate']),
    lesson('sn-care-voice', 'Look after your voice', 'Warm up, rest and choose a key that suits you, also when the voice is changing.', OLDER, {
      warm: ['Lip bubbles', 'Blow air through loose lips and slide up and down on it.'],
      main: ['Comfort range', 'Find your lowest and highest easy notes with the coach and write them down. Stop before it strains.', 'Sing one song in three keys and choose the best one.', 'Talk about voices that crack or drop in the teen years: it is normal. Sing lower and lighter for a while.'],
      practise: ['My warm-up card', 'Write a five-minute routine: stretch, breath, hum, slide, easy pattern.'],
      close: ['Quiet two minutes', 'Sit without speaking and drink water. A sore or hoarse voice needs rest, not practice.'],
      easier: 'Follow the coach’s routine with pictures.', harder: 'Explain why you chose your key.',
    }, ['keyboard or harmonium', 'water', 'a card and pen'], ['posture', 'breath', 'listening'], ['beginner', 'intermediate']),
    lesson('sn-little-concert', 'A little concert', 'Prepare and share a song from beginning to end.', ALL, {
      warm: ['Stand like a tree', 'Feet steady, knees soft, shoulders low, eyes up.'],
      main: ['Practise in parts', 'Sing the start and the end first, then the trickiest line, then the whole song.', 'Practise walking in, waiting for the note and bowing.', 'Plan what to do if you forget: hum and join at the next line.'],
      practise: ['Perform', 'Sing for the group or for family. Alone, in twos or all together are equally good.'],
      close: ['Claps and one word', 'The listeners offer one word each about the song.'],
      easier: 'Sing with the coach beside you.', harder: 'Introduce the song in two sentences.',
    }, ['a song learnt this month', 'space for a small audience'], ['confidence', 'memory', 'expression']),
  ],
  activities: [
    activity('sn-a-siren', 'Soft siren', 5, 'Slide through high and low without strain.', ['No materials.'], ['Slide on "ng" from low to high and back, as softly as a far-off siren.', 'Draw the slide in the air with a finger.'], 'Slide only a little way up.', 'Stop anywhere on the way and hold the note.', ALL),
    activity('sn-a-feather', 'Keep the feather up', 5, 'Feel a steady flow of air.', ['A light tissue or a small feather for each child.'], ['Blow gently to keep it in the air for as long as one easy breath lasts. Three turns are enough. Sit down if you feel dizzy.', 'Rest, then sing "oo" with the same gentle air.'], 'Blow it across a table.', 'Make the breath last eight counts.', CHILD),
    activity('sn-a-hot-cold', 'Louder means closer', 5, 'Sing louder and softer on purpose.', ['Hide a soft toy.'], ['One learner searches while the others sing one easy line.', 'Sing softer when they are far away and fuller when they are near. No shouting.'], 'Clap instead of singing.', 'Get faster and slower instead of louder and softer.', CHILD),
    activity('sn-a-name-tune', 'Sing your name', 5, 'Use the singing voice alone for a moment.', ['Sit in a circle or face to face.'], ['Sing your name on any two or three notes.', 'Everyone sings it back in the same way.'], 'Everyone sings it together first.', 'Sing your name and what you ate today.', YOUNG),
    activity('sn-a-swara-steps', 'Swara steps', 10, 'Move with the swaras.', ['Draw five steps on the floor with chalk: sa re ga ma pa.'], ['Step up as you sing, then step back down.', 'The coach sings a swara and learners stand on it.'], 'Use three steps.', 'Skip a step and sing the jump.', MIDDLE),
    activity('sn-a-missing', 'The missing swara', 5, 'Hear what has been left out.', ['A harmonium or the coach’s voice.'], ['Sing sa re ga ma pa. Then sing it with one left out.', 'Learners name and sing the missing one.'], 'Leave out the last one.', 'Use all seven swaras and leave out two.', SCHOOL),
    activity('sn-a-bhupali', 'Five-swara garden', 10, 'Make small tunes from five swaras.', ['A drone. The swaras sa re ga pa dha, as in raga Bhupali.'], ['Sing the five swaras up and down.', 'The coach sings a short phrase and learners answer with their own.', 'End every phrase on sa or pa.'], 'Use sa re ga only.', 'Sing three phrases that belong together.', SCHOOL),
    activity('sn-a-sustain', 'Pass the note', 5, 'Hold a steady note and take over smoothly.', ['A drone or keyboard.'], ['One voice holds sa. The next joins softly before the first stops.', 'Keep the note going for a full minute.', 'Playing with only the coach works too: take turns.'], 'Hum it.', 'Change the vowel at each handover.', SCHOOL),
    activity('sn-a-lyrics-gap', 'Forgotten word', 5, 'Remember words through meaning.', ['Song words on a chart and small paper covers.'], ['Sing the song once. Cover three words.', 'Sing again and fill them in. Cover three more.'], 'Draw a picture in place of each word.', 'Cover a whole line.', SCHOOL),
    activity('sn-a-copy-cat', 'Same tune, new sound', 5, 'Keep a tune while changing the syllable.', ['A tune everyone knows from class.'], ['Sing it on "la", then "moo", then "ding".', 'Which sound felt the easiest? Which was the clearest?'], 'Use only "la" and "moo".', 'Change the sound on every line.', CHILD),
    activity('sn-a-straw', 'Hum through a straw', 5, 'Warm up gently.', ['Everyone has their own clean straw.'], ['Hum through the straw on one note and feel the lips tickle.', 'Slide up and down three times.', 'Take the straw away and hum with the same easy feeling.'], 'Hum with closed lips.', 'Hum a whole tune through the straw.', SCHOOL),
    activity('sn-a-story-song', 'Turn a story into a song', 15, 'Make a tune for simple words.', ['A tiny story in four lines.'], ['Say each line in rhythm and clap it.', 'Try a tune for line one. Use it again for line three.', 'Find an ending that sounds finished. Sing it all.'], 'Use one tune for all four lines.', 'Write a chorus that comes back.', SCHOOL),
    activity('sn-a-beat-hand', 'Beat in one hand', 5, 'Feel beat and rhythm together.', ['A song line everyone knows.'], ['Tap the steady beat on one knee.', 'With the other hand tap the rhythm of the words.', 'Sing while tapping the beat only.'], 'One side taps the beat, the coach taps the words.', 'Swap hands without stopping.', OLDER),
    activity('sn-a-vowels', 'Shape the vowels', 5, 'Open the mouth for a clear sound.', ['A small mirror.'], ['Look in the mirror and sing aa, ee, oo, ay, oh on one note.', 'Keep the jaw loose. Two fingers fit between the teeth on "aa".', 'Sing a word that uses each vowel.'], 'Do aa and oo.', 'Keep the tone the same as the vowels change.', SCHOOL),
    activity('sn-a-conductor', 'Follow my hands', 5, 'Watch and respond together.', ['One easy song line.'], ['Agree on signs: start, stop, softer, slower.', 'A learner leads the group or the coach through the line.'], 'Use only start and stop.', 'Add a sign that holds one note.', ALL),
    activity('sn-a-drone-match', 'Melt into the drone', 5, 'Match pitch carefully.', ['A tanpura, sruti box or one held key.'], ['Listen for three breaths. Hum very softly.', 'If you hear a wobble, slide slightly until it goes smooth.', 'Open the hum into "aa".'], 'Feel the harmonium or box buzzing with a hand.', 'Match pa while others hold sa.', SCHOOL),
    activity('sn-a-animal-choir', 'Animal choir', 5, 'Come in at the right moment.', ['Animal cards.'], ['Give each child an animal sound on one note.', 'The coach points and that animal sings. Point to two together.', 'Make a short piece with a start and an end.'], 'Everyone sings the same animal.', 'A child arranges the cards and conducts.', YOUNG),
    activity('sn-a-lullaby', 'Rock the baby', 5, 'Sing softly and smoothly.', ['A doll or a rolled towel.'], ['Hum a slow tune while rocking.', 'Add words such as "so ja" or "sleep, sleep".', 'Get softer until only breath is left.'], 'Rock while the coach sings.', 'Keep it soft even on the highest note.', YOUNG),
    activity('sn-a-slow-gaps', 'Sing it in slow motion', 10, 'Clean up a tricky line.', ['One hard line from your song.'], ['Sing it at half speed on "noo".', 'Stop on the note that slips and hear it with the drone.', 'Put the words back, then the speed.'], 'Sing only three notes of it.', 'Sing it backwards, note by note, then forwards.', OLDER),
    activity('sn-a-listen-notes', 'Listener’s notes', 10, 'Listen to a singer with care.', ['A short live song by the coach, or a recording the coach may use.'], ['First time, only listen. Second time, note one thing about words, one about breath and one about feeling.', 'Try one of those things in your own song.'], 'Draw how the voice moves.', 'Compare two ways of singing the same line.', OLDER),
    activity('sn-a-warm-circle', 'Five-minute warm-up', 5, 'Get body and voice ready.', ['Stand with space around you.'], ['Roll the shoulders and turn the head slowly from side to side.', 'Blow through loose lips, hum, then sing five easy notes up and down on "ma".', 'Sip some water.'], 'Do only the hum and the lips.', 'A learner leads the whole warm-up.', ALL),
  ],
  roadmaps: [
    { id: 'sn-month-1', title: 'My singing voice', ageBands: YOUNG, weeks: [
      { theme: 'Find your voice', templateIds: ['sn-find-voice'] }, { theme: 'Listen, then sing', templateIds: ['sn-listen-echo'] },
      { theme: 'Songs with actions', templateIds: ['sn-action-songs'] }, { theme: 'A little concert', templateIds: ['sn-little-concert'] }] },
    { id: 'sn-month-2', title: 'Swaras and songs', ageBands: MIDDLE, weeks: [
      { theme: 'Breath and first swaras', templateIds: ['sn-breath', 'sn-sargam'] }, { theme: 'Patterns and tala', templateIds: ['sn-alankar', 'sn-beat-tala'] },
      { theme: 'Words with feeling', templateIds: ['sn-words-feeling', 'sn-listen-echo'] }, { theme: 'A little concert', templateIds: ['sn-little-concert'] }] },
    { id: 'sn-month-3', title: 'A voice of my own', ageBands: OLDER, weeks: [
      { theme: 'Care and comfort range', templateIds: ['sn-care-voice', 'sn-breath'] }, { theme: 'Patterns and tala', templateIds: ['sn-alankar', 'sn-beat-tala'] },
      { theme: 'Words with feeling', templateIds: ['sn-words-feeling'] }, { theme: 'Share a song', templateIds: ['sn-little-concert'] }] },
    { id: 'sn-month-4', title: 'A Carnatic beginning', ageBands: OLDER, weeks: [
      { theme: 'Care and comfort range', templateIds: ['sn-care-voice', 'sn-breath'] }, { theme: 'First Carnatic lessons', templateIds: ['sn-carnatic-start'] },
      { theme: 'Words with feeling', templateIds: ['sn-words-feeling'] }, { theme: 'Share a song', templateIds: ['sn-little-concert'] }] },
    { id: 'sn-month-5', title: 'Sing in parts', ageBands: OLDER, weeks: [
      { theme: 'Care and comfort range', templateIds: ['sn-care-voice', 'sn-breath'] }, { theme: 'Two parts, one song', templateIds: ['sn-together'] },
      { theme: 'Words with feeling', templateIds: ['sn-words-feeling'] }, { theme: 'Share a song', templateIds: ['sn-little-concert'] }] },
  ],
  observationDimensions: ['tune', 'rhythm', 'breath', 'listening', 'expression', 'confidence'],
  faqDefaults: { learn: 'Breathing, singing in tune, swaras and tala, clear words and feeling, and sharing a song.', bring: 'A water bottle and a small notebook for song words.' },
  opportunities: {
    weekend: ['Family singing evening', 'Rhythm and tala workshop'], oneToOne: 'One-to-one voice guidance',
    short: ['Two-week first swaras course', 'Four-week song and performance course'],
    seasonal: [{ months: [4, 5], idea: 'Summer singing camp' }, { months: [9, 10, 11], idea: 'Festival group singing' }],
    advanced: 'Two-part singing and performance', onlineAllowed: true, complementary: ['Music', 'Dance'],
  },
  welcomeKit: { bring: ['A water bottle', 'A notebook for song words'], howClassesRun: 'Each class warms up the body and voice, works on one skill, uses it in a song, and ends softly with a sip of water.' },
  review: { reviewer: 'AI-drafted; pending voice-teacher review', date: '2026-12-23', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    tune: ['Matches the note after listening', 'Stays on the note to the end', 'Next: listen to the drone before starting'],
    rhythm: ['Comes in on the first beat', 'Keeps the count while singing', 'Next: do not rush the last line'],
    breath: ['Breathes low, shoulders still', 'Holds a full phrase', 'Next: breathe before the phrase, not in the middle'],
    listening: ['Hears when a note changes', 'Blends with others', 'Next: sing a little softer to hear more'],
    expression: ['Shows what the words mean', 'Uses soft and full sound', 'Next: tell the story with the eyes'],
    confidence: ['Sings a line alone', 'Carries on after a slip', 'Next: look up while singing'],
  },
  parentQuestions: [
    { q: 'My child cannot hold a tune yet. Can they join?', a: 'Yes. Singing in tune grows with listening and practice. We start with short echoes in a comfortable pitch.' },
    { q: 'Do we need a harmonium or keyboard?', a: 'No. A free drone sound on a phone is enough for practice at home.' },
    { q: 'Should my child practise with a cold or a sore throat?', a: 'No. Rest and water come first. If hoarseness goes on for more than two weeks, see a doctor.' },
    { q: 'Which style do you teach?', a: 'We begin with breath, tune and rhythm, which every style needs. Ask the coach about the style they teach after that.' },
    { q: 'How long should practice be?', a: 'Five to ten minutes on most days, with a warm-up first. Stop when the voice feels tired.' },
  ],
  tips: [
    ['Start in their key', 'If a child growls or squeaks, move the sa. The child is rarely the problem.', 'first steady'],
    ['Water within reach', 'A sip between songs keeps the throat easy.', 'new first steady'],
    ['Teach by ear first', 'Give the words on paper only after the tune has settled.', 'first steady'],
    ['Pick songs with a small range', 'Five or six notes suit new voices. Sing each song through once yourself.', 'new'],
    ['Test the room with your voice', 'Sing one line from the back. A fan or a road outside may ask for another corner.', 'new'],
    ['A song list for each group', 'Write the song and its starting note, so that you begin the next class at once.', 'growing'],
    ['Rest your own voice', 'Let the group hum or clap the first song while you only listen, then sing with them.', 'growing'],
  ],
  homeTasks: [
    ['3-5 6-8 9-12 13+', 'tune', 'Hum a tune from class while you tidy up.'],
    ['3-5 6-8 9-12 13+', 'rhythm', 'Clap the beat while you sing one verse.'],
    ['3-5 6-8 9-12 13+', 'breath', 'Breathe in slowly through the nose, then sing a soft "la".'],
    ['3-5 6-8', 'expression, breath', 'Sing a toy to sleep, very softly.'],
    ['3-5 6-8', 'listening, tune', 'Hear a song and show high and low with your hand.'],
    ['3-5 6-8 9-12 13+', 'confidence', 'Sing one song for someone at home.'],
    ['6-8 9-12 13+', 'expression', 'Sing a line as if happy, then as if sad.'],
    ['6-8 9-12 13+', 'listening', 'Hear a line twice, then sing it back.'],
    ['9-12 13+', 'rhythm', 'Say the words of a verse on the beat before you sing.'],
    ['9-12 13+', 'tune', 'Sing a note, rest, then find the same note again.'],
    ['9-12 13+', 'breath', 'Mark the places to breathe in one verse.'],
  ],
  growthIdeas: [
    ['Living-room concert', 'A short evening where each learner sings one song for families.'],
    ['Festival group song', 'Prepare one traditional song together in the weeks before a festival.'],
    ['Grown-ups may join', 'A beginners’ hour for parents who always wanted to sing.'],
  ],
  specialisationsOf: {
    'hindustani vocal': ['sn-month-3', 'sn-alankar', 'sn-beat-tala', 'sn-a-bhupali', 'sn-a-missing'],
    'carnatic vocal': ['sn-month-4', 'sn-carnatic-start', 'sn-a-drone-match'],
    'western vocals': ['sn-month-5', 'sn-together', 'sn-a-vowels', 'sn-a-siren'],
    'song and performance': ['sn-a-story-song', 'sn-a-lyrics-gap'],
  },
};
export const singing = course('sn', base, extras);
