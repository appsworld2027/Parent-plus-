// Music pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Uses only the coach's own or traditional
// unnamed tunes and claps; no named songs or recordings. Gentle voice use: short singing, no straining, water nearby.
import type { AgeBand } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A: AgeBand[] = ['3-5', '6-8', '9-12'];
const OLDER: AgeBand[] = ['6-8', '9-12', '13+'];

export const music: AnyPack = {
  ...PACK_MANIFESTS.music, version: 1,
  theme: { accent: 'sky', mood: ['Elegant', 'Sky', 'Melodic'] },
  avatarProps: ['music-note', 'keyboard', 'drum', 'metronome'],
  copy: {
    headlines: [['Small sounds.', 'Big feelings.'], ['Listen closely.', 'Play with heart.'], ['One beat at a time.', 'A world of music.']],
    roadmapTitle: 'A month of music awaits.', monthTheme: 'rhythm',
  },
  sessionTemplates: [
    template({ id: 'mu-listen-rhythm', title: 'Listening and rhythm', objective: 'Feel a steady beat and copy short rhythm patterns.', ageBands: A,
      stages: [stage('warmup', 'Hello beat', 1, 'Clap and pat knees to a steady beat while saying each child\'s name.'),
        stage('main', 'Echo patterns', 3, 'Coach claps a short pattern; children echo it.', 'Grow from two-beat to four-beat patterns.'),
        stage('explore', 'Body percussion', 2, 'Make a pattern with clap, stamp and click; children add their own sound.'),
        stage('close', 'Quiet listening', 1, 'Eyes closed, children count how many different sounds they can hear in the room.')],
      materials: ['a small drum or a tabletop', 'shakers'], observe: ['steady beat', 'listening', 'focus'] }),
    template({ id: 'mu-high-low', title: 'High and low sounds', objective: 'Hear and show the difference between high and low notes.', ageBands: A,
      stages: [stage('warmup', 'Voice warm-up', 1, 'Gentle humming, a siren sound from low to high, and a big yawn-sigh.'),
        stage('main', 'Up and down', 3, 'Coach plays or sings a high or a low note; children reach up for high and touch knees for low.'),
        stage('explore', 'Draw the tune', 2, 'Children draw a line that goes up and down as the coach plays a short made-up tune.'),
        stage('close', 'Echo goodbye', 1, 'Sing a short goodbye phrase; children echo it softly.')],
      materials: ['keyboard, harmonium or the coach\'s voice', 'paper', 'crayons'], observe: ['pitch awareness', 'listening', 'confidence'] }),
    template({ id: 'mu-loud-soft', title: 'Loud and soft', objective: 'Play and sing with different volumes on purpose.', ageBands: A,
      stages: [stage('warmup', 'Whisper and call', 1, 'Say a short rhyme in a whisper, then in a normal voice.'),
        stage('main', 'Volume signals', 3, 'Coach raises a hand for louder and lowers it for softer while children play shakers.'),
        stage('explore', 'Sound story', 2, 'Children add soft rain and loud thunder sounds to a story the coach tells.'),
        stage('close', 'Softest sound', 1, 'Each child makes the softest sound they can; the group listens.')],
      materials: ['shakers', 'a small drum', 'spoons'], observe: ['dynamics', 'listening', 'self-control'] }),
    template({ id: 'mu-first-notes', title: 'First notes on the instrument', objective: 'Hold or sit at the instrument comfortably and play a few notes cleanly.', ageBands: OLDER,
      stages: [stage('warmup', 'Hands and posture', 1, 'Shoulder rolls, finger wiggles and sitting tall.'),
        stage('main', 'Three-note patterns', 3, 'Coach shows a three-note pattern slowly; children copy it note by note.', 'Coach checks hand shape and posture for each child.'),
        stage('explore', 'Make your own pattern', 2, 'Children arrange the same three notes in a new order and play it.'),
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
      materials: ['shakers', 'a small drum', 'instruments the children have'], observe: ['steady beat', 'creativity', 'working with others'] }),
  ],
  activities: [
    activity('mu-a-echo', 'Rhythm echo', 5, 'Listen and copy a short clapped rhythm.', ['Children sit in a circle.'], ['Coach claps a short pattern.', 'Children clap it back together, then one at a time.'], 'Use two-beat patterns with even claps.', 'Add a rest or a quick double clap.', A),
    activity('mu-a-statues', 'Musical statues', 5, 'Listen for when the music stops.', ['The coach plays a beat on a drum or keyboard.'], ['Children sway to the beat and freeze when it stops.'], 'Stop the music slowly.', 'Freeze in a shape that shows loud or soft.', ['3-5', '6-8']),
    activity('mu-a-name-beat', 'Name rhythms', 5, 'Turn words into rhythm.', ['A list of the children\'s first names.'], ['Clap the syllables of each name; the group repeats.'], 'Start with short names.', 'Join two names into one longer pattern.', A),
    activity('mu-a-high-low', 'Up the ladder', 5, 'Hear high and low notes.', ['A keyboard, harmonium or the coach\'s voice.'], ['Children step up an imagined ladder for a higher note and down for a lower one.'], 'Use notes that are far apart.', 'Use notes that are close together.', A),
    activity('mu-a-shaker', 'Shaker conductor', 5, 'Follow a leader for loud and soft.', ['One shaker per child (a closed bottle with rice works).'], ['A child conducts with hand signals; the group plays louder or softer.'], 'The coach conducts.', 'Add signals for fast and slow.', A, ['shakers']),
    activity('mu-a-guess', 'Guess the sound', 5, 'Careful listening.', ['A few household objects that make sounds.'], ['Children close their eyes and guess which object made the sound.'], 'Show the objects first.', 'Play two sounds at once.', A, ['spoons, a bell, paper']),
    activity('mu-a-beat-walk', 'Beat walk', 5, 'Move in time with a steady beat.', ['Clear space in the room.'], ['Walk to the drum beat; change speed when the beat changes.'], 'Keep one steady speed.', 'Clap on every second step.', A),
    activity('mu-a-question', 'Question and answer', 10, 'Make up a short musical reply.', ['An instrument or clapping hands.'], ['Coach plays a short question phrase; the child plays a different phrase as an answer.'], 'Answer with the same pattern.', 'Answer with a pattern that ends on a long note.', OLDER),
    activity('mu-a-draw-sound', 'Draw the music', 10, 'Show what is heard as lines and shapes.', ['Paper and crayons for each child.'], ['Coach plays a short made-up tune; children draw lines that rise, fall, wiggle or stay still.'], 'Draw only up or down.', 'Use colour to show loud and soft.', A, ['paper', 'crayons']),
    activity('mu-a-finger', 'Finger warm-up', 5, 'Loose, ready fingers.', ['The child\'s instrument or a tabletop.'], ['Tap each finger in turn, slowly, then faster, keeping the wrist relaxed.'], 'Tap only two fingers.', 'Tap a pattern that skips a finger.', OLDER),
    activity('mu-a-count-in', 'Count me in', 5, 'Start together after a count.', ['Shakers or claps.'], ['Coach counts four beats aloud; everyone starts on the next beat.'], 'Count slowly and clearly.', 'Count only the first two beats aloud.', A),
    activity('mu-a-story-sounds', 'Sound story', 10, 'Use sounds to tell a story.', ['A short story the coach makes up.'], ['Children add rain, wind, footsteps or thunder sounds at each part of the story.'], 'Use only two sounds.', 'Children plan their own sound story in pairs.', A, ['shakers', 'a small drum']),
  ],
  roadmaps: [
    { id: 'mu-month-1', title: 'Musical foundations', ageBands: A, weeks: [
      { theme: 'Feeling the beat', templateIds: ['mu-listen-rhythm', 'mu-loud-soft'] },
      { theme: 'Hearing high and low', templateIds: ['mu-high-low', 'mu-sing-together'] },
      { theme: 'First notes and voices', templateIds: ['mu-first-notes', 'mu-listen-rhythm'] },
      { theme: 'Making music together', templateIds: ['mu-make-music'] }] },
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
