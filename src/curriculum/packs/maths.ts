// Maths pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Hands-on, low-pressure number play with
// everyday objects; no named textbooks or worksheets; small objects only with supervision for the youngest children.
import type { AgeBand } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A: AgeBand[] = ['3-5', '6-8', '9-12'];
const OLDER: AgeBand[] = ['6-8', '9-12'];

export const maths: AnyPack = {
  ...PACK_MANIFESTS.maths, version: 1,
  theme: { accent: 'gold', mood: ['Curious', 'Gold', 'Playful'] },
  avatarProps: ['counting-beads', 'shapes', 'ruler', 'dice'],
  copy: {
    headlines: [['Small numbers.', 'Big ideas.'], ['Count it, see it.', 'Think it through.'], ['One step at a time.', 'A world of patterns.']],
    roadmapTitle: 'A month of discovery awaits.', monthTheme: 'discovery',
  },
  sessionTemplates: [
    template({ id: 'ma-visual-number', title: 'Visual number concepts', objective: 'See numbers as groups of objects, dots and pictures.', ageBands: A,
      stages: [stage('warmup', 'Quick look', 1, 'Show a small group of dots for a moment; children say how many without counting one by one.'),
        stage('main', 'Build the number', 3, 'Children build a number with beads, then show the same number as two smaller groups.', 'Coach asks how they saw it.'),
        stage('explore', 'Ten frame fill', 2, 'Fill a ten frame with counters and say how many more make ten.'),
        stage('close', 'Show and tell', 1, 'Each child shows one way they made a number.')],
      materials: ['counters or beads', 'dot cards', 'ten frames drawn on paper'], observe: ['number sense', 'reasoning', 'confidence'] }),
    template({ id: 'ma-patterns', title: 'Pattern hunters', objective: 'Spot, copy and continue repeating and growing patterns.', ageBands: A,
      stages: [stage('warmup', 'Clap a pattern', 1, 'Clap-clap-tap patterns; children copy and continue.'),
        stage('main', 'Bead patterns', 3, 'Make colour patterns with beads or blocks and ask what comes next. The coach counts the beads back in.'),
        stage('explore', 'Make your own', 2, 'Children make a pattern for a partner to continue.'),
        stage('close', 'Pattern spotting', 1, 'Find a pattern in the room and describe it.')],
      materials: ['beads or blocks', 'coloured paper'], observe: ['pattern spotting', 'reasoning', 'explaining thinking'] }),
    template({ id: 'ma-shapes', title: 'Shapes all around', objective: 'Name, sort and describe flat and solid shapes.', ageBands: A,
      stages: [stage('warmup', 'Shape hunt', 1, 'Find something round, something with corners and something flat in the room.'),
        stage('main', 'Sort and describe', 3, 'Sort paper shapes by sides and corners; children say why each belongs.'),
        stage('explore', 'Shape picture', 2, 'Make a picture using only triangles, squares and circles.'),
        stage('close', 'Mystery shape', 1, 'Coach describes a shape; children guess it.')],
      materials: ['paper shapes', 'household boxes and tins', 'glue'], observe: ['shape awareness', 'vocabulary', 'reasoning'] }),
    template({ id: 'ma-add-take', title: 'Adding and taking away', objective: 'Act out adding and taking away with objects and simple stories.', ageBands: A,
      stages: [stage('warmup', 'Finger count', 1, 'Show numbers on fingers; add one more, take one away.'),
        stage('main', 'Story sums', 3, 'Coach tells a short story with objects; children act it out and say the total.'),
        stage('explore', 'Make a story', 2, 'Children make their own adding or taking-away story for a partner.'),
        stage('close', 'Number talk', 1, 'Each child shares one way they worked out an answer.')],
      materials: ['counters', 'small toys', 'paper'], observe: ['calculation', 'explaining thinking', 'number sense'] }),
    template({ id: 'ma-measure', title: 'Measure it', objective: 'Compare and measure length and weight using hands, strings and simple tools.', ageBands: OLDER,
      stages: [stage('warmup', 'Longer or shorter', 1, 'Compare two pencils, two books and two shoes.'),
        stage('main', 'Hand spans', 3, 'Measure a table with hand spans, then with a ruler, and compare.'),
        stage('explore', 'Heavier or lighter', 2, 'Hold two objects and guess, then check with a simple balance.'),
        stage('close', 'Measure report', 1, 'Children tell one thing they measured and how.')],
      materials: ['ruler', 'string', 'a simple balance or a hanger with bags'], observe: ['estimation', 'reasoning', 'care with tools'] }),
    template({ id: 'ma-mental', title: 'Mental maths games', objective: 'Work out simple sums in the head using known facts.', ageBands: OLDER, levels: ['beginner', 'intermediate'],
      stages: [stage('warmup', 'Doubles', 1, 'Coach says a small number; children say its double.'),
        stage('main', 'Make ten', 3, 'Find pairs that make ten, then use them to add bigger numbers.'),
        stage('explore', 'Dice sums', 2, 'Roll two dice and add them in the head; partners check with counters.'),
        stage('close', 'Strategy share', 1, 'Each child shares one trick they used.')],
      materials: ['dice', 'counters', 'paper'], observe: ['calculation', 'explaining thinking', 'focus'] }),
  ],
  activities: [
    activity('ma-a-detective', 'Number detective', 10, 'Find clues to work out a mystery number.', ['Think of a number and write three clues on cards.'], ['Read one clue at a time, such as "it is more than five" or "it is even".', 'Children narrow down the number and explain their thinking.'], 'Use numbers up to ten and two clues.', 'Use bigger numbers and clues about tens and ones.', A, ['clue cards']),
    activity('ma-a-quick-dots', 'Quick dots', 5, 'Recognise small groups without counting.', ['Dot cards with up to six dots.'], ['Show a card for a moment; children say how many.'], 'Show the card longer.', 'Use cards with two groups of dots and say the total.', A, ['dot cards']),
    activity('ma-a-shop', 'Pretend shop', 15, 'Use numbers in buying and change.', ['Price a few items with small amounts.', 'Paper coins.'], ['Children take turns as shopkeeper and buyer, paying and giving change.'], 'Prices only in whole small amounts; no change.', 'Buy two items and work out change.', OLDER, ['paper coins', 'household items']),
    activity('ma-a-pattern-next', 'What comes next', 5, 'Continue a pattern.', ['Beads or blocks in two or three colours.'], ['Coach starts a pattern; children add the next three pieces.'], 'Use a two-colour pattern.', 'Use a growing pattern.', A, ['beads or blocks']),
    activity('ma-a-shape-feel', 'Feely bag shapes', 5, 'Describe shapes by touch.', ['Put a few solid shapes in a cloth bag.'], ['A child feels one shape and describes it; others guess.'], 'Use only two very different shapes.', 'Name the number of faces or corners.', A, ['cloth bag', 'solid shapes']),
    activity('ma-a-number-line', 'Number line jumps', 10, 'Add and take away on a number line.', ['Draw a number line on paper or the floor with chalk.'], ['Children jump a token forward to add and back to take away.'], 'Jump in ones only.', 'Jump in twos or fives.', A, ['chalk or paper', 'a token']),
    activity('ma-a-estimate', 'Guess the jar', 5, 'Estimate and check.', ['A clear jar with some beans or beads.'], ['Children guess how many, then count in groups of five or ten to check.'], 'Use fewer beans.', 'Explain how they made their guess.', OLDER, ['clear jar', 'beans or beads']),
    activity('ma-a-sort', 'Sorting party', 5, 'Sort objects by a rule.', ['A mix of buttons, lids or blocks. The coach watches and counts them back in.'], ['Children sort by colour, size or shape, then say the rule.'], 'Coach gives the rule.', 'A partner guesses the hidden sorting rule.', A, ['buttons, lids or blocks']),
    activity('ma-a-double', 'Double trouble', 5, 'Practise doubles and halves.', ['Counters.'], ['Make a small group, then make the same again; say the double.'], 'Doubles up to five.', 'Halve even numbers back again.', A, ['counters']),
    activity('ma-a-measure-hunt', 'Measure hunt', 10, 'Compare lengths around the room.', ['A piece of string per child.'], ['Find three things longer and three things shorter than the string.'], 'Find just one of each.', 'Order all six things from shortest to longest.', OLDER, ['string']),
    activity('ma-a-fraction-roti', 'Fair shares', 10, 'Share equally into halves and quarters.', ['Paper circles.'], ['Fold and cut a paper circle into equal parts for two or four people.'], 'Share into halves only.', 'Compare a half with two quarters.', OLDER, ['paper circles', 'scissors']),
    activity('ma-a-clock', 'Paper clock', 10, 'Read the hour on a clock.', ['A paper plate clock with movable hands.'], ['Coach says a daily event; children set the hour hand.'], 'Use only o\'clock times.', 'Add half past.', OLDER, ['paper plate', 'paper fastener']),
  ],
  roadmaps: [
    { id: 'ma-month-1', title: 'Mathematical discovery', ageBands: A, weeks: [
      { theme: 'Seeing numbers', templateIds: ['ma-visual-number', 'ma-patterns'] },
      { theme: 'Shapes and patterns', templateIds: ['ma-shapes', 'ma-patterns'] },
      { theme: 'Adding and taking away', templateIds: ['ma-add-take', 'ma-visual-number'] },
      { theme: 'Measure and think', templateIds: ['ma-measure', 'ma-mental', 'ma-shapes'] }] },
  ],
  observationDimensions: ['number sense', 'reasoning', 'pattern spotting', 'explaining thinking', 'calculation', 'confidence'],
  faqDefaults: { learn: 'Number sense, patterns, shapes, measuring and mental calculation through hands-on play, at each child\'s own pace.', bring: 'A notebook, a pencil and an eraser.' },
  opportunities: {
    weekend: ['Weekend maths games workshop', 'Parent-child number play session'], oneToOne: 'Individual maths session',
    short: ['Two-week holiday maths games camp', 'Four-week mental maths programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer maths puzzle camp' }, { months: [12, 1], idea: 'Winter holiday number games' }],
    advanced: 'Problem-solving and puzzles programme', onlineAllowed: true, complementary: ['Chess', 'Handwriting'],
  },
  welcomeKit: { bring: ['Notebook', 'Pencil and eraser', 'Water bottle'], howClassesRun: 'Every class starts with a quick number warm-up, explores an idea with objects and pictures, and ends with children sharing how they thought.' },
  review: { reviewer: 'AI-drafted, content rules applied; pending qualified maths-teacher review', date: '2026-12-14', safetyChecked: true },
};
