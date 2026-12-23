// Handwriting pack v1 (non-physical). AI-drafted 14 Dec 2026, not separately approved. Builds from grip and patterns to
// letters and joined writing, step by step; no named schemes or workbooks.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const SCHOOL = ['6-8', '9-12'] as ('6-8' | '9-12')[];

export const handwriting: AnyPack = {
  ...PACK_MANIFESTS.handwriting, version: 1,
  theme: { accent: 'sky', mood: ['Neat', 'Sky', 'Patient'] },
  avatarProps: ['pencil', 'ruled-notebook', 'eraser', 'slate'],
  copy: {
    headlines: [['Steady hands.', 'Clear letters.'], ['One stroke at a time.', 'Writing with care.'], ['Small loops.', 'Proud pages.']],
    roadmapTitle: 'A month of writing practice awaits.', monthTheme: 'writing',
  },
  sessionTemplates: [
    template({ id: 'hw-letter-formation', title: 'Letter formation', objective: 'Form a small group of letters with the right starting point and direction.', ageBands: A,
      stages: [stage('warmup', 'Finger warm-up', 1, 'Open and close the hands, wiggle the fingers, then trace big letters in the air.'),
        stage('main', 'Start and direction', 3, 'Coach shows where each letter starts and which way the pencil moves.', 'Children write each letter three times on ruled lines, saying the movement aloud.'),
        stage('explore', 'Letter hunt', 2, 'Find the letters of the day in a short printed sentence and circle them.'),
        stage('close', 'Best letter', 1, 'Each child chooses their neatest letter and puts a small star beside it.')],
      materials: ['ruled paper', 'pencils', 'erasers'], observe: ['letter formation', 'pencil grip', 'focus'] }),
    template({ id: 'hw-grip-posture', title: 'Grip and posture', objective: 'Sit well and hold the pencil in a comfortable, relaxed grip.', ageBands: A,
      stages: [stage('warmup', 'Body check', 1, 'Feet flat, back straight, paper slightly tilted, the other hand holding the page.'),
        stage('main', 'Pinch and hold', 3, 'Practise the pencil pinch with a small piece of eraser tucked under the ring and little fingers.', 'Draw slow lines and circles with a relaxed hand.'),
        stage('explore', 'Pressure game', 2, 'Draw a line very lightly, then a little darker, and talk about which felt comfortable.'),
        stage('close', 'Shake and share', 1, 'Shake out the hands and show one smooth line.')],
      materials: ['pencils', 'small erasers', 'plain paper'], observe: ['pencil grip', 'posture', 'pressure control'] }),
    template({ id: 'hw-patterns', title: 'Patterns before letters', objective: 'Practise the lines and curves that letters are made of.', ageBands: ['3-5', '6-8'],
      stages: [stage('warmup', 'Air patterns', 1, 'Draw waves, loops and zigzags in the air with the whole arm.'),
        stage('main', 'Pattern rows', 3, 'Fill rows with waves, bridges, loops and zigzags, left to right.'),
        stage('explore', 'Pattern picture', 2, 'Use the patterns to decorate a simple outline of a fish or a kite.'),
        stage('close', 'Pattern parade', 1, 'Children show their favourite pattern row.')],
      materials: ['pattern sheets', 'crayons', 'pencils'], observe: ['line control', 'left-to-right flow', 'patience'] }),
    template({ id: 'hw-spacing-size', title: 'Size and spacing', objective: 'Keep letters an even size and leave a finger space between words.', ageBands: SCHOOL,
      stages: [stage('warmup', 'Line check', 1, 'Name the lines on the page: top, middle, base, and below.'),
        stage('main', 'Tall, small and tail letters', 3, 'Sort letters into tall, small and tail groups and write a row of each.', 'Copy a short sentence using a finger space between words.'),
        stage('explore', 'Spot the space', 2, 'Look at a sentence with no spaces and rewrite it with spaces.'),
        stage('close', 'Self-check', 1, 'Children tick the words where size and spacing look even.')],
      materials: ['four-line or ruled paper', 'pencils'], observe: ['letter size', 'spacing', 'self-checking'] }),
    template({ id: 'hw-joining', title: 'Joining letters', objective: 'Join two and three letters smoothly with simple strokes.', ageBands: SCHOOL, levels: ['intermediate'],
      stages: [stage('warmup', 'Loop warm-up', 1, 'A row of joined loops and waves on four-line paper.'),
        stage('main', 'Common joins', 3, 'Practise joins like in, an, th and ll, writing each pair slowly.', 'Coach watches where the pencil lifts and where it flows.'),
        stage('explore', 'Join a word', 2, 'Write three short words using the joins from today.'),
        stage('close', 'Read it back', 1, 'Read the joined words aloud and pick the smoothest one.')],
      materials: ['four-line paper', 'pencils'], observe: ['flow', 'letter formation', 'patience'] }),
    template({ id: 'hw-copy-compose', title: 'Copy and compose', objective: 'Copy a short sentence neatly, then write one of their own.', ageBands: SCHOOL,
      stages: [stage('warmup', 'Quick patterns', 1, 'One row of waves and one of loops to loosen the hand.'),
        stage('main', 'Neat copying', 3, 'Copy a short sentence from the board, looking at whole words, not single letters.'),
        stage('explore', 'My own sentence', 2, 'Write one sentence about their day, using today\'s neat habits.'),
        stage('close', 'Share and check', 1, 'Read the sentence aloud and check spacing and full stops.')],
      materials: ['ruled notebook', 'pencils', 'a small whiteboard or chart'], observe: ['legibility', 'spacing', 'confidence'] }),
  ],
  activities: [
    activity('hw-a-pattern', 'Pattern play', 5, 'Warm up the hand with flowing patterns.', ['A pattern sheet or plain paper.'], ['Coach draws a pattern (waves, bridges, loops).', 'Children continue the row from left to right without rushing.'], 'Trace over dotted patterns first.', 'Make the pattern smaller to fit between two lines.', A),
    activity('hw-a-air', 'Sky writing', 3, 'Feel the movement of a letter.', ['Space to stand.'], ['Write a big letter in the air with a straight arm, saying where it starts.'], 'Coach holds up the letter to copy.', 'Write a short word in the air for a partner to guess.', A),
    activity('hw-a-sand', 'Sand tray letters', 5, 'Form letters with a finger before a pencil.', ['A tray with a thin layer of sand, salt or rava.'], ['Children draw a letter with one finger, then shake the tray to clear it.'], 'Trace a letter card placed beside the tray.', 'Write a short word in the tray.', ['3-5', '6-8'], ['a shallow tray', 'sand, salt or rava']),
    activity('hw-a-dough', 'Dough letters', 10, 'Build letter shapes with the hands.', ['Play dough for each child.'], ['Roll dough into snakes and shape them into letters.'], 'Lay the dough over a printed letter.', 'Make a short word and read it aloud.', ['3-5', '6-8'], ['play dough']),
    activity('hw-a-grip', 'Pinch and pick', 5, 'Strengthen the pencil-holding fingers.', ['A bowl of small beads or dried beans and an empty bowl. The coach watches and counts them back in.'], ['Pick up one bead at a time with the thumb and first finger and move it across.'], 'Use bigger objects like buttons.', 'Use tweezers or a peg to pick the beads.', ['3-5', '6-8'], ['beads or dried beans', 'two bowls']),
    activity('hw-a-rainbow', 'Rainbow letters', 5, 'Repeat a letter shape with care.', ['Colour pencils and paper.'], ['Write one big letter, then trace over it in three different colours.'], 'Start from a dotted letter.', 'Do it with a joined pair of letters.', A),
    activity('hw-a-finger-space', 'Finger space spy', 5, 'Notice the space between words.', ['A short sentence written with and without spaces.'], ['Children find the sentence that is easier to read and say why.', 'They rewrite the hard one with finger spaces.'], 'Use a lolly stick as a spacer.', 'Check a sentence they wrote earlier.', SCHOOL),
    activity('hw-a-tall-small', 'Tall, small or tail', 5, 'Sort letters by height.', ['Letter cards and a page with three columns.'], ['Children place each letter card under tall, small or tail.', 'Write one row from each column.'], 'Sort five letters only.', 'Write a word that uses all three kinds.', SCHOOL),
    activity('hw-a-join-train', 'Joining train', 10, 'Join letters like train carriages.', ['Four-line paper.'], ['Write a letter, then join the next without lifting the pencil, like coupling carriages.'], 'Join two letters only.', 'Write a whole short word joined.', SCHOOL),
    activity('hw-a-mystery', 'Mystery word', 5, 'Write neatly enough for a partner to read.', ['Small cards.'], ['Each child writes a secret word neatly; the partner reads it aloud.'], 'Write a single letter.', 'Write a short sentence.', SCHOOL),
    activity('hw-a-name', 'My name, my best', 5, 'Write their own name carefully.', ['Name cards for reference.'], ['Children write their name three times and circle the neatest.'], 'Trace the name first.', 'Write the full name with a joined style.', A),
    activity('hw-a-slow-fast', 'Slow and steady', 5, 'Notice how speed changes neatness.', ['Ruled paper.'], ['Write a word slowly, then a little faster, and compare which is clearer.'], 'Use a single letter.', 'Find the fastest speed that still looks neat.', SCHOOL),
  ],
  roadmaps: [
    { id: 'hw-month-1', title: 'Writing development', ageBands: A, weeks: [
      { theme: 'Grip, posture and patterns', templateIds: ['hw-grip-posture', 'hw-patterns'] },
      { theme: 'Forming letters', templateIds: ['hw-letter-formation'] },
      { theme: 'Size and spacing', templateIds: ['hw-spacing-size', 'hw-letter-formation'] },
      { theme: 'Copy and write my own', templateIds: ['hw-copy-compose', 'hw-letter-formation'] }] },
    { id: 'hw-month-2', title: 'Joined writing steps', ageBands: SCHOOL, levels: ['intermediate'], weeks: [
      { theme: 'Loops and flowing patterns', templateIds: ['hw-patterns', 'hw-grip-posture'] },
      { theme: 'First joins', templateIds: ['hw-joining'] },
      { theme: 'Joined words with even spacing', templateIds: ['hw-joining', 'hw-spacing-size'] },
      { theme: 'Joined sentences', templateIds: ['hw-copy-compose'] }] },
  ],
  observationDimensions: ['pencil grip', 'letter formation', 'spacing', 'letter size', 'focus'],
  faqDefaults: { learn: 'Comfortable grip, good posture, letter shapes, size, spacing and, when ready, joined writing, step by step.', bring: 'A pencil, an eraser and a ruled notebook.' },
  opportunities: {
    weekend: ['Weekend handwriting workshop', 'Parent-child pattern and letter session'], oneToOne: 'Individual handwriting session',
    short: ['Two-week holiday handwriting programme', 'Four-week joined writing programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer handwriting programme' }, { months: [10, 11], idea: 'Festive card writing session' }],
    advanced: 'Calligraphy basics course', onlineAllowed: true, complementary: ['Drawing', 'Storytelling and creative writing'],
  },
  welcomeKit: { bring: ['Pencil and eraser', 'Ruled notebook', 'A sharpener'], howClassesRun: 'Each class starts with a hand warm-up, practises one writing skill slowly, and ends with each child checking their own best work.' },
  review: { reviewer: 'AI-drafted; pending subject-expert review', date: '2026-12-14', safetyChecked: true },
};
