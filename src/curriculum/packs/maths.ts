// Maths pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Hands-on, low-pressure number play with
// everyday objects; no named textbooks or worksheets; small objects only with supervision for the youngest children.
import type { AgeBand } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { course, lesson, withVersions, type CourseExtras, MIDDLE, OLDER as SENIOR, SCHOOL } from './lesson';

const A: AgeBand[] = ['3-5', '6-8', '9-12'];
const OLDER: AgeBand[] = ['6-8', '9-12'];

const base: AnyPack = {
  ...PACK_MANIFESTS.maths, version: 2,
  theme: { accent: 'gold', mood: ['Curious', 'Gold', 'Playful'] },
  avatarProps: ['counting-beads', 'shapes', 'ruler', 'dice'],
  copy: {
    headlines: [['Small numbers.', 'Big ideas.'], ['Count it, see it.', 'Think it through.'], ['One step at a time.', 'A world of patterns.']],
    roadmapTitle: 'A month of discovery awaits.', monthTheme: 'discovery',
  },
  sessionTemplates: [...withVersions([
    template({ id: 'ma-visual-number', title: 'Visual number concepts', objective: 'See numbers as groups of objects, dots and pictures.', ageBands: ['3-5', '6-8'],
      stages: [stage('warmup', 'Quick look', 1, 'Show a small group of dots for a moment; children say how many without counting one by one.'),
        stage('main', 'Build the number', 3, 'Children build a number with blocks, then show the same number as two smaller groups.', 'Use blocks or jar lids wider than a palm, nothing smaller. The coach counts them out and back in.', 'Coach asks how they saw it.'),
        stage('explore', 'Ten frame fill', 2, 'Fill a ten frame with paper circles and say how many more make ten.'),
        stage('close', 'Show and tell', 1, 'Each child shows one way they made a number.')],
      materials: ['large blocks or wide jar lids', 'dot cards', 'ten frames drawn on paper'], observe: ['number sense', 'reasoning', 'confidence'] }),
    template({ id: 'ma-patterns', title: 'Pattern hunters', objective: 'Spot, copy and continue repeating and growing patterns.', ageBands: A,
      stages: [stage('warmup', 'Clap a pattern', 1, 'Clap-clap-tap patterns; children copy and continue.'),
        stage('main', 'Bead patterns', 3, 'Make colour patterns with large blocks and ask what comes next. Older children may use beads, which the coach counts out and back in.'),
        stage('explore', 'Make your own', 2, 'Children make a pattern for a partner to continue.'),
        stage('close', 'Pattern spotting', 1, 'Find a pattern in the room and describe it.')],
      materials: ['large blocks; beads only from six years', 'coloured paper'], observe: ['pattern spotting', 'reasoning', 'explaining thinking'] }),
    template({ id: 'ma-shapes', title: 'Shapes all around', objective: 'Name, sort and describe flat and solid shapes.', ageBands: A,
      stages: [stage('warmup', 'Shape hunt', 1, 'Find something round, something with corners and something flat in the room.'),
        stage('main', 'Sort and describe', 3, 'Sort paper shapes by sides and corners; children say why each belongs.'),
        stage('explore', 'Shape picture', 2, 'Make a picture using only triangles, squares and circles.'),
        stage('close', 'Mystery shape', 1, 'Coach describes a shape; children guess it.')],
      materials: ['paper shapes', 'household boxes and tins', 'glue'], observe: ['shape awareness', 'vocabulary', 'reasoning'] }),
    template({ id: 'ma-add-take', title: 'Adding and taking away', objective: 'Act out adding and taking away with objects and simple stories.', ageBands: ['3-5', '6-8'],
      stages: [stage('warmup', 'Finger count', 1, 'Show numbers on fingers; add one more, take one away.'),
        stage('main', 'Story sums', 3, 'Coach tells a short story with objects: four birds on a wall, two more come. Children act it out and say the total.'),
        stage('explore', 'Make a story', 2, 'Children make their own adding or taking-away story for a partner.'),
        stage('close', 'Number talk', 1, 'Each child shares one way they worked out an answer.')],
      materials: ['large blocks', 'soft toys', 'paper'], observe: ['calculation', 'explaining thinking', 'number sense'] }),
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
  ], {
    'ma-visual-number': ['Stay with numbers up to five.', 'Show the same number in four ways.'],
    'ma-patterns': ['Copy a two-colour pattern.', 'Say which colour comes tenth without building it.'],
    'ma-shapes': ['Sort into round and not round.', 'Sort the same shapes by a second rule.'],
    'ma-add-take': ['Act out sums up to five.', 'Write the number sentence for each story.'],
    'ma-measure': ['Compare without numbers: longer, shorter, same.', 'Estimate first, then find how far off you were.'],
    'ma-mental': ['Use one dice and counters.', 'Add three numbers by finding the pair that makes ten.'],
  }),
    lesson('ma-tables', 'Rows, columns and tables', 'See a table as rows, build it step by step and share equally.', MIDDLE, {
      warm: ['Step counting', 'Count in twos, then in fives, with a clap on each number.'],
      main: ['Build the table of 3', 'Lay one row of 3 wide lids. Add a row and say: 2 times 3 is 6. Go on to 10 times 3 is 30 and write each line.', 'Turn the rows: 4 rows of 3 and 3 rows of 4 are both 12.', 'Cover a line of the table. Which neighbour helps you to find it?'],
      practise: ['Share it out', 'Share 12 lids among 3 plates: 12 divided by 3 is 4. Check by multiplying back.'],
      close: ['One I know now', 'Say one fact from today with your eyes shut.'],
      easier: 'Build the tables of 2, 5 and 10.', harder: 'Use 5 times 7 and 2 times 7 to find 7 times 7, which is 49.',
    }, ['wide lids or squared paper', 'three plates', 'notebook'], ['calculation', 'pattern spotting', 'explaining thinking']),
    lesson('ma-abacus-start', 'First steps on the abacus', 'Set numbers on a child’s abacus and add with the friends of five.', MIDDLE, {
      warm: ['Friends of five', 'Show 2 on your fingers. How many more make 5? Go through 1, 2, 3 and 4.'],
      main: ['Meet the rods', 'On the right-hand rod each lower bead is 1 and the upper bead is 5. Beads count when they touch the middle bar.', 'Set 3, then 7 as 5 and 2, then 9. Clear the rod each time.', 'Add 4 to 3: there are not enough lower beads, so add 5 and take away 1.'],
      practise: ['Say it, set it', 'The coach says a number up to 9. Set it, read it, clear it.', 'Then: 4 + 1 (add 5, take away 4), 3 + 3 (add 5, take away 2), 2 + 4 (add 5, take away 1).'],
      close: ['Picture it', 'Shut your eyes and see 7 on the rod. Which beads touch the bar?'],
      easier: 'Only set and read numbers up to 5.', harder: 'Use the next rod to the left for tens and set 27.',
    }, ['an abacus with one bead above the bar and four below it on every rod, one for each learner; not the frame with ten beads on a wire', 'number cards'], ['calculation', 'number sense', 'focus']),
    lesson('ma-abacus-tens', 'Abacus: friends of ten', 'Carry into the tens rod and add a row of numbers.', MIDDLE, {
      warm: ['Ten in the air', 'The coach shows fingers. Call out how many more make ten: 8 and 2, 6 and 4.'],
      main: ['When the rod is full', 'Set 3 and add 8. There is no room, so take away 2 on the ones rod and add 1 on the tens rod: 11.', 'Set 4 and add 9: take away 1, add one ten: 13.', 'Say the move aloud each time: "minus the friend, plus ten".'],
      practise: ['Read and add', 'The coach reads out 3, 1, 9, 1, 8 slowly. Add them one by one: 3, 4, 13, 14, 22.', 'Leave out 6 and 7 for now: they need another move.'],
      close: ['Eyes shut', 'Do 5 + 5 and then 7 + 3 on an abacus you only imagine.'],
      easier: 'Add only 9 and 8.', harder: 'Add two-digit numbers, tens rod first.',
    }, ['an abacus with one bead above the bar and four below it', 'number slips'], ['calculation', 'number sense', 'focus'], ['beginner', 'intermediate']),
    lesson('ma-place-value', 'Ones, tens, hundreds', 'Build numbers on a bead frame and see what each digit is worth.', MIDDLE, {
      warm: ['Bundle up', 'Tie ten ice-cream sticks into a bundle. Show 23 as two bundles and three sticks.'],
      main: ['Bead frame', 'Use a frame or draw three columns: hundreds, tens, ones. The coach keeps the beads together.', 'Show 47. Add 5: when the ones reach ten, swap them for one ten.', 'Show 304. What does the empty column tell you?'],
      practise: ['Swap to subtract', 'Take 8 from 32 by opening one bundle. Say each step aloud.'],
      close: ['Digit detective', 'What is the 6 worth in 65, in 16 and in 603?'],
      easier: 'Stay below 50 with sticks only.', harder: 'Picture the frame in your mind and add 38 and 27.',
    }, ['ice-cream sticks and rubber bands', 'a bead frame or drawn columns with counters'], ['number sense', 'reasoning', 'calculation']),
    lesson('ma-fractions', 'Fractions you can see', 'Compare and add fractions with folded paper and drawings.', SENIOR, {
      warm: ['Fold and name', 'Fold a paper strip into halves, then quarters, then eighths. Name one part each time.'],
      main: ['Same size, new name', 'Lay strips side by side: one half equals two quarters equals four eighths.', 'Which is bigger, two thirds or three quarters? Shade both on equal strips and compare.', 'Add one half and one quarter by cutting the half into quarters first.'],
      practise: ['Recipe', 'A recipe needs three quarters of a cup of rice for two people. How much for four? The answer is one and a half cups.'],
      close: ['Explain the bottom', 'Say in your own words what the bottom number tells you.'],
      easier: 'Work only with halves and quarters.', harder: 'Find a fraction between one half and three quarters.',
    }, ['equal paper strips', 'pencil', 'a measuring cup'], ['number sense', 'explaining thinking', 'reasoning']),
    lesson('ma-quick-ways', 'Quick ways that make sense', 'Use number tricks and see why they work.', SENIOR, {
      warm: ['Friends of 100', 'Say a number. Others say what makes it 100: 64 and 36.'],
      main: ['Three quick ways', 'Times 11 for two digits: 23 × 11. Write 2, then 2 + 3, then 3: 253. If the middle is ten or more, carry one.', 'Take 357 from a thousand: take each digit from 9 and the last one from 10. That leaves 643. If the number ends in 0, keep that 0 and treat the digit before it as the last.', 'Times 5: halve it and multiply by 10. 48 × 5 = 240.'],
      practise: ['Why does it work?', 'Show that 23 × 11 is 23 × 10 plus 23. Write it one under the other and look at the middle column.'],
      close: ['Pick one', 'Teach one quick way to someone and give them a sum to try.'],
      easier: 'Practise times 5 with even numbers.', harder: 'Find a quick way to multiply by 25 and prove it.',
    }, ['notebook', 'pencil'], ['calculation', 'reasoning', 'explaining thinking'], ['beginner', 'intermediate']),
    lesson('ma-balance', 'Keep the balance', 'Solve for an unknown by doing the same to both sides.', SENIOR, {
      warm: ['Think of a number', 'Think of a number, add 4, double it. Tell me the answer and I can find your number. How?'],
      main: ['Bags on a scale', 'Draw a scale: two bags and 3 marbles on one side, 11 marbles on the other.', 'Take 3 from both sides, then share between the two bags: each holds 4.', 'Write the same steps as 2x + 3 = 11, 2x = 8, x = 4.'],
      practise: ['Make a riddle', 'Hide a number in an equation and give it to someone to solve. Check by putting the answer back.'],
      close: ['One rule', 'Finish the sentence: "Whatever I do to one side …"'],
      easier: 'Solve x + 5 = 12 with the drawing.', harder: 'Solve 3x + 2 = x + 10 with bags on both sides.',
    }, ['paper and pencil', 'counters and small paper bags'], ['reasoning', 'explaining thinking', 'calculation'], ['beginner', 'intermediate']),
    lesson('ma-percent-shop', 'Percent at the shop', 'Use percent and ratio to compare prices and mixtures.', SENIOR, {
      warm: ['Ten percent first', 'Find 10 percent of 200, 450 and 80 by moving one place.'],
      main: ['Build any percent', 'From 10 percent get 5, 20 and 30 percent. Find 35 percent of 240: 72 and 12 make 84.', 'A shirt costs 800 rupees with 25 percent off. The price is 600.', 'Two juice mixes: 1 cup syrup to 4 water, or 2 to 6. Which is sweeter? Compare the syrup in the whole: one fifth and one quarter.'],
      practise: ['Best buy', 'Compare two packets by price for 100 grams and explain your choice.'],
      close: ['Trap question', 'A price goes up 10 percent, then down 10 percent. Is it back where it began? Test it with 100.'],
      easier: 'Use only 10, 20 and 50 percent.', harder: 'Find the old price when 25 percent off gives 450.',
    }, ['old packets or price slips made by the coach', 'notebook'], ['calculation', 'reasoning', 'number sense'], ['intermediate']),
    lesson('ma-puzzle-lab', 'Puzzle lab', 'Use drawing, listing and working backwards on puzzles with no obvious method.', SENIOR, {
      warm: ['Handshakes', 'Four people all shake hands once. How many handshakes? Act it out or draw it: six.'],
      main: ['Three tools', 'Draw it: how many handshakes for five people, then six? Ten, then fifteen.', 'List it: how many ways can you pay 10 rupees with 1, 2 and 5 rupee coins? Order the list so that none is missed. There are ten.', 'Work backwards: I spent half my money, then 20 rupees, and had 30 left. I began with 100.'],
      practise: ['Stuck is normal', 'Take a new puzzle. After five minutes write what you know and what you could try next.'],
      close: ['Two solutions', 'Compare two ways of solving the same puzzle. Which would you use again?'],
      easier: 'Work on one puzzle with objects.', harder: 'Find a rule for handshakes with any number of people.',
    }, ['notebook', 'coins or counters', 'puzzle cards'], ['reasoning', 'pattern spotting', 'explaining thinking'], ['intermediate', 'advanced']),
  ],
  activities: [
    activity('ma-a-detective', 'Number detective', 10, 'Find clues to work out a mystery number.', ['Think of a number and write three clues on cards.'], ['Read one clue at a time, such as "it is more than five" or "it is even".', 'Children narrow down the number and explain their thinking.'], 'Use numbers up to ten and two clues.', 'Use bigger numbers and clues about tens and ones.', A, ['clue cards']),
    activity('ma-a-quick-dots', 'Quick dots', 5, 'Recognise small groups without counting.', ['Dot cards with up to six dots.'], ['Show the card for two seconds and hide it.', 'Say how many you saw, then how you saw it: "three and two".', 'Show it again to check. Make a card of your own.'], 'Show the card longer.', 'Use cards with two groups of dots and say the total.', ['3-5', '6-8'], ['dot cards']),
    activity('ma-a-shop', 'Pretend shop', 15, 'Use numbers in buying and change.', ['Price a few items from 2 to 20 rupees: a pencil 5, a banana 6, a notebook 20.', 'Paper coins.'], ['The shopkeeper says the price. The buyer counts out paper coins.', 'The shopkeeper counts the change upwards: "Seven, eight, nine, ten."', 'Change places after three customers and add up what was sold.'], 'Prices only in whole small amounts; no change.', 'Buy two items and work out change.', OLDER, ['paper coins', 'household items']),
    activity('ma-a-pattern-next', 'What comes next', 5, 'Continue a pattern.', ['Large blocks in two or three colours for children under six. Older children may use beads, which the coach counts out and back in.'], ['The coach lays a pattern twice: red, blue, blue, red, blue, blue.', 'Say it aloud and add the next three pieces.', 'Make a pattern for someone else and hide one piece in the middle.'], 'Use a two-colour pattern.', 'Use a growing pattern.', A, ['large blocks'], true),
    activity('ma-a-shape-feel', 'Feely bag shapes', 5, 'Describe shapes by touch.', ['Put a few solid shapes in a cloth bag.'], ['Put one hand in the bag and hold one shape.', 'Say what you feel: "six flat faces", "it rolls", "one point".', 'Others guess its name, then find the same shape in the room.'], 'Use only two very different shapes.', 'Name the number of faces or corners.', A, ['cloth bag', 'solid shapes']),
    activity('ma-a-number-line', 'Number line jumps', 10, 'Add and take away on a number line.', ['Draw a number line from 0 to 20 on paper or on the floor with chalk. Use a palm-sized paper frog to jump.'], ['Put the frog on 6. Add 3: three jumps forward. Where is it?', 'Take away 5: five jumps back.', 'Write or say the sum that the frog just made.'], 'Jump in ones only.', 'Jump in twos or fives.', A, ['chalk or paper', 'a paper frog']),
    activity('ma-a-estimate', 'Guess the jar', 5, 'Estimate and check.', ['A clear jar with some beans or beads.'], ['Look at the jar and write down your guess.', 'Count the first ten out and guess again. Did you change your mind?', 'Count the rest in tens and see how close the second guess was.'], 'Use fewer beans.', 'Explain how they made their guess.', OLDER, ['clear jar', 'beans or beads'], true),
    activity('ma-a-sort', 'Sorting party', 5, 'Sort objects by a rule.', ['A mix of blocks, spoons and large lids, all bigger than the child’s fist. The coach watches.'], ['Put things that belong together in one hoop or plate.', 'Say your rule: "All of these are round."', 'Mix them up and sort again by another rule.'], 'Coach gives the rule.', 'A partner guesses the hidden sorting rule.', ['3-5', '6-8'], ['blocks, spoons and large lids'], true),
    activity('ma-a-double', 'Double trouble', 5, 'Practise doubles and halves.', ['Blocks or crayons, large enough for small hands. The coach watches.'], ['Build a tower of three. Build its twin beside it.', 'Put them together and count: double three is six.', 'Break six into two equal towers and say the half.'], 'Doubles up to five.', 'Halve even numbers back again.', ['3-5', '6-8'], ['large blocks'], true),
    activity('ma-a-measure-hunt', 'Measure hunt', 10, 'Compare lengths around the room.', ['One short piece of string for each child, as long as a forearm. It stays in the hand.'], ['Hold the string against a book. Longer, shorter or the same?', 'Find three things that are longer and three that are shorter.', 'Draw them in two columns.'], 'Find just one of each.', 'Order all six things from shortest to longest.', OLDER, ['string']),
    activity('ma-a-fraction-roti', 'Fair shares', 10, 'Share equally into halves and quarters.', ['Paper circles and round-tipped scissors. Children sit to cut while the coach watches.'], ['Fold the circle in half and press. Are both parts equal?', 'Fold again for four people. Cut along the folds.', 'Put two quarters on one half: what do you see?'], 'Share into halves only.', 'Compare a half with two quarters.', OLDER, ['paper circles', 'scissors'], true),
    activity('ma-a-clock', 'Paper clock', 10, 'Read the hour on a clock.', ['A paper plate clock with movable hands.'], ['Set the clock to seven and say what you do then.', 'The coach names a time of day: school begins, lunch, bedtime. Move the hour hand.', 'Read the time aloud and put three times in order.', 'Ages 9 and over: set 4:35 and say it as 25 minutes to 5. How long until 5:20? 45 minutes.'], 'Use only o\'clock times.', 'Add half past.', OLDER, ['paper plate', 'paper fastener']),
    activity('ma-a-hundred', 'Hidden hundred', 10, 'Learn how numbers sit in a grid of 100.', ['A number grid from 1 to 100 and paper to cover some boxes.'], ['Cover one number. What is it, and how do you know?', 'Look at the box right under it. Which digit changed?', 'Cover a cross of five and fill it in.'], 'Use a grid up to 30.', 'Work on an empty grid with only two numbers written.', MIDDLE),
    activity('ma-a-array', 'Rows and columns', 10, 'See multiplication as a shape.', ['Squared paper and a crayon.'], ['Draw 3 rows of 4. Count by rows, then turn the paper: 4 rows of 3.', 'Cut 6 rows of 7 into 6 rows of 5 and 6 rows of 2. Add the parts.'], 'Build with bottle lids.', 'Split 14 × 6 into two easy boxes.', MIDDLE),
    activity('ma-a-nim', 'Last stick', 10, 'Look for a strategy.', ['Twelve sticks in a row.'], ['Two players, or a learner and the coach, take one, two or three sticks in turn.', 'Whoever takes the last stick wins.', 'Play five times. Which numbers do you want to leave for the other player? For the coach: 4 and 8.'], 'Begin with seven sticks.', 'Change the rule: whoever takes the last stick loses.', SCHOOL),
    activity('ma-a-target', 'Target number', 10, 'Combine operations freely.', ['Four number cards and a target, for example 3, 5, 6, 2 and the target 24.'], ['Use some or all of the cards, once each, with + − × ÷.', 'Write each way you find.', 'Share the shortest way and the strangest way.'], 'Use small targets and only + and −.', 'Use all four cards every time.', SCHOOL),
    activity('ma-a-angle-hunt', 'Corner hunt', 10, 'Compare angles around the room.', ['Fold a paper twice to make a square corner.'], ['Test corners: smaller than, equal to or bigger than the square corner.', 'The coach moves a door slowly; children stand back, hands away from the edge and the hinge. Say stop when it makes a square corner with the wall.', 'Draw one of each kind.'], 'Find only square corners.', 'Estimate angles in degrees, then check with a protractor.', SCHOOL),
    activity('ma-a-survey', 'Ask and draw', 15, 'Collect facts and show them clearly.', ['Squared paper.'], ['Ask people one question, such as "Tea, milk or juice?" Mark each answer in fives.', 'Draw bars of equal width. Give the chart a title.', 'Say one true sentence about it and one thing it cannot tell.'], 'Use stickers in columns.', 'From 9 years: ask twelve people, fold a paper circle into twelve equal parts and colour one part for each answer.', SCHOOL),
    activity('ma-a-graph-story', 'Tell the graph', 10, 'Read a line graph as a story.', ['A line that rises, stays flat and falls, with time along the bottom.'], ['Imagine it shows distance from home. What happened when it was flat?', 'Tell the whole journey.', 'Draw a graph for your own trip to a shop and back.'], 'Match one of three stories to the graph.', 'What would a vertical line mean? Can it happen?', SENIOR),
    activity('ma-a-negative', 'Lift up, lift down', 10, 'Work with numbers below zero.', ['Draw a building with floors from −5 to 5.'], ['Start at floor 2 and go down 5. Where are you? At −3.', 'Make up four trips and write each as a sum.', 'Which is the higher floor, −4 or −1?'], 'Move a counter on the drawing.', 'What is 3 − (−2)? Explain it with "taking away a move down".', SENIOR),
  ],
  roadmaps: [
    { id: 'ma-month-4', title: 'Tens, tables and measuring', ageBands: ['6-8'], weeks: [
      { theme: 'Pairs that make ten', templateIds: ['ma-mental'] }, { theme: 'Ones, tens, hundreds', templateIds: ['ma-place-value'] },
      { theme: 'Rows, columns and tables', templateIds: ['ma-tables'] }, { theme: 'Measure it', templateIds: ['ma-measure', 'ma-shapes'] }] },
    { id: 'ma-month-2', title: 'Strong foundations', ageBands: ['9-12'], weeks: [
      { theme: 'Place value and tables', templateIds: ['ma-place-value', 'ma-tables'] }, { theme: 'Fractions you can see', templateIds: ['ma-fractions'] },
      { theme: 'Quick ways that make sense', templateIds: ['ma-quick-ways'] }, { theme: 'Measure and solve', templateIds: ['ma-measure', 'ma-puzzle-lab'] }] },
    { id: 'ma-month-5', title: 'Abacus, first month', ageBands: MIDDLE, weeks: [
      { theme: 'Meet the rods', templateIds: ['ma-abacus-start'] }, { theme: 'Ones and tens', templateIds: ['ma-place-value'] },
      { theme: 'Friends of ten', templateIds: ['ma-abacus-tens'] }, { theme: 'Sums and games', templateIds: ['ma-abacus-tens', 'ma-mental'] }] },
    { id: 'ma-month-3', title: 'Thinking with unknowns', ageBands: ['13+'], levels: ['beginner', 'intermediate'], weeks: [
      { theme: 'Fractions and percent', templateIds: ['ma-fractions', 'ma-percent-shop'] }, { theme: 'Keep the balance', templateIds: ['ma-balance'] },
      { theme: 'Quick ways that make sense', templateIds: ['ma-quick-ways'] }, { theme: 'Puzzle lab', templateIds: ['ma-puzzle-lab'] }] },
    { id: 'ma-month-1', title: 'Mathematical discovery', ageBands: ['3-5'], weeks: [
      { theme: 'Seeing numbers', templateIds: ['ma-visual-number'] }, { theme: 'Patterns everywhere', templateIds: ['ma-patterns'] },
      { theme: 'Shapes all around', templateIds: ['ma-shapes'] }, { theme: 'One more, one less', templateIds: ['ma-add-take'] }] },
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
const extras: CourseExtras = {
  feedbackWords: {
    'number sense': ['Sees groups without counting', 'Knows if an answer makes sense', 'Next: estimate before you work it out'],
    reasoning: ['Gives a reason for the answer', 'Checks another way', 'Next: say why it works'],
    'pattern spotting': ['Finds what comes next', 'Explains the rule', 'Next: test the rule on one more'],
    'explaining thinking': ['Shows the steps clearly', 'Uses a drawing to explain', 'Next: write one line in words'],
    calculation: ['Works carefully', 'Uses known facts well', 'Next: line up tens and ones'],
    confidence: ['Tries before asking', 'Stays calm when stuck', 'Next: write down what you know first'],
  },
  parentQuestions: [
    { q: 'My child still counts on fingers. Should I stop it?', a: 'No. Fingers are a good tool. As number bonds become familiar, they are used less by themselves.' },
    { q: 'Do you teach the same methods as the school?', a: 'We build the idea first and then link it to the school’s way of writing it. Please send the school notebook.' },
    { q: 'How can we help without sums at home?', a: 'Use real life: share out rotis, read prices, set the table, measure rice, tell the time.' },
    { q: 'My child says "I am bad at maths". What can I say?', a: 'Say "You have not got it yet. Show me what you do know." Then praise the way they tried.' },
  ],
  tips: [
    ['Objects, then drawings, then numbers', 'If a child is stuck with symbols, go one step back to things they can hold.'],
    ['Ask for a second way', 'After a right answer, ask "Can you do it differently?"'],
    ['Wait ten seconds', 'Count silently after a question. More children find an answer.'],
  ],
  growthIdeas: [
    ['Maths games evening', 'Families play three board and dice games with their children.'],
    ['Bridge course in summer', 'A few weeks on fractions and percent before the next school year.'],
    ['Puzzle circle', 'A weekly hour for learners who enjoy hard problems.'],
  ],
  specialisationsOf: {
    abacus: ['ma-abacus-start', 'ma-abacus-tens', 'ma-month-5'], 'vedic maths': ['ma-quick-ways'], 'mental maths': ['ma-mental', 'ma-quick-ways', 'ma-a-target', 'ma-a-double'],
    'olympiad maths': ['ma-puzzle-lab', 'ma-a-nim', 'ma-a-target'],
  },
};
export const maths = course('ma', base, extras);
