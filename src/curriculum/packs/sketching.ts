// Sketching course v1. AI-drafted 23 Dec 2026, content review pending with a sketching tutor (not separately approved).
// Pencil and pen drawing from real things. Colour and imagination-led pictures belong to the drawing and painting courses.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { course, lesson, MIDDLE, OLDER, SCHOOL, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.sketching, version: 1,
  theme: { accent: 'peach', mood: ['Observant', 'Peach', 'Quiet'] },
  avatarProps: ['pencil', 'easel'],
  copy: {
    headlines: [['Look twice.', 'Draw once.'], ['A pencil. A page.', 'A whole world.'], ['Light, line, shadow.', 'See it come alive.']],
    roadmapTitle: 'A month of looking awaits.', monthTheme: 'looking closely',
  },
  sessionTemplates: [
    lesson('sh-pencil-tour', 'What a pencil can do', 'Find the lines and greys that different pencils and grips can make.', SCHOOL, {
      warm: ['Two grips', 'Hold the pencil for writing, then lightly under the hand. Draw long lines from the shoulder with each.'],
      main: ['Line and grey chart', 'Draw one row each: feather-light, firm, wavy, broken.', 'With the side of the lead, shade a strip from pale to dark in one slow move.', 'Try HB, 2B and 4B and label them. B means softer and blacker: the bigger the number, the darker the line. H means harder and paler.', 'Use HB for light first lines, 2B for shading and 4B for the darkest parts.'],
      practise: ['Texture boxes', 'Fill four boxes to look like grass, brick, hair and cloth.'],
      close: ['Pencil pick', 'Say which pencil you would use for a cloud and which for a tyre, and why.'],
      easier: 'Use one 2B pencil and three rows.', harder: 'Shade a strip so smooth that no steps show.',
    }, ['HB, 2B and 4B pencils', 'eraser', 'plain paper'], ['line quality', 'shading']),
    lesson('sh-basic-forms', 'Everything is a form', 'Break objects into boxes, cylinders, balls and cones before adding detail.', SCHOOL, {
      warm: ['Form hunt', 'Find a ball, a box and a cylinder in the room.'],
      main: ['Build a kettle', 'Draw a light ball for the body, a cylinder for the neck, a bent tube for the spout.', 'Draw through the object as if it were glass.', 'Darken only the lines you want to keep.'],
      practise: ['Your turn', 'Do the same with a water bottle, a shoe or a toy car.'],
      close: ['Trace the forms', 'Trace the simple forms on top of your sketch with a finger.'],
      easier: 'Draw a mug from one cylinder and one handle.', harder: 'Turn the object and draw it from a second side.',
    }, ['pencils', 'paper', 'a kettle, a bottle and a shoe'], ['proportion', 'observation']),
    lesson('sh-contour', 'Slow edges', 'Follow the edge of an object with the eye and the pencil at the same speed.', SCHOOL, {
      warm: ['Finger trace', 'Close one eye and trace the edge of a leaf in the air, very slowly.'],
      main: ['Ant on the edge', 'Imagine an ant walking along the edge of your hand. Move the pencil at its speed.', 'First sketch: do not look at the paper at all for one minute.', 'Second sketch: look at the paper only when you change direction.'],
      practise: ['Crumpled paper', 'Draw the edges and folds of a crumpled paper ball.'],
      close: ['Truthful line', 'Mark one part of the line that is exactly what you saw, even if it is wobbly.'],
      easier: 'Draw a big leaf with a clear edge.', harder: 'Draw two objects that overlap in one unbroken line.',
    }, ['a pen or pencil', 'leaves', 'crumpled paper'], ['observation', 'line quality', 'focus']),
    lesson('sh-light-shadow', 'Light makes form', 'Shade a ball and a box with light, middle tone, dark and cast shadow.', SCHOOL, {
      warm: ['Torch test', 'Shine a torch on a ball, never at a face, and move it. Watch the shadow side travel.'],
      main: ['Shade the ball', 'Mark the light with an arrow.', 'Leave the brightest spot white. Shade the rest softly, then darken the side away from the light.', 'Add the shadow on the table, darkest close to the ball.'],
      practise: ['Shade the box', 'Give the three sides of a box three clear greys: light, middle and dark.'],
      close: ['Light detective', 'Swap sketches and guess where the light was.'],
      easier: 'Shade an egg with two tones.', harder: 'Show the faint light that bounces back on the dark side.',
    }, ['a ball or an egg', 'a small box', 'a torch or window light', '2B and 4B pencils'], ['shading', 'observation', 'patience'], ['beginner', 'intermediate']),
    lesson('sh-measure', 'Measure with your pencil', 'Compare heights, widths and angles at arm’s length to get sizes right.', OLDER, {
      warm: ['Guess the ratio', 'How many times does the width of a bottle fit into its height? Guess, then check.'],
      main: ['Thumb and pencil', 'Stretch your arm fully and shut one eye. Mark the width with your thumb on the pencil.', 'Count how many of those fit in the height. Mark the same on the page.', 'Tilt the pencil to match a slope, then carry that slope to the paper.'],
      practise: ['Two objects', 'Draw a tall and a short object together. Check where the short one ends against the tall one.'],
      close: ['Biggest change', 'Name one size you had guessed wrongly before measuring.'],
      easier: 'Measure one object with straight sides.', harder: 'Measure a chair, including the spaces between its legs.',
    }, ['pencil', 'paper on a board', 'bottles, a jug and a chair'], ['proportion', 'observation', 'focus'], ['beginner', 'intermediate']),
    lesson('sh-one-point', 'Down the road', 'Draw a street or corridor with one vanishing point.', OLDER, {
      warm: ['Shrinking poles', 'Look down a corridor or a photo of railway tracks. What happens to the lines?'],
      main: ['Horizon and point', 'Draw a level line at eye height and a dot on it.', 'Draw the road edges to the dot. Add poles that get shorter and closer together.', 'Build a box shop: a flat front, then lines back to the dot.'],
      practise: ['Life on the street', 'Add doors, a tree and people. Keep heads of same-height people near the horizon when you stand among them.'],
      close: ['Line check', 'Lay a ruler along the slanting lines: do they meet at the dot?'],
      easier: 'Draw a road with poles only.', harder: 'Draw the inside of a room with a window and a tiled floor.',
    }, ['pencil', 'ruler', 'eraser', 'paper'], ['proportion', 'planning', 'line quality'], ['intermediate']),
    lesson('sh-gesture', 'Catch the action', 'Sketch a moving or posing person in a few quick lines.', SCHOOL, {
      warm: ['Line of action', 'One learner poses as if bowling a ball. Others draw just one curve through the body.'],
      main: ['Quick poses', 'Draw five poses of thirty seconds: a line of action, an oval for the ribs, another for the hips, then arms and legs.', 'Draw two poses of two minutes. No erasing.'],
      practise: ['Sketch from life', 'Watch people playing or cooking and catch three actions.'],
      close: ['Most alive', 'Choose the sketch that moves the most and say what makes it move.'],
      easier: 'Bend a wire or wool figure into a pose and draw that.', harder: 'Show the weight: which foot carries the body?',
    }, ['soft pencil or crayon', 'lots of rough paper', 'a watch'], ['line quality', 'observation', 'confidence']),
    lesson('sh-face', 'A face in proportion', 'Place eyes, nose and mouth using simple guide lines.', OLDER, {
      warm: ['Touch and find', 'Touch the top of your head and your chin. Your eyes are about halfway between.'],
      main: ['Guide lines', 'Draw an egg shape. Mark the halfway line for the eyes.', 'Halfway from the eyes to the chin is near the bottom of the nose. The mouth sits a little below that.', 'Leave about one eye’s width between the eyes. Ears sit between the eye line and the nose.'],
      practise: ['Mirror sketch', 'Look in a mirror and adjust the guide lines to your own face. Every face is different.'],
      close: ['Kind eye', 'Say one thing you noticed about your own face that you had not seen before.'],
      easier: 'Use a printed egg shape with the lines marked.', harder: 'Turn the head a little to one side and curve the guide lines.',
    }, ['pencils', 'eraser', 'a mirror'], ['proportion', 'observation', 'shading'], ['beginner', 'intermediate']),
    lesson('sh-pen-hatching', 'Shade with a pen', 'Build greys with lines: hatching, cross-hatching and dots.', OLDER, {
      warm: ['Steady rows', 'Draw a box of slanting lines, evenly spaced, lifting the pen each time.'],
      main: ['Grey scale in ink', 'Make five boxes from pale to dark: fewer lines, closer lines, then a second layer across.', 'Try the same scale with dots.', 'Follow the curve of a pot with curved lines.'],
      practise: ['Ink a small object', 'Sketch a matka or an onion in light pencil. Shade in pen only and rub out the pencil.'],
      close: ['Darkest dark', 'Find your darkest area. Is it where the light cannot reach?'],
      easier: 'Use three greys.', harder: 'Leave out the outline and let the shading show the edge.',
    }, ['a fine black pen', 'pencil and eraser', 'smooth paper', 'an onion or a clay pot'], ['shading', 'patience', 'line quality'], ['intermediate']),
    lesson('sh-sketch-walk', 'Sketch what is around you', 'Make quick outdoor or window sketches with notes, then develop one.', SCHOOL, {
      warm: ['Frame it', 'Make a frame with your fingers and move it until the view feels interesting.'],
      main: ['Three quick views', 'Sit in a safe, shaded spot with the coach, or at a window.', 'Give each view five minutes: big shapes, then the darkest darks, then two details.', 'Write notes on colours, sounds and time of day.'],
      practise: ['Develop one', 'Choose one view and draw it larger, using the notes.'],
      close: ['Tell the place', 'Show the sketch and let others guess where you were.'],
      easier: 'Draw one plant pot or one gate.', harder: 'Include a moving thing: a bird, a cow or a cyclist.',
    }, ['a small sketchbook', 'pencil or pen', 'a hat and water if outdoors'], ['observation', 'planning', 'confidence']),
    lesson('sh-finished-study', 'A finished study', 'Take one subject from small plans to a careful final drawing.', SCHOOL, {
      warm: ['Tiny plans', 'Draw three matchbox-sized plans of your subject and choose one.'],
      main: ['Light to dark', 'Block in the big shapes lightly and check sizes.', 'Add the middle greys everywhere, then the darks, then the sharpest details.', 'Rest a paper under your hand so it does not smudge.'],
      practise: ['Last ten minutes', 'Clean the lightest lights with an eraser. Sharpen edges at the front and soften those behind.'],
      close: ['Sketchbook talk', 'Turn through the month’s pages and point to something that has changed.'],
      easier: 'Choose one simple object on a plain ground.', harder: 'Arrange three objects with overlaps and a patterned cloth.',
    }, ['drawing paper', 'HB, 2B and 4B pencils', 'eraser', 'your subject'], ['planning', 'shading', 'patience'], ['beginner', 'intermediate']),
  ],
  activities: [
    activity('sh-a-parallel', 'Fifty lines', 5, 'Warm up the hand and eye.', ['Rough paper and a pencil.'], ['Draw level lines close together, moving from the elbow.', 'Turn the page and cross them.', 'Finish with a row of circles inside the squares.'], 'Join dots drawn at both edges.', 'Keep the gap between lines the width of a pencil lead.', SCHOOL),
    activity('sh-a-wrong-hand', 'Other hand sketch', 5, 'Slow down and look.', ['One simple object, such as a spoon.'], ['Draw the spoon with the hand you do not write with.', 'Draw it again with your usual hand.', 'Which sketch looked harder at the spoon?'], 'Draw only its outline.', 'Shade with the other hand too.', SCHOOL),
    activity('sh-a-memory', 'Look, hide, draw', 10, 'Hold a picture in the mind.', ['A tray with four objects and a cloth to cover it.'], ['Look for one minute without drawing.', 'Cover the tray and draw what you remember, with positions.', 'Uncover it and add in pen what you missed.'], 'Use two objects.', 'Remember which way each shadow fell.', SCHOOL),
    activity('sh-a-negative', 'Draw the gaps', 10, 'See the shapes between things.', ['A chair or a plant with open spaces.'], ['Do not draw the chair. Draw and shade only the empty shapes you see through it.', 'Step back: the chair appears by itself.'], 'Use a ladder-back or a jug handle.', 'Draw a pair of scissors lying open, by gaps alone, with the coach placing them.', SCHOOL, [], true),
    activity('sh-a-ellipse', 'Cups at eye level', 10, 'Understand how a round rim changes.', ['A steel tumbler or cup.'], ['Look straight at the rim: it is almost a line.', 'Lower the cup in three steps and draw the rim each time. It opens wider.', 'Notice that the ends stay round, never pointed.'], 'Trace the rim shape in the air first.', 'Draw a stack of three bowls.', SCHOOL),
    activity('sh-a-folds', 'Hanging cloth', 15, 'Find a simple pattern in folds.', ['Hang a plain towel from one hook near a window.'], ['Draw the point where it hangs and the three longest folds.', 'Shade the dark side of each fold only.', 'Leave everything else white.'], 'Draw one fold.', 'Hang it from two hooks and draw the curve between.', OLDER),
    activity('sh-a-hand', 'Hands as mittens', 15, 'Simplify a difficult subject.', ['Your own free hand.'], ['Draw the palm as a box and the four fingers together as one shape, like a mitten.', 'Add the thumb as a wedge.', 'Now divide the fingers and mark the knuckles.'], 'Trace your hand and add knuckles and nails.', 'Draw the hand holding a pencil.', OLDER),
    activity('sh-a-eye', 'One big eye', 10, 'Study a small part closely.', ['A mirror and a soft pencil.'], ['Draw the ball of the eye lightly, then lids that wrap round it.', 'Leave a tiny white spot of light.', 'Shade just under the upper lid.'], 'Follow a drawing on the board step by step.', 'Draw it looking to one side.', OLDER),
    activity('sh-a-tone-only', 'No lines allowed', 15, 'Think in light and dark.', ['The side of a soft pencil. A white cup against a dark cloth.'], ['Shade the dark cloth first. Leave the cup as white paper.', 'Add the greys inside the cup.', 'Draw no outline anywhere.'], 'Use an egg on a dark cloth.', 'Do a glass of water.', OLDER),
    activity('sh-a-eraser', 'Draw with an eraser', 10, 'Pull light out of dark.', ['Cover half a page evenly with soft pencil and smooth it with tissue.'], ['Use a clean eraser corner to lift out the light shapes of a lamp, or a moon and clouds.', 'Add the deepest darks with the pencil.'], 'Lift out stars and a moon.', 'Lift out a lit window in a dark street.', SCHOOL),
    activity('sh-a-animal-forms', 'Animals from ovals', 10, 'Build an animal from simple forms.', ['A photo or a real pet at rest.'], ['Draw ovals for the chest, hips and head.', 'Join them with the line of the back and add the legs as tubes.', 'Add fur only where the outline turns.'], 'Draw a sitting cat from two ovals.', 'Draw the same animal walking.', SCHOOL),
    activity('sh-a-tree', 'Tree from the trunk up', 15, 'Draw how a tree really grows.', ['A tree you can see, or a photo.'], ['Start with the trunk and the way it leans. Branches get thinner each time they divide.', 'Group the leaves into three or four big clumps.', 'Shade the underside of each clump.'], 'Draw a bare branch.', 'Show what is behind through the gaps.', SCHOOL),
    activity('sh-a-far-near', 'Near dark, far pale', 10, 'Show distance with pressure alone.', ['A strip of paper and a 2B pencil.'], ['Draw three rows of hills, one behind the other.', 'Press lightly for the far row and firmly for the near one.', 'Add detail to the near row only.'], 'Use two rows.', 'Do it with rooftops.', MIDDLE),
    activity('sh-a-kitchen', 'Five-minute kitchen', 5, 'Catch everyday things quickly.', ['A pan, a ladle or a pressure cooker, cold and on a table.'], ['Set a timer for five minutes.', 'One minute for the big shape, two for the parts, two for the darks.', 'Stop when it rings, finished or not.'], 'Take eight minutes.', 'Do three objects in ten minutes.', SCHOOL),
    activity('sh-a-crop', 'Find the picture', 10, 'Choose what to leave out.', ['Two L-shaped card pieces to make a moving frame, and an old sketch.'], ['Slide the frame over the sketch until a small part looks strong.', 'Mark it, then draw that part again larger.', 'Say what you left out and why.'], 'Use a square frame of one size.', 'Find a tall and a wide picture in the same sketch.', SCHOOL),
    activity('sh-a-upside-face', 'Shapes, not names', 10, 'Copy shapes without naming them.', ['A simple line drawing of a seated person, turned upside down.'], ['Copy it from top to bottom without turning it.', 'Think only "curve, corner, gap".', 'Turn both and compare where a guess crept in.'], 'Cover all but one strip at a time.', 'Use a photo with greys.', OLDER),
    activity('sh-a-story-sketch', 'Sketch a small moment', 15, 'Use a sketch to record a memory.', ['Think of something you saw today.'], ['Draw it in one box: who, where and the main action.', 'Add one object that tells the time of day.', 'Write one line below it.'], 'Draw only the main person.', 'Draw it in three boxes: before, during, after.', SCHOOL),
    activity('sh-a-pet-toy', 'Toy from three sides', 15, 'Understand a form by turning it.', ['A toy car, an auto or an animal toy.'], ['Draw it from the front, the side and above, all the same size.', 'Line up the wheels or feet across the drawings.'], 'Draw the front and the side.', 'Use the three views to draw it from a corner.', MIDDLE),
    activity('sh-a-texture-swap', 'Stone feather', 10, 'Separate form from surface.', ['A feather or a leaf, and a stone to look at.'], ['Draw the outline of the feather.', 'Shade it as if it were made of stone.', 'Now try a stone made of feathers.'], 'Rub a crayon over each surface first.', 'Invent a third material.', MIDDLE),
    activity('sh-a-page-a-day', 'Page plan', 5, 'Set up a sketchbook habit.', ['A small sketchbook.'], ['Write seven simple subjects, one for each day: a key, a shoe, a leaf.', 'Decide where and when you like to draw.', 'Sketch the first one now for three minutes.'], 'Choose three subjects.', 'Choose one subject and draw it seven ways.', SCHOOL),
    activity('sh-a-sketch-swap', 'Ask about a sketch', 5, 'Talk about drawing with useful words.', ['One sketch each, or one with the coach.'], ['Say where your eye goes first.', 'Ask: "What did you look at the longest?"', 'The artist marks one thing to try next.'], 'Point to the darkest place.', 'Use three words from: line, tone, edge, size, gap.', SCHOOL),
  ],
  roadmaps: [
    { id: 'sh-month-1', title: 'Learning to look', ageBands: MIDDLE, weeks: [
      { theme: 'Pencil and simple forms', templateIds: ['sh-pencil-tour', 'sh-basic-forms'] }, { theme: 'Slow edges', templateIds: ['sh-contour'] },
      { theme: 'Light and action', templateIds: ['sh-light-shadow', 'sh-gesture'] }, { theme: 'Out and about', templateIds: ['sh-sketch-walk', 'sh-finished-study'] }] },
    { id: 'sh-month-2', title: 'Form, space and tone', ageBands: OLDER, weeks: [
      { theme: 'Measure and place', templateIds: ['sh-basic-forms', 'sh-measure'] }, { theme: 'Light and ink', templateIds: ['sh-light-shadow', 'sh-pen-hatching'] },
      { theme: 'Streets and faces', templateIds: ['sh-one-point', 'sh-face'] }, { theme: 'A finished study', templateIds: ['sh-finished-study'] }] },
  ],
  observationDimensions: ['observation', 'line quality', 'proportion', 'shading', 'focus', 'confidence'],
  faqDefaults: { learn: 'Looking closely, drawing simple forms, light and shadow, proportion and perspective, with pencil and pen.', bring: 'A small sketchbook, HB, 2B and 4B pencils, an eraser and a sharpener.' },
  opportunities: {
    weekend: ['Sketching walk', 'Light and shadow workshop'], oneToOne: 'One-to-one sketchbook guidance',
    short: ['Two-week pencil shading course', 'Four-week perspective course'],
    seasonal: [{ months: [4, 5], idea: 'Summer sketchbook camp' }, { months: [12, 1], idea: 'Winter outdoor sketching mornings' }],
    advanced: 'Portraits and perspective for older learners', onlineAllowed: true, complementary: ['Painting', 'Calligraphy'],
  },
  welcomeKit: { bring: ['A small sketchbook', 'HB, 2B and 4B pencils', 'Eraser and sharpener'], howClassesRun: 'Each class warms up with lines, studies one way of looking, draws from a real object, and ends with a short talk about the sketches.' },
  review: { reviewer: 'AI-drafted; pending sketching-tutor review', date: '2026-12-23', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    observation: ['Looks up often while drawing', 'Notices small, real details', 'Next: draw what is there, not the idea of it'],
    'line quality': ['Uses light and firm lines on purpose', 'Draws longer, freer lines', 'Next: begin with lighter lines'],
    proportion: ['Checks sizes before adding detail', 'Parts sit in the right place', 'Next: compare height with width'],
    shading: ['Shows where the light comes from', 'Uses a clear range of greys', 'Next: make the darkest part darker'],
    focus: ['Stays with one subject to the end', 'Works quietly and carefully', 'Next: take one more minute to look'],
    confidence: ['Draws without rubbing out first', 'Talks about their choices', 'Next: fill more of the page'],
  },
  parentQuestions: [
    { q: 'How is sketching different from drawing class?', a: 'Sketching is about looking at real things and drawing them with pencil or pen. Drawing class also uses colour and imagination.' },
    { q: 'Should my child rub out mistakes?', a: 'Light first lines need little rubbing out. We often leave them, because they show how the eye found the shape.' },
    { q: 'Which pencils are needed?', a: 'HB, 2B and 4B are enough for the first months.' },
    { q: 'Is copying from photos all right?', a: 'It can help with one skill at a time. Real objects teach more about form and light, so we begin there.' },
    { q: 'How can we help at home?', a: 'Keep a small sketchbook on the table. Five minutes with a spoon or a shoe is a good practice.' },
  ],
  tips: [
    ['One lamp, one side', 'Light from a single side makes shadows easy to see.'],
    ['Keep the first sketch', 'Do not let learners tear out pages. Early pages show how far they have come.'],
    ['Draw too, on your own sheet', 'Sketch beside the learner, never on their page.'],
  ],
  growthIdeas: [
    ['A sketching walk', 'Take a small group to a garden or an old building, with permission and enough adults.'],
    ['Sketchbook swap', 'Once a month learners show one page and tell its story.'],
    ['Teen portrait evenings', 'A weekly hour for older learners who want to draw faces.'],
  ],
  specialisationsOf: {
    shading: ['sh-light-shadow', 'sh-pen-hatching', 'sh-a-tone-only', 'sh-a-eraser'],
    portrait: ['sh-face', 'sh-a-eye', 'sh-a-hand'],
    perspective: ['sh-one-point', 'sh-a-ellipse', 'sh-a-far-near'],
    'outdoor sketching': ['sh-sketch-walk', 'sh-a-tree', 'sh-gesture'],
  },
};
export const sketching = course('sh', base, extras);
