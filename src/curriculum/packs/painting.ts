// Painting course v1. AI-drafted 23 Dec 2026, content review pending with a painting tutor (not separately approved).
// Poster colour, watercolour and acrylic with materials from any stationery shop. Folk styles are named by their community.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { ALL, CHILD, course, lesson, MIDDLE, OLDER, SCHOOL, YOUNG, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.painting, version: 2,
  theme: { accent: 'peach', mood: ['Colourful', 'Peach', 'Free'] },
  avatarProps: ['brush', 'palette', 'easel'],
  copy: {
    headlines: [['One brush.', 'A thousand colours.'], ['Dip, dab, dream.', 'Paint it your way.'], ['Little brushes.', 'Bright worlds.']],
    roadmapTitle: 'A month of colour awaits.', monthTheme: 'colour',
  },
  sessionTemplates: [
    lesson('pt-meet-brush', 'Meet the brush', 'Hold, load, wipe and rinse a brush, and make four kinds of mark.', YOUNG, {
      warm: ['Dry brush dance', 'Without paint, brush the back of your hand: tip only, then the whole side.', 'Say "tip" and "tummy" of the brush.'],
      main: ['Four marks', 'Show the order: dip, wipe on the rim, paint, rinse, dab on the cloth.', 'Paint a row each of dots, thin lines, thick lines and dabs in one colour.', 'Change colour only after a full rinse.', 'Brushes and fingers stay out of mouths. The coach uses non-toxic, water-based colours and keeps drinking water on another table.'],
      practise: ['Marks garden', 'Turn the marks into a garden: thin lines for stems, dabs for petals, dots for seeds.'],
      close: ['Brush bath', 'Wash brushes in clean water, shape the tip and lay them flat to dry.', 'Each child shows the mark they liked making.'],
      easier: 'Use one thick brush and two marks.', harder: 'Go from thin to thick in a single stroke by pressing slowly.',
    }, ['poster colours', 'one thick and one thin round brush', 'two water cups', 'cotton cloth', 'thick paper'], ['brush control', 'care of materials']),
    lesson('pt-new-colours', 'Two colours make a third', 'Mix orange, green and purple from red, yellow and blue, and record each mix.', CHILD, {
      warm: ['Guess first', 'Place a drop of yellow and a drop of blue side by side. Ask what happens when they meet.'],
      main: ['Mixing chart', 'Start with the lighter colour and add the darker one a little at a time.', 'Paint three circles in a row: colour one, colour two, and the new colour between them.', 'Repeat for red with yellow, and red with blue.', 'For a clear purple use a pinkish red such as crimson, not scarlet, and add the blue a drop at a time.'],
      practise: ['Mixed fruit basket', 'Paint an orange, a green guava and purple jamuns using only colours mixed today.'],
      close: ['Name your colour', 'Give your favourite mix a name and write or dictate it below the patch.'],
      easier: 'Mix only yellow and blue, with fingers if a brush is hard to hold.', harder: 'Make five greens in a row, from almost yellow to almost blue.',
    }, ['red, yellow and blue poster colours', 'an old plate for mixing', 'brushes', 'water', 'paper'], ['colour mixing', 'curiosity']),
    lesson('pt-light-dark', 'Light to dark', 'Make one colour lighter with white and darker with a touch of its opposite, in even steps.', SCHOOL, {
      warm: ['Shade spotting', 'Find three shades of one colour in the room and put them in order.'],
      main: ['Five-step strip', 'Draw five boxes. Paint plain red, orange or green in the middle one.', 'Add white in small dots for the two lighter boxes.', 'For the two darker boxes add a very little of its opposite, not black: green into red, blue into orange, red into green.'],
      practise: ['One-colour hills', 'Paint four hills one behind another: the palest far away, the darkest in front.'],
      close: ['Squint test', 'Half close your eyes. Can you still tell every hill apart?'],
      easier: 'Paint three steps and two hills.', harder: 'Paint a whole scene, sky and trees too, in shades of one colour.',
    }, ['red, orange or green poster colour', 'white', 'its opposite colour', 'brushes', 'mixing plate'], ['colour mixing', 'tone', 'patience'], ['beginner', 'intermediate']),
    lesson('pt-watercolour-sky', 'Watercolour skies', 'Lay a smooth wash and let two colours run into each other on wet paper.', SCHOOL, {
      warm: ['Wet or damp?', 'Brush water on a scrap. Tilt it to the light: a pool is too wet, an even shine is ready.'],
      main: ['Evening sky wash', 'Tape the paper edges to a board. Wet the sky area evenly with clean water.', 'Brush yellow near the bottom, then orange above it. Leave a finger-wide band of clean wet paper, then brush blue at the top.', 'Tilt the board only until the edges soften. Orange and blue mixed together turn grey.', 'To go further: while the wash is still damp, lift out soft clouds with a dry tissue.'],
      practise: ['Dark shapes in front', 'While the sky dries, practise dark rooftops, trees and birds on scrap paper.', 'When it is fully dry, paint them in front with a small brush. In damp weather, do it in the next class.'],
      close: ['Lift the tape', 'Peel the tape slowly for a clean edge. Say what the water did by itself.'],
      easier: 'Use one colour that fades from strong to pale.', harder: 'Plan where the darkest shape stands so that the brightest sky is behind it.',
    }, ['watercolours', 'thick paper', 'a big and a small brush', 'a board', 'paper tape', 'two water cups', 'tissue'], ['water control', 'patience', 'colour mixing'], ['beginner', 'intermediate']),
    lesson('pt-still-fruit', 'Paint a fruit that looks round', 'Show light, middle and shadow on a real fruit with three tones of paint.', OLDER, {
      warm: ['Where is the light?', 'Put a fruit by a window. Point to its brightest spot, its darkest side and its shadow on the table.'],
      main: ['Three tones', 'Draw the outline lightly. Mix a light, a middle and a dark tone of the fruit colour first.', 'Paint the middle tone everywhere but the brightest spot, then the dark side, then the light.', 'Follow the curve of the fruit with the brush.'],
      practise: ['Ground it', 'Paint the shadow touching the fruit, darkest where they meet, and one plain background colour.'],
      close: ['Step back', 'Look from three steps away and name one place where it looks round.'],
      easier: 'Use two tones, light and dark, on a lemon or an orange.', harder: 'Add a second fruit that overlaps and reflects a little colour.',
    }, ['a real fruit', 'poster or acrylic colours', 'flat and round brushes', 'thick paper', 'pencil'], ['tone', 'observation', 'brush control'], ['beginner', 'intermediate']),
    lesson('pt-warli', 'Warli village scene', 'Paint a busy village scene with triangles, circles and lines, as the Warli people of Maharashtra do.', SCHOOL, {
      warm: ['Two-triangle people', 'Draw two triangles tip to tip for a body, a circle head, and thin line arms and legs.'],
      main: ['Plan and paint', 'Look at pictures of Warli walls and talk about who paints them and why: harvests, weddings, daily work.', 'Paint brown paper with an earth colour if it is pale, and let it dry.', 'With a thin brush and white paint, add people doing three different jobs.'],
      practise: ['Fill the village', 'Add a hut, a tree, animals and a spiral of dancers. Keep every figure small and simple.'],
      close: ['Read the wall', 'Tell the story of one small figure in your painting.'],
      easier: 'Draw with a white crayon first, then paint two figures.', harder: 'Paint a full spiral dance with figures that turn with the curve.',
    }, ['brown paper', 'white poster colour', 'thin brush', 'earth-red colour', 'two or three pictures of Warli wall paintings'], ['brush control', 'ideas', 'patience']),
    lesson('pt-madhubani', 'Madhubani fish', 'Use double outlines and fine patterns in the style of Mithila painting from Bihar.', OLDER, {
      warm: ['Pattern sampler', 'Fill four small boxes: slanting lines, dots, scales and crossed lines.'],
      main: ['Double line fish', 'Look at Mithila paintings and notice the big eye, the double border and that no space stays empty.', 'Draw a large fish in pencil. Go over it with two dark lines close together.', 'Fill between the two lines with tiny slanting strokes.'],
      practise: ['Bright filling', 'Divide the body into bands. Give each its own pattern and one flat bright colour.', 'Add a border of leaves or waves.'],
      close: ['Pattern count', 'Count how many patterns you used and point to your steadiest one.'],
      easier: 'Use a printed fish outline and three patterns.', harder: 'Paint two fish in a circle with a patterned pond around them.',
    }, ['thin black pen or fine brush', 'bright poster colours', 'thick paper', 'two pictures of Mithila paintings', 'pencil'], ['brush control', 'patience', 'observation'], ['intermediate']),
    lesson('pt-acrylic-layers', 'Acrylic in layers', 'Build a painting from back to front, letting each layer dry before the next.', OLDER, {
      warm: ['Cover test', 'Paint a light stripe over a dry dark one. Notice that acrylic covers what is below it.'],
      main: ['Back, middle, front', 'Choose a simple place: a beach, a hill road or your street.', 'Paint the far background with a wide brush and let it dry for a few minutes.', 'Add the middle shapes, let them dry, then the closest shapes.'],
      practise: ['Details last', 'With a small brush add light edges, windows, leaves or people.'],
      close: ['Clean at once', 'Wash brushes with soap before the paint sets. Name the layer you enjoyed most.'],
      easier: 'Use two layers and big shapes only.', harder: 'Use thicker paint in front and thinner paint behind to show distance.',
    }, ['acrylic colours', 'canvas board or thick card', 'wide and small brushes', 'soap and water', 'old shirt'], ['planning', 'brush control', 'colour mixing'], ['intermediate']),
    lesson('pt-print-play', 'Print with everyday things', 'Print shapes with vegetables, leaves and lids, and build a picture from the prints.', YOUNG, {
      warm: ['What shape does it leave?', 'Press a dry lid, leaf and sponge on the hand or a cloth and guess each print.'],
      main: ['Press and lift', 'The coach cuts lady’s finger, potato and onion before class.', 'Spread thin paint on a plate. Press the cut side in it, press on paper, lift straight up.', 'Make a row of prints with each thing.', 'Use only big lids that cannot fit in a mouth. The coach counts them out and back in.'],
      practise: ['Print a picture', 'Lady’s finger prints become flowers, lids become wheels, leaves become trees. Add lines with a brush.'],
      close: ['Print detective', 'Point to a print and let the others guess what made it.'],
      easier: 'Use one vegetable and one colour.', harder: 'Print a repeating pattern to make wrapping paper.',
    }, ['cut vegetables', 'fallen leaves', 'jar lids wider than your palm', 'a sponge', 'poster colours on plates', 'large paper'], ['curiosity', 'ideas', 'care of materials']),
    lesson('pt-feeling-abstract', 'Paint a feeling', 'Choose colours, marks and space on purpose to show a mood, with no objects.', ALL, {
      warm: ['Colour and mood', 'Name a colour for calm, one for excited and one for sleepy. There is no wrong answer.'],
      main: ['Listen and paint', 'Play or hum two slow minutes of music. Paint only lines, dabs and shapes that fit it.', 'Change to something quick and paint on a second sheet.'],
      practise: ['Pick and finish', 'Choose the stronger sheet. Add one more colour and decide what to leave empty.'],
      close: ['Title only', 'Give the painting a title. Others say what mood they see before the painter speaks.'],
      easier: 'Use fingers and two colours.', harder: 'Limit yourself to three colours and one repeated mark.',
    }, ['any paints', 'brushes, sponge or fingers', 'two sheets each', 'music or a hummed tune'], ['ideas', 'confidence', 'colour mixing']),
    lesson('pt-finish-show', 'My finished painting', 'Plan, paint and present one complete picture using skills from the month.', ALL, {
      warm: ['Look back', 'Spread out this month’s sheets. Choose one mix and one kind of mark to use again.'],
      main: ['Plan small, paint big', 'Make a small plan first. Ages 3 to 5 skip the plan: they tell the coach what they want to paint and point to where it goes.', 'Paint the background, then the big shapes, then the details.', 'The coach asks questions, and leaves the brush to the child.'],
      practise: ['Finishing touches', 'Check the edges and empty corners. Add a name on the back and a title card.'],
      close: ['Room gallery', 'Clip the paintings to a string. Each painter says one choice they made.'],
      easier: 'Paint one big thing on a plain background.', harder: 'Paint the same place in two different kinds of light.',
    }, ['thick paper or canvas board', 'paints', 'brushes', 'string and clips'], ['planning', 'confidence', 'brush control']),
  ],
  activities: [
    activity('pt-a-rinse-relay', 'Rinse, dab, dip', 5, 'Keep colours clean by washing the brush well.', ['Put two water cups, a cloth and two bright colours at each place.'], ['Paint a yellow dot, then rinse in cup one, rinse in cup two and dab on the cloth.', 'Paint a red dot. Check the next yellow dot: is it still clean yellow?', 'Repeat four times.'], 'Give each colour its own brush.', 'Go from the darkest colour to the lightest without spoiling it.', YOUNG),
    activity('pt-a-blow', 'Blow a tree', 10, 'See how runny paint moves.', ['Thin some brown paint with water. Give each child their own straw.'], ['Drop a small pool of paint near the bottom of the page.', 'Blow gently through the straw, close to the paper, to push branches upwards. Blow out only.', 'Three short puffs, then breathe normally. Stop and sit if you feel dizzy.', 'Dab leaves with a fingertip.'], 'Tilt the paper instead of blowing.', 'Make two trees that lean towards each other.', MIDDLE),
    activity('pt-a-resist', 'Secret crayon picture', 10, 'Discover that wax pushes water away.', ['White or light crayons, watery paint, thick paper.'], ['Draw stars, waves or a message, pressing hard with a white crayon.', 'Brush watery blue paint over the whole sheet and watch the drawing appear.'], 'The coach draws the secret and the child paints over it.', 'Plan a night scene where the crayon shows only the lights.', CHILD),
    activity('pt-a-salt', 'Salt sparkle', 10, 'Make texture with watercolour and salt.', ['Kitchen salt in a small bowl, watercolours, thick paper.'], ['Paint a strong wet patch of blue or purple.', 'While it shines, sprinkle a small pinch of salt.', 'Leave it flat until dry, then brush the salt off and look at the pattern.'], 'Do one small patch the size of a palm.', 'Use it for snow, stars or sea foam in a planned picture.', SCHOOL),
    activity('pt-a-fold', 'Butterfly fold', 5, 'Make a matching pattern with a fold.', ['Fold sheets in half and open them again.'], ['Drop two or three blobs of paint on one side of the fold.', 'Close the paper, press and smooth it outwards from the fold.', 'Open it and say what you see.'], 'The coach helps to press.', 'Paint half a face or a pot so the fold completes it.', YOUNG),
    activity('pt-a-sponge-clouds', 'Sponge clouds', 10, 'Dab instead of brushing for soft edges.', ['Cut an old sponge into pieces as big as a child’s palm. The coach counts them out and back in. Put white, pale blue and a little grey on a plate.'], ['Paint or use blue paper as a sky.', 'Dab white with a nearly dry sponge, lightly and close together.', 'Add a little grey below each cloud.'], 'Use only white on blue paper.', 'Make small clouds low down and large ones high up for distance.', CHILD),
    activity('pt-a-match', 'Match this colour', 10, 'Mix a colour to match a real thing.', ['Collect a leaf, a brick piece, a cloth and a fruit.'], ['Choose one object. Name the colours you think are in it.', 'Mix, paint a small patch and hold it next to the object.', 'Adjust twice, saying what it needs: lighter, warmer or duller.'], 'Choose a bright, single-colour object.', 'Match both the light side and the shadow side.', SCHOOL),
    activity('pt-a-no-brush', 'No brush today', 10, 'Find new tools for making marks.', ['Offer cotton buds, an old toothbrush, crumpled paper, a leaf stem and card strips.'], ['Try every tool in one colour and label the marks.', 'Choose two tools and paint grass, rain or fur with them.'], 'Offer two tools.', 'Paint a whole animal without any brush.', ALL),
    activity('pt-a-skin', 'The colour of me', 15, 'Mix your own skin tone with care and respect.', ['White, yellow, red, brown and a little blue. A small mirror.'], ['Start with brown and white, then add small touches of yellow or red.', 'Test a dot on paper next to your hand. Adjust.', 'Paint your hand shape with your own mix and give the colour a kind name.'], 'The coach mixes a base and the child adjusts it.', 'Mix a lighter and a darker tone for the shadows between fingers.', SCHOOL),
    activity('pt-a-one-brush', 'Leaf in one stroke', 5, 'Press and lift to change the width of a stroke.', ['A round brush that comes to a point, runny paint.'], ['Touch the tip, press as you move, then lift to a point: one leaf.', 'Make ten leaves along a stem, left and right.'], 'Draw a leaf-shaped line to follow.', 'Paint a bamboo stalk with leaves in groups of three.', SCHOOL),
    activity('pt-a-dot-picture', 'Dots only', 15, 'Build a picture from dots of pure colour.', ['Cotton buds and four colours. A light pencil outline of a fruit or fish.'], ['Fill the shape with dots that do not touch.', 'Put two colours of dots side by side in the shadow part.', 'Look from across the room: what happens to the dots?'], 'Use fingertips and a big shape.', 'Show light and shadow only by how close the dots are.', ALL),
    activity('pt-a-rangoli-paint', 'Painted rangoli', 15, 'Plan a pattern that repeats around a centre.', ['Draw a circle cut into eight parts on paper.'], ['Paint one shape in one part, then the same shape in all eight.', 'Work outwards from the centre, one ring at a time.', 'Finish with dots where the lines meet.'], 'Use four parts and stamps.', 'Swap two colours in every other part.', CHILD),
    activity('pt-a-stone', 'Painted stones', 20, 'Let the shape of a stone suggest a picture.', ['Wash and dry smooth stones bigger than a child’s fist. Use acrylic or poster colour.'], ['Turn the stone around until you see an animal, a fruit or a house in it.', 'Paint a base colour on top and let it dry.', 'Add eyes, spots or windows with a cotton bud.'], 'Paint one colour and add two dot eyes.', 'Paint a set of stones that tell a short story.', ALL),
    activity('pt-a-negative', 'Leaf shadow spray', 15, 'See the shape around an object.', ['Fresh leaves, watery paint, an old toothbrush, newspaper on the table and an old shirt.'], ['Lay a leaf flat on paper.', 'Hold the brush low with the bristles pointing down at the paper, away from every face.', 'Pull your thumb across it towards you, so that the paint flies away from you. One child sprays at a time.', 'Lift the leaf to see its clean shape. Move it and try a second colour.'], 'Dab around the leaf with a sponge.', 'Overlap three leaves and spray after removing each one.', SCHOOL),
    activity('pt-a-warm-cool', 'Warm side, cool side', 15, 'Sort colours into warm and cool and see how each feels.', ['Fold a sheet in two and draw the same simple tree on both sides.'], ['Paint one side with reds, oranges and yellows only.', 'Paint the other side with blues, greens and purples only.', 'Say what time of day or weather each side feels like.'], 'Sort coloured scraps into two piles first.', 'Add one small cool spot to the warm side and notice where your eye goes.', SCHOOL),
    activity('pt-a-big-floor', 'Big floor painting', 20, 'Paint large with the whole arm.', ['Tape old newspaper or chart paper to the floor. Put paint in wide bowls and use thick brushes.'], ['Kneel at the edge or stand beside the paper, never on wet paint. Bare feet, no socks.', 'Paint long curves without stopping, using your whole arm. The coach wipes every spill at once.', 'Choose three spaces between the curves and fill them with colour.'], 'Paint with sponges.', 'Two painters work from opposite ends and join in the middle.', ALL),
    activity('pt-a-water-paint', 'Water painting outside', 5, 'Practise big strokes with no mess.', ['A cup of water and a thick brush. A dry, shaded wall, floor or slate.'], ['Paint lines, circles and your name with water.', 'Watch which one dries first and paint it again.'], 'Paint only up and down lines.', 'Finish a face before the first eye dries.', YOUNG),
    activity('pt-a-reflection', 'Boat and its reflection', 20, 'Paint a reflection in still water.', ['Thick paper folded across the middle. Watercolours or thin poster colour.'], ['Paint a boat and hills above the fold with wet paint, a small part at a time.', 'Fold and press after each part to print the reflection.', 'Brush a few level lines of pale blue across the lower half.'], 'Use one boat and one colour.', 'Paint the reflection by hand, slightly darker and broken by ripples.', OLDER),
    activity('pt-a-thumbnail', 'Three tiny plans', 10, 'Try ideas small before painting big.', ['Draw three boxes the size of a matchbox.'], ['Choose one subject, such as a tea stall.', 'Plan it three ways: from close, from far and from above. Use two minutes for each.', 'Pick one and say why.'], 'Plan two ways: near and far.', 'Mark the lightest and darkest place in each plan.', OLDER),
    activity('pt-a-limited', 'Two colours and white', 20, 'Do more with less paint.', ['Give one warm and one cool colour, for example orange and blue, and white.'], ['Mix a row of at least six colours from these.', 'Paint a simple street or kitchen corner with only these mixes.'], 'Paint shapes instead of a scene.', 'Keep the brightest mix for one place only.', OLDER),
    activity('pt-a-postcard', 'Festival postcard', 15, 'Paint a small, clear picture for someone.', ['Cut card to postcard size. Think of a festival your family enjoys.'], ['Choose one symbol: a diya, a kite, a star, a moon or colours.', 'Paint it large, let it dry and add a border.', 'Write or dictate a greeting on the back.'], 'Use a fingerprint pattern for the border.', 'Leave the paper white for the light instead of painting it.', ALL),
    activity('pt-a-kind-words', 'Two things I notice', 5, 'Talk about paintings kindly and clearly.', ['Put two or three paintings on the wall.'], ['Each viewer says one thing they see and one choice they like.', 'The painter says what they want to try next time.'], 'Point and name a colour you like.', 'Ask the painter one question that begins with "How".', ALL),
  ],
  roadmaps: [
    { id: 'pt-month-1', title: 'First colours', ageBands: YOUNG, weeks: [
      { theme: 'Meet the brush', templateIds: ['pt-meet-brush'] }, { theme: 'Two colours make a third', templateIds: ['pt-new-colours'] },
      { theme: 'Print and feel', templateIds: ['pt-print-play', 'pt-feeling-abstract'] }, { theme: 'My first show', templateIds: ['pt-finish-show'] }] },
    { id: 'pt-month-2', title: 'Colour and story', ageBands: MIDDLE, weeks: [
      { theme: 'Mix with a plan', templateIds: ['pt-new-colours', 'pt-light-dark'] }, { theme: 'Water and sky', templateIds: ['pt-watercolour-sky'] },
      { theme: 'Village stories', templateIds: ['pt-warli'] }, { theme: 'Paint and present', templateIds: ['pt-finish-show', 'pt-feeling-abstract'] }] },
    { id: 'pt-month-3', title: 'Light, layers and pattern', ageBands: OLDER, weeks: [
      { theme: 'Light and dark', templateIds: ['pt-light-dark', 'pt-still-fruit'] }, { theme: 'Working in layers', templateIds: ['pt-watercolour-sky', 'pt-acrylic-layers'] },
      { theme: 'Patterns from Mithila', templateIds: ['pt-madhubani'] }, { theme: 'A finished painting', templateIds: ['pt-finish-show'] }] },
  ],
  observationDimensions: ['brush control', 'colour mixing', 'ideas', 'patience', 'care of materials'],
  faqDefaults: { learn: 'Using a brush, mixing colours, painting light and shadow, and finishing pictures of their own, step by step.', bring: 'An old shirt or apron, two brushes, basic colours and a small cloth. The coach can tell you the paper size.' },
  opportunities: {
    weekend: ['Folk painting morning', 'Parent and child painting hour'], oneToOne: 'One-to-one painting guidance',
    short: ['Two-week watercolour course', 'Four-week folk painting course'],
    seasonal: [{ months: [4, 5], idea: 'Summer painting camp' }, { months: [10, 11], idea: 'Festival card painting workshop' }],
    advanced: 'Acrylic painting course for older learners', onlineAllowed: true, complementary: ['Drawing', 'Craft'],
  },
  welcomeKit: { bring: ['An old shirt or apron', 'Two brushes, one thick and one thin', 'Basic colours and a cloth'], howClassesRun: 'Each class warms up the hand and eye, paints one main idea, gives time to try it freely, and ends with cleaning up and sharing.' },
  review: { reviewer: 'AI-drafted; pending painting-tutor review', date: '2026-12-23', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    'brush control': ['Loads and wipes the brush well', 'Makes thin and thick strokes on purpose', 'Next: a lighter touch with the tip'],
    'colour mixing': ['Mixes a new colour step by step', 'Knows what a colour needs next', 'Next: add dark colours in tiny amounts'],
    ideas: ['Tells a clear story in paint', 'Tries an idea of their own', 'Next: fill the background too'],
    patience: ['Waits for a layer to dry', 'Works on details without rushing', 'Next: slow down near the edges'],
    'care of materials': ['Rinses the brush between colours', 'Leaves the table clean', 'Next: lay brushes flat to dry'],
  },
  parentQuestions: [
    { q: 'Are the paints safe for my child?', a: 'Ask the coach which paints are used and look for "non-toxic" on the label. Paints are not for tasting, and hands are washed after class. Tell the coach about any skin allergy.' },
    { q: 'Do the colours come off clothes?', a: 'Most poster colour washes out if rinsed soon. Acrylic does not come off once dry, so please send an old shirt or apron.' },
    { q: 'My child paints everything brown. Is that a problem?', a: 'No. It happens when many colours meet, and it is how children find out about mixing. Clean water and two colours at a time help.' },
    { q: 'Should my child be able to draw first?', a: 'No. Painting starts with marks and colours. Drawing grows alongside it.' },
    { q: 'What can we do at home?', a: 'Keep a brush, water and two colours within reach, and ask "Tell me about it" instead of "What is it?"' },
  ],
  tips: [
    ['Wash before you mix', 'Two water cups, one for the first rinse and one for the last, keep colours bright.', 'new first steady'],
    ['Tape the paper down', 'Taped edges stop thin paper from curling and leave a neat border.', 'first steady'],
    ['Let paintings dry before they travel', 'Plan the last ten minutes for drying, and send paintings home in the next class.', 'first steady'],
    ['Three colours and white', 'Red, yellow, blue and white mix into all you need for a first month.', 'new'],
    ['Cover the floor before class', 'Old newspaper, a bucket for dirty water and a cloth save a long clean-up.', 'new first'],
    ['Plan where wet work dries', 'With two classes in a row, the first set of paintings needs a line or a shelf.', 'growing'],
    ['Mix a big jar once', 'Ready-mixed colours for the day save time when groups follow each other.', 'growing'],
  ],
  homeTasks: [
    ['3-5 6-8', 'brush control', 'Paint five long lines with a wet brush on old paper.'],
    ['3-5 6-8', 'colour mixing', 'Mix two colours and give the new one a funny name.'],
    ['3-5 6-8', 'ideas', 'What would a blue elephant eat? Paint the answer.'],
    ['3-5 6-8 9-12 13+', 'care of materials', 'Rinse your brush until the water stays clear.'],
    ['3-5 6-8 9-12 13+', 'patience', 'Let one colour dry before you add the next.'],
    ['6-8 9-12 13+', 'brush control', 'Paint a thin line, a thick line and a thin one again.'],
    ['6-8 9-12 13+', 'colour mixing', 'Make five shades from one colour and white.'],
    ['9-12 13+', 'ideas', 'Look round your room and sketch three things to paint.'],
    ['9-12 13+', 'care of materials', 'Lay your brushes flat to dry and close each colour.'],
    ['9-12 13+', 'patience, brush control', 'Paint a small sky slowly, from dark to light.'],
  ],
  growthIdeas: [
    ['A small wall show', 'Hang one painting by each learner at the end of the month and invite families for tea.'],
    ['Folk painting weekend', 'Offer one morning on Warli or Mithila painting, with the story of the people who paint it.'],
    ['Paint with a parent', 'A child and a grown-up share a sheet of paper for an hour.'],
  ],
  specialisationsOf: {
    watercolour: ['pt-watercolour-sky', 'pt-a-salt', 'pt-a-resist', 'pt-a-reflection'],
    'acrylic painting': ['pt-acrylic-layers', 'pt-still-fruit', 'pt-a-stone', 'pt-a-limited'],
    'poster colour': ['pt-new-colours', 'pt-light-dark', 'pt-a-match', 'pt-a-warm-cool'],
    'folk painting': ['pt-warli', 'pt-madhubani', 'pt-a-rangoli-paint'],
  },
};
export const painting = course('pt', base, extras);
