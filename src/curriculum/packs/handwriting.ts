// Handwriting pack v1 (non-physical). AI-drafted 14 Dec 2026, not separately approved. Builds from grip and patterns to
// letters and joined writing, step by step; no named schemes or workbooks.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { course, lesson, withVersions, type CourseExtras, OLDER, SCHOOL as BIG, YOUNG } from './lesson';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const SCHOOL = ['6-8', '9-12'] as ('6-8' | '9-12')[];

const base: AnyPack = {
  ...PACK_MANIFESTS.handwriting, version: 2,
  theme: { accent: 'sky', mood: ['Neat', 'Sky', 'Patient'] },
  avatarProps: ['pencil', 'ruled-notebook', 'eraser', 'slate'],
  copy: {
    headlines: [['Steady hands.', 'Clear letters.'], ['One stroke at a time.', 'Writing with care.'], ['Small loops.', 'Proud pages.']],
    roadmapTitle: 'A month of writing practice awaits.', monthTheme: 'writing',
  },
  sessionTemplates: [...withVersions([
    template({ id: 'hw-letter-formation', title: 'Letter formation', objective: 'Form a small group of letters with the right starting point and direction.', ageBands: A,
      stages: [stage('warmup', 'Finger warm-up', 1, 'Open and close the hands, wiggle the fingers, then trace big letters in the air.'),
        stage('main', 'Start and direction', 3, 'Teach one family a class. Round letters: c a d g o q. Start near one o’clock, go back and round.', 'Down letters: l i t u j y. Start at the top, straight down. Bridge letters: r n m h b p. Down, back up, over.', 'Then slanting letters v w x z k, and e, s and f on their own. Show the letter and say the movement.', 'Ages 3 to 5: write it large in the air, in rava and once with a crayon on plain paper. Ages 6 up: three times on four-line paper, saying the movement.'),
        stage('explore', 'Letter hunt', 2, 'Find the letters of the day in a short printed sentence and circle them.'),
        stage('close', 'Best letter', 1, 'Each child chooses their neatest letter and puts a small star beside it.')],
      materials: ['four-line paper', 'pencils and erasers', 'crayons, plain paper and a tray of rava for ages 3 to 5'], observe: ['letter formation', 'pencil grip', 'focus'] }),
    template({ id: 'hw-grip-posture', title: 'Grip and posture', objective: 'Sit well and hold the pencil in a comfortable, relaxed grip.', ageBands: A,
      stages: [stage('warmup', 'Body check', 1, 'Feet flat, back straight, the other hand holding the page.', 'Right-handed: tilt the top of the page a little to the left. Left-handed: a little to the right, pencil held a little higher, hand below the line.'),
        stage('main', 'Pinch and hold', 3, 'Thumb and first finger pinch the pencil, the middle finger supports it below. Tuck a crumpled tissue under the last two fingers.', 'Draw slow lines and circles with a relaxed hand.'),
        stage('explore', 'Pressure game', 2, 'Draw a line very lightly, then a little darker, and talk about which felt comfortable.'),
        stage('close', 'Shake and share', 1, 'Shake out the hands and show one smooth line.')],
      materials: ['pencils', 'tissues', 'plain paper'], observe: ['pencil grip', 'posture', 'pressure control'] }),
    template({ id: 'hw-patterns', title: 'Patterns before letters', objective: 'Practise the lines and curves that letters are made of.', ageBands: ['3-5', '6-8'],
      stages: [stage('warmup', 'Air patterns', 1, 'Draw waves, loops and zigzags in the air with the whole arm.'),
        stage('main', 'Pattern rows', 3, 'Fill rows with waves, bridges, loops and zigzags, left to right.'),
        stage('explore', 'Pattern picture', 2, 'Use the patterns to decorate a simple outline of a fish or a kite.'),
        stage('close', 'Pattern parade', 1, 'Children show their favourite pattern row.')],
      materials: ['pattern sheets', 'crayons', 'pencils'], observe: ['line control', 'left-to-right flow', 'patience'] }),
    template({ id: 'hw-spacing-size', title: 'Size and spacing', objective: 'Keep letters an even size and leave a finger space between words.', ageBands: SCHOOL,
      stages: [stage('warmup', 'Line check', 1, 'Name the lines on the page: top, middle, base, and below.'),
        stage('main', 'Tall, small and tail letters', 3, 'Small letters a c e i m n o r s u v w x z sit between the two middle lines. Tall letters b d f h k l t go up. Tail letters g j p q y reach down. Write a row of each.', 'Copy a short sentence using a finger space between words.'),
        stage('explore', 'Spot the space', 2, 'Look at a sentence with no spaces and rewrite it with spaces.'),
        stage('close', 'Self-check', 1, 'Children tick the words where size and spacing look even.')],
      materials: ['four-line or ruled paper', 'pencils'], observe: ['letter size', 'spacing', 'self-checking'] }),
    template({ id: 'hw-joining', title: 'Joining letters', objective: 'Join two and three letters smoothly with simple strokes.', ageBands: SCHOOL, levels: ['intermediate'],
      stages: [stage('warmup', 'Loop warm-up', 1, 'A row of joined loops and waves on four-line paper.'),
        stage('main', 'Common joins', 3, 'Low joins: from the base line swing up to the next letter: in, an, ll. High joins: from the top of o, r, v and w go straight across: on, we.', 'Practise two low pairs and one high pair, saying "up" or "across".', 'Coach watches where the pencil lifts and where it flows.'),
        stage('explore', 'Join a word', 2, 'Write three short words using the joins from today.'),
        stage('close', 'Read it back', 1, 'Read the joined words aloud and pick the smoothest one.')],
      materials: ['four-line paper', 'pencils'], observe: ['flow', 'letter formation', 'patience'] }),
    template({ id: 'hw-copy-compose', title: 'Copy and compose', objective: 'Copy a short sentence neatly, then write one of their own.', ageBands: SCHOOL,
      stages: [stage('warmup', 'Quick patterns', 1, 'One row of waves and one of loops to loosen the hand.'),
        stage('main', 'Neat copying', 3, 'Copy a short sentence from the board, looking at whole words, not single letters.'),
        stage('explore', 'My own sentence', 2, 'Write one sentence about their day, using today\'s neat habits.'),
        stage('close', 'Share and check', 1, 'Read the sentence aloud and check spacing and full stops.')],
      materials: ['ruled notebook', 'pencils', 'a small whiteboard or chart'], observe: ['legibility', 'spacing', 'confidence'] }),
  ], {
    'hw-letter-formation': ['Trace two letters before writing them.', 'Write the letters with eyes shut, then compare.'],
    'hw-grip-posture': ['Use a short, thick pencil or crayon.', 'Keep the same relaxed hold for a full line of writing.'],
    'hw-patterns': ['Draw large patterns with a crayon.', 'Fit the patterns between two narrow lines.'],
    'hw-spacing-size': ['Copy three words, using a finger as the spacer.', 'Copy a paragraph and keep every gap even.'],
    'hw-joining': ['Join two letters only.', 'Join a whole line without lifting inside a word.'],
    'hw-copy-compose': ['Copy one short line.', 'Write three sentences that belong together.'],
  }),
    lesson('hw-print-words', 'From letters to words', 'Print short words with every letter sitting on the line.', YOUNG, {
      warm: ['Sky, grass, ground', 'Stand tall for h, crouch a little for a, reach down for g.'],
      main: ['Houses for letters', 'Draw a tall, a small and a basement house. Which house does each letter need?', 'Ages 3 to 5: say the word, trace it with a finger, then write only its first letter, large, with a crayon on plain paper.', 'Ages 6 and up: write "dog", "hen" and "sun" slowly. Say where each letter begins.', 'Leave a thin gap between letters, like friends who sit close.'],
      practise: ['Label the room', 'Ages 3 to 5: the coach writes the labels; the child goes over the first letter with a crayon and sticks them up.', 'Ages 6 and up: write labels for a door, a bag and a cup and stick them up.'],
      close: ['Line check', 'Run a finger along the base line. Is any letter floating?'],
      easier: 'Trace the word, then write its first letter alone.', harder: 'Write a three-word label.',
    }, ['wide ruled paper', 'thick pencil', 'crayons and plain paper', 'paper slips and tape'], ['letter size', 'letter formation']),
    lesson('hw-numbers', 'Numbers and neat sums', 'Write numbers clearly and line them up in columns.', BIG, {
      warm: ['Number shapes', 'Draw 2, 3, 5 and 8 large in the air. Where does each begin?'],
      main: ['One number, one box', 'On squared paper write 0 to 9, one in each box.', 'Watch the pairs that get mixed up: 1 and 7, 6 and 0, 3 and 5.', 'Copy a sum with ones under ones and tens under tens.'],
      practise: ['Mend the messy sum', 'Rewrite a sum that is badly lined up. Does the answer change?'],
      close: ['Can you read mine?', 'Read out numbers written by someone else, or by you last week.'],
      easier: 'Practise the three numbers that are hardest to read.', harder: 'Write dates, prices and decimals in columns.',
    }, ['squared paper', 'pencil', 'ruler'], ['spacing', 'letter size', 'focus']),
    lesson('hw-fast-clear', 'Fast and still clear', 'Find a writing speed that keeps words readable.', OLDER, {
      warm: ['Loosen up', 'Roll the wrists, open and close the hands, write three rows of easy loops.'],
      main: ['Three speeds', 'Copy one sentence slowly, at normal speed and fast. Mark the first word that becomes hard to read.', 'Choose two letters to fix. Often they are a, n, r or t.', 'Practise only those, then write the sentence again at normal speed.'],
      practise: ['Notes that work', 'Listen to a short talk for two minutes and write key words only. Read them back.'],
      close: ['Hand check', 'Does anything hurt? Loosen the grip and shake it out.'],
      easier: 'Work with a shorter sentence and one letter.', harder: 'Write for five minutes without the hand getting tight.',
    }, ['ruled paper', 'a comfortable pen', 'a watch'], ['letter formation', 'focus', 'pencil grip'], ['beginner', 'intermediate']),
    lesson('hw-page-layout', 'A page that reads well', 'Use margins, headings and spacing to make an answer easy to follow.', OLDER, {
      warm: ['Squint at a page', 'Half close your eyes and look at two written pages. Which one invites you to read?'],
      main: ['Set up the page', 'Leave a margin. Write the heading larger or underline it once.', 'Start each new idea on a new line and leave a line between answers.', 'Cross out a mistake with one straight line.'],
      practise: ['Rewrite one answer', 'Take an old answer from a school notebook and lay it out again.'],
      close: ['Reader’s view', 'Ask someone to find a certain fact in it. How long did it take?'],
      easier: 'Use a page with the margin and heading lines already drawn.', harder: 'Lay out an answer with a labelled diagram.',
    }, ['ruled paper', 'pen', 'ruler', 'an old school answer'], ['spacing', 'letter size', 'focus'], ['beginner', 'intermediate']),
    lesson('hw-own-style', 'A style of my own', 'Choose a clear, comfortable style and use it all the way through.', OLDER, {
      warm: ['Sample wall', 'Look at five kinds of everyday handwriting. Which are easy to read, and why?'],
      main: ['Choose and keep', 'Decide: upright or slanted, joined or partly joined, tall or round.', 'Write the alphabet your way and keep it as your guide.', 'Write a paragraph and compare every "a" and every "t" with the guide.'],
      practise: ['Signature play', 'Try four signatures. Pick one that is quick and looks the same each time.'],
      close: ['Two of a kind', 'Write the first line again. Do the two lines match?'],
      easier: 'Decide only between upright and slanted.', harder: 'Use the style for a full page, such as a letter to a friend.',
    }, ['ruled paper', 'pen', 'samples made by the coach'], ['letter formation', 'letter size', 'spacing'], ['intermediate']),
  ],
  activities: [
    activity('hw-a-pattern', 'Pattern play', 5, 'Warm up the hand with flowing patterns.', ['A pattern sheet or plain paper.'], ['Coach draws a pattern (waves, bridges, loops).', 'Children continue the row from left to right without rushing.'], 'Trace over dotted patterns first.', 'Make the pattern smaller to fit between two lines.', A),
    activity('hw-a-air', 'Sky writing', 3, 'Feel the movement of a letter.', ['Space to stand.'], ['Watch the coach write the letter in the air and say its path: "down, up and over".', 'Write it large with a straight arm, then small with one finger.', 'Close your eyes and write it once more.'], 'Coach holds up the letter to copy.', 'Write a short word in the air for a partner to guess.', A),
    activity('hw-a-sand', 'Sand tray letters', 5, 'Form letters with a finger before a pencil.', ['A tray with a thin layer of rava. The coach stays near, and hands are washed after.'], ['Look at the letter card and find its starting point.', 'Draw the letter with one finger, saying its path.', 'Shake the tray gently to clear it and try the next letter.'], 'Trace a letter card placed beside the tray.', 'Write a short word in the tray.', ['3-5', '6-8'], ['a shallow tray', 'rava']),
    activity('hw-a-dough', 'Dough letters', 10, 'Build letter shapes with the hands.', ['Play dough for each child.'], ['Roll the dough into two long snakes.', 'Bend and join them on the table to make the letter.', 'Trace over it with a finger in the direction you would write it.'], 'Lay the dough over a printed letter.', 'Make a short word and read it aloud.', ['3-5', '6-8'], ['play dough']),
    activity('hw-a-grip', 'Pinch and pick', 5, 'Strengthen the pencil-holding fingers.', ['Under six: pom-poms or crumpled paper balls as big as a lemon, too big to fit in a mouth. Older children: dried beans. The coach counts them out and back in.'], ['Hold the last two fingers folded against the palm.', 'Pick up one at a time with the thumb and the next two fingers and carry it to the other bowl.', 'Change hands and see which is steadier.'], 'Use a clothes peg to pick up paper balls.', 'Sort them by colour into two bowls as you go.', ['3-5', '6-8'], ['pom-poms or dried beans', 'two bowls'], true),
    activity('hw-a-rainbow', 'Rainbow letters', 5, 'Repeat a letter shape with care.', ['Colour pencils and paper.'], ['Write one large letter in a light colour, starting at the right place.', 'Go over it in a second and a third colour, without lifting inside a stroke.', 'Write the same letter small beside it.'], 'Start from a dotted letter.', 'Do it with a joined pair of letters.', A),
    activity('hw-a-finger-space', 'Finger space spy', 5, 'Notice the space between words.', ['A short sentence written with and without spaces.'], ['Children find the sentence that is easier to read and say why.', 'They rewrite the hard one with finger spaces.'], 'Use a lolly stick as a spacer.', 'Check a sentence they wrote earlier.', SCHOOL),
    activity('hw-a-tall-small', 'Skyline words', 5, 'See the outline of a word.', ['Five short words the children know, on slips.'], ['Write a word and draw a box round each letter: high for tall letters, low for small ones, hanging down for tails.', 'Copy only the empty boxes on a new slip.', 'Swap slips. Which word fits the skyline?'], 'Match three skylines to three words.', 'Find two words with the same skyline.', SCHOOL),
    activity('hw-a-join-train', 'Joining train', 10, 'Join letters like train carriages.', ['Four-line paper.'], ['Write the first letter and let its tail reach out to the right.', 'Begin the next letter from that tail without lifting.', 'Read the word, then find the join that looks the smoothest.'], 'Join two letters only.', 'Write a whole short word joined.', SCHOOL),
    activity('hw-a-mystery', 'Mystery word', 5, 'Write neatly enough for a partner to read.', ['Small cards.'], ['Think of a word and write it neatly, with nobody looking.', 'Pass the card. Can the reader say it at first sight?', 'If they stop at a letter, write that letter again more clearly.'], 'Write a single letter.', 'Write a short sentence.', SCHOOL),
    activity('hw-a-name', 'My name, my best', 5, 'Write their own name carefully.', ['Name cards for reference.'], ['Look at the name card and say which letters are tall.', 'Write your name three times, slowly, with the letters on the line.', 'Circle the neatest one and say why you chose it.'], 'Trace the name first.', 'Write the full name with a joined style.', A),
    activity('hw-a-slow-fast', 'Slow and steady', 5, 'Notice how speed changes neatness.', ['Ruled paper.'], ['Write a word slowly and count how long it takes.', 'Write it a little faster, then faster still.', 'Mark the last one that is still easy to read. That is today’s speed.'], 'Use a single letter.', 'Find the fastest speed that still looks neat.', BIG),
    activity('hw-a-ladder', 'Stay in the lane', 5, 'Control the pencil between lines.', ['Draw winding double lines on paper, like roads.'], ['Drive the pencil along the road without touching the sides.', 'Make the next road narrower.'], 'Use a wide road and a crayon.', 'Drive it in the other direction too.', YOUNG),
    activity('hw-a-start-dot', 'Find the start', 5, 'Remember where letters begin.', ['Write large letters without any dots.'], ['Put a green dot where the pencil starts and a red dot where it stops.', 'Write the letter from green to red.'], 'The coach adds the green dots.', 'Do it for letters that need two strokes.', YOUNG),
    activity('hw-a-grid', 'Mirror letters', 5, 'Tell b, d, p and q apart.', ['Cards with b and d; add p and q later. Ages 3 to 5 work on b on one day and d on another.'], ['Say how you make each. b: down, up, round. d: round first like c, then up and down.', 'Hide the cards and write the one you hear.', 'Circle them in a short text.'], 'Only b. Trace it with a finger while you say "down, up, round".', 'Write a word for each letter.', YOUNG),
    activity('hw-a-soft-hard', 'Copy paper test', 5, 'Find the right pressure.', ['Two sheets with carbon paper between, or a soft pad under the page.'], ['Write a word as usual and look at the mark below.', 'Write again more lightly. The second sheet should stay faint.', 'Which was easier for the hand?'], 'Draw lines instead of words.', 'Keep the same light touch for a full sentence.', BIG),
    activity('hw-a-thank-you', 'Thank-you note', 10, 'Write for a real reader.', ['Small card and a pen.'], ['Think of someone who helped you.', 'Write a rough line, check the spacing, then write it on the card.', 'Give it to them.'], 'Write the name and "Thank you".', 'Add two lines that say exactly what helped.', BIG),
    activity('hw-a-list', 'Useful list', 5, 'Write short lines that line up.', ['Any paper.'], ['Write a real list: things for tomorrow’s bag.', 'Start each line at the same place and leave a tick box.', 'Use the list and tick it.'], 'Write three things.', 'Sort the list into two columns with headings.', BIG),
    activity('hw-a-dictation', 'Listen and write', 10, 'Keep letters clear while listening.', ['Three sentences the coach has written.'], ['Listen to the whole sentence, say it back, then write it.', 'Check with a finger under each word.', 'Fix one word for neatness.'], 'Use short phrases.', 'Listen only once.', BIG),
    activity('hw-a-title', 'Headings that help', 5, 'Make a heading stand out without decoration.', ['An old page of notes.'], ['Try three headings: larger, underlined, in capitals.', 'Choose one kind and use it on the whole page.'], 'Underline with a ruler.', 'Add smaller side headings.', OLDER),
  ],
  roadmaps: [
    { id: 'hw-month-1', title: 'Writing development', ageBands: SCHOOL, weeks: [
      { theme: 'Grip, posture and patterns', templateIds: ['hw-grip-posture', 'hw-patterns'] },
      { theme: 'Forming letters', templateIds: ['hw-letter-formation'] },
      { theme: 'Size and spacing', templateIds: ['hw-spacing-size', 'hw-letter-formation'] },
      { theme: 'Copy and write my own', templateIds: ['hw-copy-compose', 'hw-letter-formation'] }] },
    { id: 'hw-month-2', title: 'Joined writing steps', ageBands: SCHOOL, levels: ['intermediate'], weeks: [
      { theme: 'Loops and flowing patterns', templateIds: ['hw-patterns', 'hw-grip-posture'] },
      { theme: 'First joins', templateIds: ['hw-joining'] },
      { theme: 'Joined words with even spacing', templateIds: ['hw-joining', 'hw-spacing-size'] },
      { theme: 'Joined sentences', templateIds: ['hw-copy-compose'] }] },
    { id: 'hw-month-3', title: 'Clear at any speed', ageBands: ['13+'], levels: ['beginner', 'intermediate'], weeks: [
      { theme: 'Speed and comfort', templateIds: ['hw-fast-clear'] }, { theme: 'Numbers and neat sums', templateIds: ['hw-numbers'] },
      { theme: 'A page that reads well', templateIds: ['hw-page-layout'] }, { theme: 'A style of my own', templateIds: ['hw-own-style'] }] },
    { id: 'hw-month-4', title: 'First words on the line', ageBands: YOUNG, weeks: [
      { theme: 'Hands ready', templateIds: ['hw-grip-posture', 'hw-patterns'] }, { theme: 'How letters begin', templateIds: ['hw-letter-formation'] },
      { theme: 'From letters to words', templateIds: ['hw-print-words'] }, { theme: 'Write and share', templateIds: ['hw-print-words', 'hw-patterns'] }] },
  ],
  observationDimensions: ['pencil grip', 'letter formation', 'spacing', 'letter size', 'focus'],
  faqDefaults: { learn: 'Comfortable grip, good posture, letter shapes, size, spacing and, when ready, joined writing, step by step.', bring: 'A pencil, an eraser and a four-line English notebook.' },
  opportunities: {
    weekend: ['Weekend handwriting workshop', 'Parent-child pattern and letter session'], oneToOne: 'Individual handwriting session',
    short: ['Two-week holiday handwriting programme', 'Four-week joined writing programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer handwriting programme' }, { months: [10, 11], idea: 'Festive card writing session' }],
    advanced: 'Calligraphy basics course', onlineAllowed: true, complementary: ['Drawing', 'Storytelling and creative writing'],
  },
  welcomeKit: { bring: ['Pencil and eraser', 'Four-line English notebook', 'A sharpener'], howClassesRun: 'Each class starts with a hand warm-up, practises one writing skill slowly, and ends with each child checking their own best work.' },
  review: { reviewer: 'AI-drafted; pending subject-expert review', date: '2026-12-14', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    'pencil grip': ['Holds the pencil lightly', 'The other hand steadies the page', 'Next: relax the thumb'],
    'letter formation': ['Starts letters in the right place', 'Round letters are closed', 'Next: practise a and d'],
    spacing: ['Leaves a clear gap between words', 'Uses the margin', 'Next: use a finger space'],
    'letter size': ['Tall and small letters differ clearly', 'Letters sit on the line', 'Next: keep small letters the same height'],
    focus: ['Works slowly and carefully', 'Checks the page at the end', 'Next: two good lines, then rest'],
  },
  parentQuestions: [
    { q: 'My child holds the pencil in an unusual way. Should we change it?', a: 'If the hand is relaxed and the writing is clear, it may be fine. If it hurts or tires quickly, the coach can show an easier hold.' },
    { q: 'Should left-handed children write differently?', a: 'They tilt the page the other way and hold the pencil a little higher, so that they can see what they write.' },
    { q: 'How much practice is right?', a: 'Five to ten minutes. Two careful lines are worth more than a tired page.' },
    { q: 'My child writes some letters the wrong way round. Is that a worry?', a: 'It is common up to about seven. If it goes on or upsets your child, talk to the school teacher.' },
  ],
  tips: [
    ['Feet on the floor', 'Put a box under short legs. A steady body makes a steady hand.'],
    ['Name the movement', 'Say "down, up and over" while writing n. The words guide the hand.'],
    ['Let them judge', 'Ask the child to circle their own clearest word before you say anything.'],
  ],
  growthIdeas: [
    ['Card writing morning', 'Children write greeting cards for a festival in their neatest hand.'],
    ['Clear notes for teens', 'A short course on speed, layout and note taking.'],
    ['Little hands club', 'Dough, lacing and patterns for children who are not ready for letters.'],
  ],
  specialisationsOf: {
    cursive: ['hw-joining', 'hw-own-style', 'hw-a-join-train'], 'print writing': ['hw-print-words', 'hw-letter-formation', 'hw-a-start-dot'],
  },
};
export const handwriting = course('hw', base, extras);
