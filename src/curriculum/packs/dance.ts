// Dance pack v1 (physical). AI-drafted 14 Dec 2026, not separately approved. Low-risk only: no lifts, no head spins, no jumps
// from height; every session has a warm-up, water breaks and a cool-down, and every move stays within the child's own range.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const OLDER = ['6-8', '9-12'] as ('6-8' | '9-12')[];
const FLOOR = ['open floor space', 'music player'];

export const dance: AnyPack = {
  ...PACK_MANIFESTS.dance, version: 1,
  theme: { accent: 'rose', mood: ['Joyful', 'Rose', 'Expressive'] },
  avatarProps: ['music-note', 'ribbon', 'speaker', 'scarf'],
  copy: {
    headlines: [['Feel the beat.', 'Move your way.'], ['Small steps.', 'Big expression.'], ['Count, move, smile.', 'Dance with confidence.']],
    roadmapTitle: 'A month of rhythm awaits.', monthTheme: 'rhythm',
  },
  sessionTemplates: [
    template({ id: 'da-movement-expression', title: 'Movement and expression', objective: 'Show a feeling through face, arms and steps.', ageBands: A, equipment: [...FLOOR, 'feeling picture cards'],
      stages: [stage('warmup', 'Wake up the body', 1, 'March on the spot, roll shoulders, circle wrists and ankles slowly.', 'Coach checks every child has space around them.'),
        stage('main', 'Feelings in motion', 3, 'Coach calls a feeling (happy, sleepy, brave); children show it with arms and face.', 'Add simple steps that match each feeling.'),
        stage('explore', 'Feeling pairs', 2, 'In pairs, one child shows a feeling and the partner guesses it.', 'Water break before switching roles.'),
        stage('close', 'Cool down and share', 1, 'Slow swaying and deep breaths.', 'Each child names one feeling they enjoyed showing.')],
      materials: ['music player', 'feeling picture cards'], observe: ['expression', 'confidence', 'body control'] }),
    template({ id: 'da-rhythm-counts', title: 'Counting the beat', objective: 'Clap, step and move in time to a steady count of eight.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Clap warm-up', 1, 'Clap and march to a slow beat, then a faster one.'),
        stage('main', 'Eight counts', 3, 'Step forward for four counts and back for four counts.', 'Add a clap on counts four and eight.'),
        stage('explore', 'Echo the beat', 2, 'Coach claps a short pattern; children echo it with their feet.'),
        stage('close', 'Slow beat cool-down', 1, 'Gentle stretches to a slow count, then a water break.')],
      materials: ['music player'], observe: ['rhythm', 'listening', 'coordination'] }),
    template({ id: 'da-space-levels', title: 'High, middle and low', objective: 'Move at different levels and through the room with care.', ageBands: A, equipment: ['open floor space', 'music player', 'cones'],
      stages: [stage('warmup', 'Travel warm-up', 1, 'Walk, tiptoe and side-step around the room, keeping away from others.'),
        stage('main', 'Level changes', 3, 'Reach high on tiptoe, move at middle height, then crouch low and stand slowly.', 'Coach shows each level first.'),
        stage('explore', 'Cone pathway', 2, 'Travel along a cone path, changing level at each cone.'),
        stage('close', 'Stretch and breathe', 1, 'Calm stretches on the floor and three slow breaths.')],
      materials: ['music player', 'cones'], observe: ['spatial awareness', 'body control', 'coordination'] }),
    template({ id: 'da-folk-steps', title: 'Folk steps together', objective: 'Learn simple steps from a traditional circle dance and move as a group.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Circle warm-up', 1, 'Hold hands in a circle; step in, step out, gentle knee bends.'),
        stage('main', 'Step pattern', 3, 'Teach a side-step and clap pattern slowly, then with music.', 'Children copy the coach at their own pace.'),
        stage('explore', 'Circle change', 2, 'Walk the circle one way, clap, then change direction.', 'Water break halfway.'),
        stage('close', 'Calm circle', 1, 'Sit in the circle, stretch arms and legs, breathe slowly.')],
      materials: ['music player'], observe: ['rhythm', 'teamwork', 'listening'] }),
    template({ id: 'da-freestyle-shapes', title: 'Shapes and freestyle', objective: 'Make clear body shapes and link them with free movement.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Shape warm-up', 1, 'Stretch tall, curl small, make a wide star; hold each for three counts.'),
        stage('main', 'Link the shapes', 3, 'Move freely to the music, then freeze in a named shape when the coach calls it.'),
        stage('explore', 'My own shape', 2, 'Each child invents a shape; the group copies it.'),
        stage('close', 'Cool down', 1, 'Slow swaying, shoulder rolls and a water break.')],
      materials: ['music player'], observe: ['creativity', 'body control', 'confidence'] }),
    template({ id: 'da-mini-routine', title: 'Mini routine', objective: 'Put three learnt moves together into a short routine.', ageBands: OLDER, levels: ['beginner', 'intermediate'], equipment: FLOOR,
      stages: [stage('warmup', 'Recap warm-up', 1, 'March, shoulder rolls and the eight-count step from earlier classes.'),
        stage('main', 'Build the routine', 3, 'Link a step pattern, a level change and a freeze shape over four sets of eight counts.', 'Practise slowly before adding music.'),
        stage('explore', 'Show a friend', 2, 'Small groups show each other their routine and say one thing they liked.'),
        stage('close', 'Celebrate and stretch', 1, 'Applause, a water break, then calm stretches.')],
      materials: ['music player'], observe: ['memory for steps', 'rhythm', 'confidence'] }),
  ],
  activities: [
    activity('da-a-rhythm-freeze', 'Rhythm and freeze', 5, 'Move to the beat and stop with control.', ['Clear the floor so every child has space.'], ['Play music; children move to the beat.', 'When the music stops, everyone freezes in a shape and holds for three counts.'], 'Coach claps a warning before stopping.', 'Freeze in a shape the coach names.', A, FLOOR, true),
    activity('da-a-clap-echo', 'Clap echo', 5, 'Listen and copy a short rhythm.', ['Children stand in a circle.'], ['Coach claps a short rhythm.', 'Children clap it back, then stamp it softly.'], 'Use only two or three claps.', 'Add a step on the last beat.', A, ['open floor space'], true),
    activity('da-a-mirror', 'Mirror dance', 5, 'Copy slow movement carefully.', ['Children in pairs facing each other.'], ['One child moves slowly; the partner mirrors.', 'Switch roles after one song.'], 'Coach guides the whole group.', 'Add a level change (high, low).', A, FLOOR, true),
    activity('da-a-scarf', 'Scarf flow', 5, 'Smooth, flowing arm movement.', ['One light scarf per child.'], ['Wave the scarf in circles, waves and figure shapes to slow music.'], 'Hold the scarf with both hands.', 'Match the scarf to a fast and then a slow part.', A, ['open floor space', 'light scarves', 'music player'], true),
    activity('da-a-feeling-walk', 'Feeling walk', 5, 'Show a feeling through the way they walk.', ['Feeling picture cards.'], ['Coach shows a card; children walk the room in that feeling.'], 'Show the feeling with the face only.', 'Change feeling on every eight counts.', A, ['open floor space', 'feeling picture cards'], true),
    activity('da-a-eight-count', 'Eight-count steps', 10, 'Keep steps in time over eight counts.', ['Mark a starting line on the floor.'], ['Step forward four counts and back four counts, counting aloud together.', 'Add a clap on count eight.'], 'Walk the counts slowly without music.', 'Add a turn on the spot over the last two counts.', OLDER, FLOOR, true),
    activity('da-a-statues', 'Dance statues', 5, 'Balance and hold a shape.', ['Clear floor.'], ['Dance freely; on the signal, hold a statue shape on two feet.'], 'Hold the statue for two counts.', 'Hold on one foot for three counts, coach close by.', A, FLOOR, true),
    activity('da-a-levels', 'Up and down', 5, 'Change level smoothly and safely.', ['Clear floor with space between children.'], ['Coach calls high, middle or low; children move at that level.'], 'Only high and low.', 'Change level in slow motion over four counts.', A, FLOOR, true),
    activity('da-a-circle-step', 'Circle side-step', 10, 'Move together as a group.', ['Children stand in a circle.'], ['Side-step around the circle for eight counts, clap twice, then change direction.'], 'Walk the circle without the clap.', 'Add a step into the centre and back.', A, FLOOR, true),
    activity('da-a-copy-chain', 'Copy chain', 10, 'Remember and repeat a short move sequence.', ['Children stand in a line.'], ['The first child makes a move; each child copies it and adds one more.', 'Coach keeps the chain to four moves.'], 'Coach makes every move; children only copy.', 'Do the whole chain in time with music.', OLDER, FLOOR, true),
    activity('da-a-animal-groove', 'Animal groove', 5, 'Move with character and imagination.', ['Picture cards of animals.'], ['Coach shows an animal; children dance the way it might move.'], 'Coach shows the move first.', 'Change animal on every eight counts.', A, ['open floor space', 'music player', 'animal picture cards'], true),
    activity('da-a-slow-fast', 'Slow and fast', 5, 'Change speed to match the music.', ['Choose one slow and one fast piece of music.'], ['Move gently to slow music and with quick small steps to fast music.'], 'Clap the speed instead of moving.', 'Change speed when the coach claps.', A, FLOOR, true),
    activity('da-a-cool-sway', 'Calm sway', 5, 'Bring the heart rate down after dancing.', ['Dim the lights if possible.'], ['Sway slowly side to side, roll shoulders and breathe deeply.', 'Take a water break.'], 'Sit and sway.', 'Add slow arm circles with each breath.', A, FLOOR, true),
  ],
  roadmaps: [
    { id: 'da-month-1', title: 'Rhythm to routine', ageBands: A, weeks: [
      { theme: 'Feel the beat', templateIds: ['da-rhythm-counts', 'da-movement-expression'] },
      { theme: 'Space and levels', templateIds: ['da-space-levels', 'da-freestyle-shapes'] },
      { theme: 'Moving together', templateIds: ['da-folk-steps', 'da-rhythm-counts'] },
      { theme: 'Our mini routine', templateIds: ['da-mini-routine'] }] },
  ],
  observationDimensions: ['rhythm', 'expression', 'body control', 'coordination', 'confidence', 'listening'],
  faqDefaults: { learn: 'Rhythm, expression, body control and simple step patterns, at each child\'s own pace and range, under supervision.', bring: 'Comfortable clothes, a water bottle and bare feet or non-slip socks.' },
  opportunities: {
    weekend: ['Rhythm and movement workshop', 'Parent-child dance session'], oneToOne: 'Individual step practice session',
    short: ['Two-week holiday dance camp', 'Four-week mini routine programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer dance camp' }, { months: [10, 11], idea: 'Festival season folk dance workshop' }],
    advanced: 'Intermediate routines programme', onlineAllowed: false, complementary: ['Music and rhythm', 'Yoga for kids'],
  },
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'Hair tied back, no jewellery'], howClassesRun: 'Every class starts with a warm-up, practises steps under supervision with water breaks, and ends with a cool-down.' },
  review: { reviewer: 'AI-drafted, safety rules applied; pending qualified-coach review', date: '2026-12-14', safetyChecked: true },
};
