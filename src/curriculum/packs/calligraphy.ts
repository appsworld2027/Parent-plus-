// Calligraphy course v1. AI-drafted 23 Dec 2026, content review pending with a calligrapher (not separately approved).
// Chisel markers and brush pens first, dip pens for older learners. Everyday words only; no named alphabets sold as methods.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { course, lesson, MIDDLE, OLDER, SCHOOL, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.calligraphy, version: 2,
  theme: { accent: 'gold', mood: ['Graceful', 'Gold', 'Unhurried'] },
  avatarProps: ['pencil', 'letter-card', 'brush'],
  copy: {
    headlines: [['Slow strokes.', 'Beautiful words.'], ['Thick and thin.', 'Steady and calm.'], ['One letter at a time.', 'A page to keep.']],
    roadmapTitle: 'A month of lettering awaits.', monthTheme: 'lettering',
  },
  sessionTemplates: [
    lesson('cl-two-pencils', 'Two pencils, one letter', 'See how a broad edge makes thick and thin lines, using two pencils tied together.', MIDDLE, {
      warm: ['Shoulder and wrist', 'Roll the shoulders, shake the hands and draw big slow waves in the air.'],
      main: ['The double pencil', 'Tie two pencils side by side with a rubber band so both points touch the paper.', 'Keep the pair at the same slant and never twist it.', 'Draw lines down, across and slanting, then a circle. Notice where the two lines come close.'],
      practise: ['Hollow letters', 'Write L, T, O and C large with the pair and colour between the lines.'],
      close: ['Thick or thin?', 'Point to the widest and the narrowest part of your O.'],
      easier: 'Trace large letters with the pair.', harder: 'Write your whole name and keep the slant the same.',
    }, ['two pencils and a rubber band for each learner', 'plain paper', 'colour pencils'], ['pen angle', 'stroke control']),
    lesson('cl-pen-angle', 'Hold the angle', 'Keep a chisel marker at a steady slant while drawing basic strokes.', SCHOOL, {
      warm: ['Find the slant', 'Fold a paper corner in half to make a slant guide. Rest the flat tip along it: this is 45 degrees, halfway between level and upright.', 'Left-handed: keep the hand below the line and turn the paper until the tip rests along the guide, or use a left-cut marker.'],
      main: ['Stroke ladder', 'Draw small plus signs: both arms should look equally thick.', 'Fill one row each: down, across, slant right, slant left, curve left, curve right.', 'Stop and check the tip against the guide after each row.'],
      practise: ['Pattern band', 'Join the strokes into a border of zigzags and arches.'],
      close: ['Steadiest row', 'Circle the row where the slant stayed the same.'],
      easier: 'Use a wide marker and fewer rows.', harder: 'Draw the same rows with a tip half as wide.',
    }, ['chisel-tip markers', 'ruled or squared paper', 'pencil'], ['pen angle', 'stroke control', 'patience']),
    lesson('cl-letter-families', 'Letters in families', 'Write small letters in groups that share a stroke, at an even height.', SCHOOL, {
      warm: ['Arches and bowls', 'Fill one line with joined arches and one with c-shaped curves.'],
      main: ['Rule, then write', 'We use a simple italic hand. Rule the small-letter height as five pen widths, then one line five widths above for h, l and d, and one five widths below for q. t rises only a little above the small letters.', 'Family one: i l t. Family two: n m h r u. Family three: o c e d q a.', 'n: down, lift, start inside the stem, arch over and down. o: left curve down, lift, right curve down. a: left curve, short top, then down.'],
      practise: ['Family words', 'Write words from the families you know, such as "hill", "moon" and "hold".'],
      close: ['One to repeat', 'Tick your best letter. Write the hardest one three more times.'],
      easier: 'Stay with the first family and trace it once.', harder: 'Mix all three families in a short sentence.',
    }, ['chisel-tip markers', 'ruler and pencil', 'smooth paper'], ['letter shape', 'pen angle', 'neatness']),
    lesson('cl-more-families', 'The rest of the alphabet', 'Write the remaining small letters, so that any word is possible.', SCHOOL, {
      warm: ['Zigzag and tail', 'Fill one line with sharp zigzags and one with tails that swing to the left.'],
      main: ['Two more families', 'b and k start at the tall line; p, g, y and j go down to the lower line. b: down, lift, then the bowl. p: down below the line, lift, then the bowl. g, y and j end in a tail to the left.', 'v, w and x are slanting strokes. k: tall stem down, lift, then the two slanting arms. z: level, slant down to the left, level.', 'On their own: f, which is tall, and s, which is three small curves: middle, bottom, top.'],
      practise: ['Hard words', 'Write "jazz", "sky" and "five". Which joins or gaps look crowded?'],
      close: ['Full set', 'Write a to z once on one line and put a dot under the letter to practise at home.'],
      easier: 'Do only b and p, and trace the first one.', harder: 'Write a sentence that uses every letter you learnt today.',
    }, ['chisel-tip markers', 'ruler and pencil', 'smooth paper'], ['letter shape', 'stroke control', 'patience']),
    lesson('cl-capitals', 'Grand capitals', 'Plan and write capital letters with clear proportions.', SCHOOL, {
      warm: ['Wide or narrow?', 'Sort capitals: O and M are wide, E and S are narrow.'],
      main: ['Build a capital', 'Look at a letter and count its strokes. Write one stroke at a time, top to bottom, left to right.', 'Rule capitals seven pen widths high. Practise I, L, E, then O, C, then A, V.', 'E: down, then bottom, top and middle arm. O: left curve, lift, right curve. A: left slope, right slope, then the bar. V: left slope down, lift, right slope down.', 'Leave the same gap of white inside and around the letters.'],
      practise: ['Three-letter plate', 'Write three capitals as a door sign with a thin border.'],
      close: ['Mirror check', 'Turn the page upside down and find any letter that leans.'],
      easier: 'Write capitals between two wide lines.', harder: 'Decorate one capital with leaves or patterns without hiding its shape.',
    }, ['chisel-tip markers', 'ruler', 'pencil', 'card'], ['letter shape', 'spacing', 'neatness']),
    lesson('cl-brush-pressure', 'Thin up, thick down', 'Use pressure with a brush pen: light going up, heavier coming down.', OLDER, {
      warm: ['Feather and stone', 'Draw feather-light lines upwards, then press like a stone coming down.'],
      main: ['Basic strokes', 'Draw a row of U shapes: thick down, thin up.', 'Draw upside-down U shapes, then loops, then ovals.', 'Lift the pen between strokes. Speed is not needed.'],
      practise: ['Join into words', 'Build "sun", "mina" or your own short word stroke by stroke.'],
      close: ['Change point', 'Mark where thin turns to thick and see if the change is smooth.'],
      easier: 'Write with a normal pen, then thicken every downstroke.', harder: 'Write a word with two loops at the same height and slant.',
    }, ['soft brush pens or a round watercolour brush', 'smooth paper', 'slant lines on a guide sheet'], ['stroke control', 'letter shape', 'patience'], ['beginner', 'intermediate']),
    lesson('cl-devanagari', 'Devanagari with a broad pen', 'Write a few Devanagari letters with thick and thin strokes and an even headline.', OLDER, {
      warm: ['Test the cut', 'Use a marker or reed pen cut for Devanagari. The stroke falling to the left should be the thick one.', 'Fill a row of vertical bars and a row of headlines.'],
      main: ['Letters that hang', 'Rule a headline. Letters hang down from it like clothes on a line.', 'For व draw the bowl first, from the bar round to the left and back, then the upright bar. ब is व with a slanting line inside. क is व with a loop on the right.', 'Then write ग, म and न.', 'Add the headline last, in one steady stroke.'],
      practise: ['A short word', 'Write नमन, मन or कम. Leave even gaps before you join the headline.'],
      close: ['Look along the line', 'Check from the side that the headline is level.'],
      easier: 'Write only the vertical bars and one letter.', harder: 'Practise ल, then write कमल. Add matras as strong as the letters: की, कु, के.',
    }, ['a Devanagari-cut marker or reed pen', 'ink if using a reed pen', 'ruler', 'smooth paper'], ['letter shape', 'pen angle', 'spacing'], ['beginner', 'intermediate']),
    lesson('cl-dip-pen', 'Meet the dip pen', 'Dip, wipe and write with a nib, keeping an even flow of ink.', OLDER, {
      warm: ['Set the desk', 'The coach fits the nibs. Ink stands in a heavy pot on a tray, on the writing-hand side.', 'Wear an old shirt and keep a cloth near. A nib is sharp: point it at the paper, never at a person, and stay seated.'],
      main: ['Dip, touch, write', 'Dip to the small hole, touch the rim to drop the extra ink, test on scrap.', 'Pull strokes towards you or sideways. Do not push the nib forwards.', 'Write rows of lines, then arches.'],
      practise: ['Even ink', 'Write one word three times. Notice how many letters each dip gives.'],
      close: ['Clean the nib', 'Rinse, wipe dry and give the pen back to the coach by the handle.'],
      easier: 'Use a cartridge pen with a broad tip.', harder: 'Write a full line and hide where you dipped.',
    }, ['pen holders and broad nibs', 'washable ink on a tray', 'cloth and water', 'smooth paper'], ['stroke control', 'care of tools', 'patience'], ['intermediate']),
    lesson('cl-spacing', 'White space matters', 'Space letters, words and lines so that a page is easy to read.', SCHOOL, {
      warm: ['Squash and stretch', 'Write "minimum" too tight, then too loose. Which is hard to read, and why?'],
      main: ['Even gaps', 'Straight letters side by side need more room. Round letters can sit closer.', 'Leave the width of a small "o" between words.', 'Write a five-word line, then colour the gaps lightly in pencil and compare them.'],
      practise: ['Centre a line', 'Write it on scrap, measure it, fold the paper to find the middle and write it again in the centre.'],
      close: ['Arm’s length', 'Hold it away from you. Does any gap jump out?'],
      easier: 'Cut the words into strips and slide them into place.', harder: 'Centre three lines of different lengths.',
    }, ['markers or pens', 'ruler', 'pencil', 'scrap paper'], ['spacing', 'neatness', 'planning'], ['beginner', 'intermediate']),
    lesson('cl-quote-piece', 'A page to keep', 'Plan, write and finish a short text as a piece for the wall or a card.', SCHOOL, {
      warm: ['Choose your words', 'Pick up to eight words: a line you wrote, a wish or a family name.'],
      main: ['Rough, rule, write', 'Make two small layouts and choose one. Mark the most important word.', 'Rule light pencil lines on good paper.', 'Write slowly, with spare paper under your hand.'],
      practise: ['Finish well', 'Let the ink dry fully. Rub out the lines and add a small border or a leaf.'],
      close: ['Sign it', 'Sign small in a corner and read the words aloud.'],
      easier: 'Write one word large inside a ready border.', harder: 'Mix two styles or two sizes in one layout.',
    }, ['good paper or card', 'pens or markers', 'ruler, pencil and eraser'], ['planning', 'spacing', 'neatness'], ['beginner', 'intermediate']),
  ],
  activities: [
    activity('cl-a-breath-line', 'One breath line', 5, 'Slow the hand down.', ['Ruled paper and any pen.'], ['Breathe out slowly and draw one line down for the whole breath.', 'Do ten lines. Rest the hand after five.'], 'Draw shorter lines.', 'Draw ten slow curves of the same size.', SCHOOL),
    activity('cl-a-plus', 'Plus sign test', 5, 'Check that the pen slant is right.', ['A chisel marker and squared paper.'], ['Write six small plus signs.', 'If one arm is thicker, change the slant a little and try again.', 'Draw a star next to the first equal one.'], 'Rest the tip against a folded paper guide.', 'Change to another tip width and find the slant again.', SCHOOL),
    activity('cl-a-ruling', 'Rule it right', 10, 'Set lines to suit the pen.', ['Pencil, ruler and the pen you plan to use.'], ['Make a small stair of five pen-widths, each touching the next.', 'Use the height of the stair as the letter height.', 'Rule four sets of lines with space between.'], 'Use a printed guide sheet under thin paper.', 'Work out lines for a pen twice as wide.', OLDER),
    activity('cl-a-letter-hunt', 'Lettering hunt', 10, 'Notice how letters are drawn around us.', ['Shop signs seen from the door, wedding cards, book covers or old newspapers.'], ['Find three letters you like.', 'Copy each one large and mark the thick parts.', 'Say what mood it has: strong, soft, old or playful.'], 'Find one letter from your name.', 'Draw the next letter in the same style.', SCHOOL),
    activity('cl-a-alphabet-relay', 'Alphabet relay', 10, 'Keep a style steady across writers.', ['One long strip of paper with lines ruled.'], ['Take turns to write one letter each, from a to z.', 'Match the height and slant of the letter before yours.', 'Read the strip from far away and find where the style changes.'], 'Stop at the letter j.', 'Do it in capitals with a rule: every letter gets one thin stroke.', SCHOOL),
    activity('cl-a-name-card', 'Place name card', 10, 'Write one word large, centred and clean.', ['Folded card, pencil and marker.'], ['Count the letters and mark the middle.', 'Odd number of letters: write the middle one first in pencil. Even number: leave the middle mark in the gap between the two middle letters.', 'Ink it and rub out the pencil when dry.'], 'Trace a name the coach has pencilled.', 'Add a shadow line down one side of every letter.', SCHOOL),
    activity('cl-a-shadow', 'Shadow letters', 10, 'Make flat letters stand up.', ['A word already written in wide strokes.'], ['Decide that the light comes from the top left.', 'Draw a thin line close to the right and lower edge of every stroke.', 'Keep the gap the same all along.'], 'Add the shadow to one capital.', 'Fill the shadow with fine slanting lines.', SCHOOL),
    activity('cl-a-first-letter', 'Decorated first letter', 20, 'Turn one capital into a small picture.', ['A square the size of a palm, pencil, pen and colours.'], ['Draw the capital large inside the square.', 'Fill the space around it with things that begin with that letter.', 'Colour the background and leave the letter plain so that it reads clearly.'], 'Fill the space with one repeated leaf.', 'Let a vine grow through the openings of the letter.', SCHOOL),
    activity('cl-a-gradient', 'Two-colour strokes', 10, 'Blend colours inside a stroke.', ['Two washable markers, a light one and a dark one. A piece of plastic sheet.'], ['Scribble the dark colour on the plastic.', 'Pick it up with the light marker tip and write a word straight away.', 'Watch the colour change along the letters.'], 'Write single thick lines first.', 'Plan where the colour change should fall in a word.', SCHOOL),
    activity('cl-a-slant', 'Same slant', 5, 'Keep every letter leaning the same way.', ['A guide sheet with slanting lines under thin paper.'], ['Write "lily" on the guide.', 'Write it again without the guide.', 'Lay a ruler along each tall letter to check.'], 'Draw only slanting lines.', 'Write one word upright and one slanted, and keep both even.', OLDER),
    activity('cl-a-envelope', 'Beautiful envelope', 10, 'Lay out several lines of different length.', ['A blank envelope and light pencil lines. Use a made-up name and place.'], ['Write the made-up name largest.', 'Start each line a little further to the right.', 'Check that it is easy to read from a step away.'], 'Write only the name.', 'Use capitals for one line and small letters for the rest.', OLDER),
    activity('cl-a-negative', 'Letter in the gap', 10, 'See the white shapes inside letters.', ['Large printed letters and tracing paper.'], ['Trace only the empty space inside a, e and g.', 'Can someone name the letter from its gap?', 'Write the letters again and keep the gaps open and clear.'], 'Use O and D.', 'Compare the gaps of the same letter in two styles.', SCHOOL),
    activity('cl-a-gift-tags', 'Set of gift tags', 15, 'Repeat one design neatly.', ['Four card tags with holes and thread.'], ['Design one tag with a word such as "Thanks" or "शुभ".', 'Make three more that match it.', 'Tie the thread and check the set side by side.'], 'Make two tags.', 'Keep the word the same and change only the border.', SCHOOL),
    activity('cl-a-flourish', 'One simple flourish', 10, 'Add a curve that suits the word.', ['A finished word on scrap paper and tracing paper on top.'], ['Find a letter with a tail: y, g or a last letter.', 'Try three curves on the tracing paper, with an oval shape and no sharp corner.', 'Keep the one that leaves the word easy to read.'], 'Extend only the last letter.', 'Balance a curve below with a smaller one above.', OLDER),
    activity('cl-a-matra-row', 'Matra practice row', 10, 'Keep matras balanced with their letters.', ['A Devanagari-cut pen and a ruled headline. With a chisel marker, turn it so that the flat edge slopes down to the right, and test that the stroke falling to the left is the thick one.'], ['Write क six times with wide gaps.', 'Add one matra to each: का, कि, की, कु, के, को.', 'Check that every matra touches the headline or the letter where it should.'], 'Use only का and की.', 'Write the same row with म and then ल.', OLDER),
    activity('cl-a-big-letter', 'Giant chalk letter', 10, 'Feel a letter with the whole arm.', ['The flat side of a chalk on a floor or board.'], ['Hold the chalk flat at one slant.', 'Write one giant letter using your whole arm.', 'Walk around it and mark its thinnest part.'], 'Walk along a letter the coach has drawn.', 'Write a three-letter word with even gaps.', MIDDLE),
    activity('cl-a-fix-one', 'Fix one thing', 5, 'Look at your own work and choose one change.', ['A line you wrote in the last class.'], ['Circle one gap, one height or one slant that you want to change.', 'Write the line again and change only that.', 'Put both side by side.'], 'The coach offers two things to choose from.', 'Write a note to yourself for the next practice.', SCHOOL),
    activity('cl-a-numbers', 'Numbers with style', 10, 'Write 0 to 9 in the same style as your letters.', ['Your usual pen and ruled lines.'], ['Write 0, 6, 8 and 9 from round strokes and 1, 4 and 7 from straight ones.', 'Then write 2, 3 and 5.', 'Make a small calendar box for today.'], 'Trace large numbers with two joined pencils.', 'Write a full week of dates in even boxes.', SCHOOL),
    activity('cl-a-word-mood', 'Make the word act', 10, 'Match the style to the meaning.', ['Words on slips: heavy, quick, sleepy, spiky, calm.'], ['Pick a word and write it so that it looks like its meaning.', 'Others guess before they read it.'], 'Choose between big and small.', 'Do it without any drawing, only with stroke, size and space.', SCHOOL),
    activity('cl-a-bookmark', 'Wash and write bookmark', 20, 'Write over a dry colour wash.', ['A strip of thick paper, watery colour, a pen that does not smudge.'], ['Brush two pale colours along the strip and let it dry flat.', 'Rule one light line and write a short word or name along it.', 'Punch a hole with the coach and tie a ribbon.'], 'Use coloured paper instead of a wash.', 'Let the deeper colour fall behind the most important word.', SCHOOL),
  ],
  roadmaps: [
    { id: 'cl-month-1', title: 'First beautiful letters', ageBands: MIDDLE, weeks: [
      { theme: 'Thick and thin', templateIds: ['cl-two-pencils', 'cl-pen-angle'] }, { theme: 'Letter families', templateIds: ['cl-letter-families'] },
      { theme: 'All letters and capitals', templateIds: ['cl-more-families', 'cl-capitals'] }, { theme: 'A page to keep', templateIds: ['cl-spacing', 'cl-quote-piece'] }] },
    { id: 'cl-month-2', title: 'Pens, brush and ink', ageBands: OLDER, weeks: [
      { theme: 'A steady angle', templateIds: ['cl-pen-angle', 'cl-letter-families'] }, { theme: 'All letters and brush pressure', templateIds: ['cl-more-families', 'cl-brush-pressure'] },
      { theme: 'Nib and Devanagari', templateIds: ['cl-dip-pen', 'cl-devanagari'] }, { theme: 'Layout and finished piece', templateIds: ['cl-spacing', 'cl-quote-piece'] }] },
  ],
  observationDimensions: ['stroke control', 'pen angle', 'letter shape', 'spacing', 'neatness', 'patience'],
  faqDefaults: { learn: 'Holding the pen at an angle, thick and thin strokes, letter shapes, spacing, and planning a finished page.', bring: 'A chisel-tip marker, a pencil, a ruler and smooth paper. Older learners may add a brush pen.' },
  opportunities: {
    weekend: ['Card lettering morning', 'Name plate workshop'], oneToOne: 'One-to-one lettering practice',
    short: ['Two-week brush lettering course', 'Four-week Devanagari calligraphy course'],
    seasonal: [{ months: [4, 5], idea: 'Summer lettering camp' }, { months: [10, 11], idea: 'Festival greeting card workshop' }],
    advanced: 'Layout and finished pieces for older learners', onlineAllowed: true, complementary: ['Handwriting', 'Drawing'],
  },
  welcomeKit: { bring: ['A chisel-tip marker', 'Pencil, ruler and eraser', 'Smooth paper'], howClassesRun: 'Each class starts with slow strokes, studies one group of letters, uses them in a small piece, and ends with a look at spacing.' },
  review: { reviewer: 'AI-drafted; pending calligrapher review', date: '2026-12-23', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    'stroke control': ['Draws slow, even strokes', 'Thick and thin are clear', 'Next: slow down on the curves'],
    'pen angle': ['Keeps the pen at a steady slant', 'Checks the angle without being asked', 'Next: do not turn the wrist'],
    'letter shape': ['Letters of a family look alike', 'Builds letters stroke by stroke', 'Next: open up the round letters'],
    spacing: ['Leaves even gaps between letters', 'Words are easy to tell apart', 'Next: give straight letters more room'],
    neatness: ['Rules light, straight lines', 'Keeps the page clean', 'Next: let the ink dry before rubbing out'],
    patience: ['Stays with a hard letter', 'Takes time to plan', 'Next: rest the hand between rows'],
  },
  parentQuestions: [
    { q: 'Is calligraphy the same as handwriting?', a: 'No. Handwriting is for clear everyday writing. Calligraphy is slow, drawn lettering for special pieces.' },
    { q: 'Which pen should we buy first?', a: 'One chisel-tip marker is enough to begin. The coach can suggest brush pens or nibs later.' },
    { q: 'My child is left-handed. Can they learn?', a: 'Yes. The paper is turned and the pen angle adjusted, and drying time is planned so that the hand does not smudge.' },
    { q: 'How much practice helps at home?', a: 'Ten slow minutes, a few times a week, with a rest for the hand.' },
  ],
  tips: [
    ['Rule the lines yourself at first', 'Ready-ruled sheets leave young learners more time for strokes.', 'new first'],
    ['Watch the wrist', 'When thick and thin look mixed up, the pen has usually turned in the hand.', 'first steady'],
    ['Short and slow', 'Two calm rows teach more than a full page done fast.', 'first steady'],
    ['Test the paper first', 'Try one stroke. If the ink spreads like hair, choose a smoother sheet.', 'new'],
    ['One pen for the first month', 'A broad marker that keeps its edge is easier for beginners than ink and nib.', 'new'],
    ['A stroke sheet for each level', 'Draw it once, copy it and keep it in a folder. Each group picks up its own.', 'growing'],
    ['Room for left-handers', 'In a fuller class, give them the left end of the table so that elbows do not meet.', 'growing'],
  ],
  homeTasks: [
    ['6-8 9-12 13+', 'stroke control, patience', 'Draw one slow row of thick and thin lines.'],
    ['6-8 9-12 13+', 'pen angle, letter shape', 'Tape two pencils together and write your name large.'],
    ['6-8 9-12 13+', 'pen angle', 'Write six small plus signs with the pen at one slant.'],
    ['6-8 9-12 13+', 'letter shape', 'Write one letter five times and circle the clearest.'],
    ['6-8 9-12 13+', 'spacing', 'Write a short word with even gaps between the letters.'],
    ['6-8 9-12 13+', 'neatness, spacing', 'Rule four straight lines and write between them.'],
    ['6-8 9-12 13+', 'patience, neatness', 'Write a thank-you card for someone, slowly.'],
    ['6-8 9-12 13+', 'letter shape', 'Find a letter you like on a packet and copy it.'],
    ['9-12 13+', 'stroke control, spacing', 'Fill a row with curves of the same width.'],
  ],
  growthIdeas: [
    ['Card lettering table', 'Offer a short class for greeting cards before a festival.'],
    ['Name plates for a cause', 'Learners letter name cards for a school or society event.'],
    ['Two scripts, one course', 'Offer Roman and Devanagari lettering side by side.'],
  ],
  specialisationsOf: {
    'brush lettering': ['cl-brush-pressure', 'cl-a-gradient', 'cl-a-flourish'],
    'broad pen': ['cl-pen-angle', 'cl-letter-families', 'cl-more-families', 'cl-dip-pen', 'cl-a-plus', 'cl-a-ruling'],
    'devanagari calligraphy': ['cl-devanagari', 'cl-a-matra-row'],
  },
};
export const calligraphy = course('cl', base, extras);
