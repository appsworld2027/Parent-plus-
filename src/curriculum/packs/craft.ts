// Craft course v1. AI-drafted 23 Dec 2026, content review pending with a craft tutor (not separately approved).
// Paper, clay, thread and clean waste from home. Children's scissors only; no blades, hot glue, flame or loose small beads.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { ALL, CHILD, course, lesson, MIDDLE, OLDER, SCHOOL, YOUNG, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.craft, version: 1,
  theme: { accent: 'gold', mood: ['Handmade', 'Gold', 'Playful'] },
  avatarProps: ['palette', 'ribbon', 'star'],
  copy: {
    headlines: [['Fold it. Cut it.', 'Make it yours.'], ['Busy hands.', 'Bright ideas.'], ['Something old.', 'Something new.']],
    roadmapTitle: 'A month of making awaits.', monthTheme: 'making',
  },
  sessionTemplates: [
    lesson('cr-tear-paste', 'Tear and paste a picture', 'Tear paper with control and paste it to fill a shape.', YOUNG, {
      warm: ['Finger wake-up', 'Pinch each finger to the thumb. Tear a strip of old newspaper as slowly as you can.'],
      main: ['Fill the fish', 'Draw a big fish on card.', 'Tear coloured paper into thumb-sized bits, using both hands close together.', 'Put a little glue on the card, then press the bits on, edge over edge like scales.'],
      practise: ['Water world', 'Tear long wavy strips for water and weeds. Add an eye with a crayon.'],
      close: ['Glue-lid check', 'Close the glue, pick up five scraps each and show your fish.'],
      easier: 'The coach starts each tear and the child finishes it.', harder: 'Tear along a drawn curve to make the fins.',
    }, ['old coloured paper or magazines', 'glue', 'card', 'crayon'], ['hand skills', 'focus']),
    lesson('cr-scissor-skills', 'Scissor skills', 'Cut along straight, curved and zigzag lines safely.', CHILD, {
      warm: ['Safe scissors talk', 'The coach shows it: sit down to cut, thumb on top, blades away from the body, pass the handle first.', 'Open and shut like a slow crocodile, without paper.'],
      main: ['Three roads', 'Ages 3 to 5: snip fringes, then cut one short straight line. Others: straight, then a gentle curve, then a zigzag.', 'Turn the paper, not the scissors. Left-handed children need left-handed scissors and hold the paper in the right hand.'],
      practise: ['Road picture', 'Paste the cut strips as roads and hills and add a small paper house.'],
      close: ['Park the scissors', 'Shut the scissors, put them in the box and count them together.'],
      easier: 'Snip short fringes on the edge of a strip.', harder: 'Cut a spiral from the outside to the centre and hang it.',
    }, ['round-tip children’s scissors', 'paper strips with drawn lines', 'glue'], ['hand skills', 'safe use of tools', 'patience']),
    lesson('cr-fold-start', 'First folds', 'Fold neatly, edge to edge, and make a dog face from a square and a boat from a rectangle.', SCHOOL, {
      warm: ['Edge to edge', 'Match two corners, hold with one hand and press the fold with a fingernail.', 'Open it: is the line straight?'],
      main: ['Dog face, then boat', 'Fold a square corner to corner into a triangle. Bend both side corners down for ears and draw a face.', 'Boat: fold a rectangle in half, short edges together, fold at the top. Bring both top corners down to the middle.', 'Fold the bottom strip up on each side: you have a hat. Open the hat and press it flat the other way into a square.', 'Fold the bottom corner up, front and back. Open again and press flat into a square. Hold the two top points and pull them gently apart.'],
      practise: ['Test and fix', 'Float the boat in a bowl of water. Refold any edge that opened.'],
      close: ['Teach one fold', 'Show someone one fold without touching their paper.'],
      easier: 'Make only the dog face, with a large square.', harder: 'Make the boat from paper half the size.',
    }, ['square and rectangle papers, old newspaper works', 'crayons', 'a bowl of water'], ['following steps', 'neatness', 'patience']),
    lesson('cr-clay-pot', 'Pinch pot', 'Shape a ball of clay into a small pot with even walls.', ALL, {
      warm: ['Roll and press', 'Roll a ball between the palms, then a snake on the table.'],
      main: ['Pinch and turn', 'Hold a lemon-sized ball. Press a thumb into the middle, not all the way through.', 'Pinch the wall gently and turn a little. Pinch, turn, pinch, turn.', 'Smooth cracks with a damp finger.'],
      practise: ['Decorate', 'Press patterns with a leaf, a comb or the handle of a spoon. Add a coil around the rim.'],
      close: ['Drying shelf', 'Put your pot in the shade with a name slip. It needs two or three days to dry.', 'Wash hands in a bucket, not the sink, and wipe the floor dry at once.'],
      easier: 'Use soft dough and make a shallow bowl.', harder: 'Join a handle: scratch both parts, wet them and press.',
    }, ['natural clay, or home-made dough after checking for a wheat allergy', 'water', 'a leaf, a comb and a big spoon', 'old newspaper'], ['hand skills', 'patience', 'ideas']),
    lesson('cr-best-waste', 'New life for a box', 'Plan and build something useful from clean waste.', SCHOOL, {
      warm: ['What could it be?', 'Hold up a carton. Each child names a different thing it could become.'],
      main: ['Plan, then build', 'Draw your idea: a pen stand, a phone rest or a small shelf.', 'Mark where to cut. The coach cuts any thick card.', 'Join parts with paper tape first, test it, then glue.'],
      practise: ['Cover and finish', 'Cover it with old wrapping paper or cloth. Check that it stands on its own.'],
      close: ['Show how it works', 'Tell what it was, what it is now and one thing you changed on the way.'],
      easier: 'Cover a clean round tin that has a smooth rim to make a pen stand.', harder: 'Add a drawer or a lid that opens and shuts.',
    }, ['clean cartons and tubes', 'paper tape and glue', 'children’s scissors', 'old cloth or paper'], ['ideas', 'problem solving', 'following steps']),
    lesson('cr-weaving', 'Over and under', 'Weave paper strips, then wool, in an over-under pattern.', SCHOOL, {
      warm: ['Finger weaving', 'Lace the fingers of both hands and say "over, under, over, under".'],
      main: ['Paper mat', 'Fold a sheet and cut slits from the fold, leaving a border. The coach checks each one.', 'Weave the first strip over, under. Start the next strip the opposite way.', 'Push the strips up snug.'],
      practise: ['Card loom', 'Wind wool around a notched card. Weave a second colour through with a taped end, no needle needed.'],
      close: ['Pattern check', 'Find a place where the pattern slipped and say how you would mend it.'],
      easier: 'Weave wide ribbons through a plastic basket or tray.', harder: 'Weave over two, under one, and start each new row one strip further along. The pattern climbs like stairs.',
    }, ['coloured paper', 'children’s scissors', 'wool', 'thick card with notches'], ['patience', 'following steps', 'neatness'], ['beginner', 'intermediate']),
    lesson('cr-puppet', 'Paper bag puppet', 'Make a puppet with a moving mouth and give it a voice.', CHILD, {
      warm: ['Hand talk', 'Make your hand open and shut like a mouth and say hello in a squeaky voice.'],
      main: ['Build the face', 'Lay a paper bag flat. The folded bottom is the face.', 'Glue on paper eyes, ears and a nose above the fold, and a tongue below it. The coach stays near while children cut.', 'Leave space for your hand.'],
      practise: ['Dress and name', 'Add wool hair, paper clothes or a tail. Decide the puppet’s name and what it likes.'],
      close: ['Puppet hello', 'The puppets greet each other and thank their makers.'],
      easier: 'Use an old sock with stuck-on paper eyes.', harder: 'Make a pair of puppets for a two-line play.',
    }, ['paper bags or old envelopes', 'coloured paper', 'wool', 'glue', 'children’s scissors, with the coach near'], ['ideas', 'hand skills', 'confidence']),
    lesson('cr-paper-lantern', 'Paper lantern', 'Measure, fold and cut a hanging lantern for a festival.', MIDDLE, {
      warm: ['Fold and guess', 'Fold a strip twice, snip one corner with the coach watching, and guess how many holes appear.'],
      main: ['Make the lantern', 'Fold a sheet longways. Rule a line two fingers from the open edge.', 'Cut from the fold up to the line, one finger apart.', 'Open, roll into a tube and glue. Add a paper handle.'],
      practise: ['Light without fire', 'Put yellow paper inside to glow like a lamp. Decorate the two bands.'],
      close: ['Hang the row', 'Hang all the lanterns on one string and notice how each differs.'],
      easier: 'Cut only five wide slits.', harder: 'Make a double lantern with a smaller one inside.',
    }, ['coloured paper', 'ruler and pencil', 'children’s scissors', 'glue', 'string'], ['following steps', 'neatness', 'safe use of tools']),
    lesson('cr-stitch', 'First stitches', 'Thread a blunt needle and sew running stitch and a button.', OLDER, {
      warm: ['Ready and safe', 'The coach counts the needles out. Each needle stays in the cloth or the box, never on the floor or in the mouth.', 'Thread it and tie a knot.'],
      main: ['Running stitch', 'Draw a line on the cloth. Go down and up in small even steps.', 'Keep the thread as long as your arm, no longer.', 'Finish with a knot at the back.'],
      practise: ['Sew a bookmark', 'Stitch a border on a cloth strip.', 'Button: knot the thread at the back. Come up through one hole and go down through the next, five times, a little loose.', 'Wind the thread twice under the button and knot it at the back.'],
      close: ['Count the needles', 'Count every needle back into the box with the coach. Show the neatest part of your line.'],
      easier: 'Sew through holes punched in card with a plastic needle.', harder: 'Add a second colour that fills the gaps between stitches.',
    }, ['blunt embroidery needles', 'thick thread', 'cotton cloth strips', 'large buttons', 'needle box'], ['hand skills', 'safe use of tools', 'patience'], ['beginner', 'intermediate']),
    lesson('cr-design-brief', 'Design it for someone', 'Make a gift that suits a real person: ask, plan, make, test.', OLDER, {
      warm: ['Three questions', 'Choose a person. Write what they like, what they do every day and what they need.'],
      main: ['Plan two ideas', 'Sketch two gifts and list the materials for each.', 'Pick one. Make a quick paper model and check its size.', 'Build the real one step by step. The coach cuts anything thick.'],
      practise: ['Test and mend', 'Use it the way that person would. Strengthen the part that feels weak.'],
      close: ['Gift tag', 'Write a tag that says why you made it for them.'],
      easier: 'Choose from three ready ideas: a card holder, a bookmark or a photo stand.', harder: 'Write the steps so someone else could make it.',
    }, ['card and cloth scraps', 'glue and tape', 'scissors, with the coach near', 'ruler', 'paper for plans'], ['ideas', 'problem solving', 'neatness'], ['intermediate']),
    lesson('cr-show-table', 'Makers’ table', 'Finish, label and present the things made this month.', ALL, {
      warm: ['Choose one', 'Lay out everything you made. Pick one to finish well.'],
      main: ['Mend and finish', 'Trim loose edges, glue again what has lifted and wipe off marks.', 'Make a small label: name, materials and one trick you learnt.'],
      practise: ['Set the table', 'Arrange the pieces with space around each. Decide what goes high and what goes low.'],
      close: ['Makers talk', 'Visitors ask, makers answer: how did you do this part?'],
      easier: 'The coach writes the label as the child speaks.', harder: 'Show the steps with three unfinished samples beside the final piece.',
    }, ['pieces from earlier classes', 'glue', 'card for labels', 'a table and a cloth'], ['neatness', 'confidence']),
  ],
  activities: [
    activity('cr-a-crumple', 'Crumple and smooth', 5, 'Wake up the hands.', ['Two old newspaper sheets for each child.'], ['Crumple a sheet into the tightest ball you can with one hand.', 'Open it and smooth it flat again.', 'Change hands.'], 'Use both hands and half a sheet.', 'Shape the crumpled sheet into an animal without tape.', YOUNG),
    activity('cr-a-paper-chain', 'Paper chain', 10, 'Link paper loops in a pattern.', ['Cut paper strips of the same size in two or three colours.'], ['Glue a strip into a loop.', 'Slip the next strip through and glue it.', 'Keep a colour pattern going and hang the chain.'], 'The coach holds each loop closed while the glue sets.', 'Make a chain that branches into three.', CHILD),
    activity('cr-a-leaf-animals', 'Leaf animals', 10, 'See an animal in the shape of a leaf.', ['Collect fallen leaves together and wipe them clean.'], ['Turn each leaf around and say what it looks like.', 'Lay out a body, wings and ears before gluing.', 'Draw the legs and eyes.'], 'Use one large leaf and add a face.', 'Make a whole family in different sizes.', CHILD),
    activity('cr-a-dough', 'Make play dough', 15, 'Measure and mix dough to use in class.', ['One cup of flour, half a cup of salt, a spoon of oil, water and food colour. Check for a wheat allergy first.'], ['Mix the flour and salt. Add the oil.', 'Add water little by little and knead until it is soft and not sticky.', 'Press in colour. Store it in a closed box. It is not for eating.'], 'The coach pours the water and the child kneads.', 'Split the dough and mix three shades.', CHILD),
    activity('cr-a-sticky-window', 'Sunny window scrap', 10, 'Use thin paper to play with light.', ['Kite paper or thin coloured paper and a stiff clear sheet, such as a cut sweet-box lid with taped edges. Never a plastic bag or thin film.'], ['Tear the paper into shapes.', 'Brush thin glue on the clear sheet and lay the shapes so that some overlap.', 'Dry it and hold it against the light.'], 'Use only two colours.', 'Plan the overlaps to make a third colour.', CHILD),
    activity('cr-a-fan', 'Zigzag fan', 5, 'Fold even pleats.', ['A sheet of paper, decorated or plain.'], ['Fold a finger-wide strip, turn over and fold again to the end.', 'Pinch one end and wrap it with tape. Open and fan.'], 'Draw lines to fold along.', 'Join three fans into a full circle.', SCHOOL),
    activity('cr-a-tower', 'Paper tower', 15, 'Build something that stands.', ['Five old newspaper sheets and a short piece of tape for each builder.'], ['Build the tallest tower you can in ten minutes.', 'It must stand while you count to ten.', 'Talk about which shapes were strong.'], 'Use paper cups.', 'Make it hold a tennis ball at the top.', SCHOOL),
    activity('cr-a-stamp', 'Carve a potato stamp', 15, 'Make a stamp and print a border.', ['The coach cuts potatoes in half. Give blunt spoons or ice-cream sticks for scraping.'], ['Draw a simple shape on the cut face.', 'Scrape away the outside with the stick.', 'Press on paint and print a row along the edge of a page.'], 'Print with ready shapes such as a bottle lid.', 'Turn the stamp each time for a changing pattern.', SCHOOL),
    activity('cr-a-lacing', 'Lacing card', 10, 'Pass a lace in and out of holes.', ['Punch big holes around a card shape. Wrap tape on the end of a shoelace no longer than the child’s arm. The coach stays near: laces stay on the table, never around a neck.'], ['Go in at one hole and out at the next, all the way round.', 'Pull gently so the lace lies flat.'], 'Use six holes.', 'Go back round to fill the gaps.', YOUNG, [], true),
    activity('cr-a-pop-up', 'Pop-up card', 15, 'Make a picture stand up when a card opens.', ['Two cards for each child. Children’s scissors, with the coach watching.'], ['Fold a card. Cut two short slits across the fold.', 'Open it and push the strip inwards to make a step.', 'Glue a picture to the front of the step. Glue the second card outside.'], 'The coach cuts the slits.', 'Make two steps at different heights.', SCHOOL, ['children’s scissors'], true),
    activity('cr-a-mask', 'Paper plate mask', 15, 'Make a mask with a clear character.', ['Paper plates. The coach cuts the eye holes before class. Ribbon or a stick handle.'], ['Decide who it is: a tiger, the sun or a grumpy king.', 'Add ears, a nose and hair with paper and wool.', 'Hold it up and move like the character.'], 'Colour a ready mask and add one feature.', 'Make the two halves of the face show different feelings.', CHILD),
    activity('cr-a-tassel', 'Wool tassel', 10, 'Wind, tie and trim.', ['Wool, a card as wide as four fingers, children’s scissors. The coach helps with cutting.'], ['Wind the wool around the card twenty times.', 'Tie it tightly at the top and slide it off.', 'Tie again a finger below the top and cut the loops.'], 'Wind ten times with thick wool.', 'Make five and join them into a hanging.', SCHOOL, ['children’s scissors'], true),
    activity('cr-a-collage-face', 'Funny face collage', 10, 'Build a face from odd pieces.', ['Magazine pictures of ordinary things, already cut out or torn.'], ['Find things that could be eyes, a nose, a mouth and hair.', 'Move them around before you glue anything.', 'Give the face a name.'], 'Choose from eight ready pieces.', 'Make a surprised face, then change one piece to make it sad.', CHILD),
    activity('cr-a-clay-tiles', 'Story tile', 15, 'Press a scene into flat clay.', ['Clay or dough rolled as thick as a finger. A thick ice-cream stick, a comb and a few big leaves.'], ['Cut a square with a card edge.', 'Draw a simple scene by pressing lines.', 'Add small raised parts, wetting them so they stick.'], 'Press big leaves and a comb only.', 'Make tiles that join to tell a story in order.', ALL),
    activity('cr-a-envelope', 'Fold an envelope', 5, 'Fold a useful thing from one sheet.', ['A square sheet for each child.'], ['Turn the square like a kite.', 'Fold the two side corners to the centre, then the bottom corner up. Glue the edges.', 'Fold the top down as a flap.'], 'Follow lines the coach has drawn.', 'Work out the size of square that fits a given card.', SCHOOL),
    activity('cr-a-bottle-planter', 'Bottle planter', 20, 'Turn a bottle into a pot for a plant.', ['Before class the coach cuts the bottle, tapes the edge and makes three holes in the base. Soil, a cutting, a plate, and a few stones kept by the coach; torn cardboard for ages 3 to 5.'], ['Decorate the bottle with paper or paint.', 'The coach puts in the stones. For ages 3 to 5 use torn cardboard instead.', 'Spoon in the soil.', 'Plant the cutting, water it a little and keep it in bright shade for two weeks. Wash hands afterwards.'], 'Decorate only, and fill with one spoon of soil at a time.', 'Make a hanging planter with a knotted cord.', ALL),
    activity('cr-a-knots', 'Three useful knots', 10, 'Tie knots that hold.', ['A thick cord as long as an arm for each child. The coach stays near: cords stay on the table, never around a neck.'], ['Tie a simple overhand knot.', 'Tie a reef knot: right over left, then left over right.', 'Tie a bow around a pencil box.'], 'Tie only the first knot with two colours of cord.', 'Join the knots into a wall hanging.', SCHOOL, ['thick cord'], true),
    activity('cr-a-sort-scraps', 'Scrap treasure sort', 5, 'Look closely at materials before making.', ['A tray of clean scraps: cloth, foil, card and wool, nothing small enough to swallow.'], ['Sort by feel: rough, smooth, soft, shiny.', 'Choose three that look good together and say why.'], 'Sort into two groups.', 'Sort by what each material can do: bend, stretch, stand.', YOUNG),
    activity('cr-a-quilt', 'Paper quilt', 20, 'Repeat a shape to make a larger pattern.', ['Give each child a square card and paper triangles in three colours.'], ['Arrange triangles on the square until the pattern pleases you.', 'Glue them flat, edges touching.', 'Join all the squares on a large sheet.'], 'Use four big triangles.', 'Turn the squares so the pattern flows across the joins.', SCHOOL),
    activity('cr-a-repair', 'Mend it hour', 15, 'Choose the right way to join things.', ['A few safe, broken or torn paper and cloth things from home. For sewing, blunt needles only: the coach counts them out and back in.'], ['Look at the break. Does it need glue, tape, thread or a new part?', 'Test your join on a scrap first.', 'Mend it and check it after five minutes.'], 'Mend a torn page with paper and glue.', 'Mend it so that the repair becomes a decoration.', OLDER, [], true),
    activity('cr-a-steps-card', 'Write the steps', 10, 'Explain how to make something.', ['Something the maker can already make, such as a boat.'], ['Write or draw each step in order, one per box.', 'Give it to someone who has never made it and watch without helping.', 'Fix the step where they stopped.'], 'Put four ready pictures in order.', 'Add a list of materials and one warning.', OLDER),
    activity('cr-a-nature-frame', 'Twig frame', 20, 'Join sticks into a firm frame.', ['Four dry twigs each, wool and a small drawing.'], ['Lay two twigs across two others.', 'Wrap wool around each corner in a cross, five times each way, and knot it.', 'Tape the drawing behind it.'], 'Use ice-cream sticks and glue.', 'Weave wool across the frame as a net for leaves.', SCHOOL),
  ],
  roadmaps: [
    { id: 'cr-month-1', title: 'Busy little hands', ageBands: YOUNG, weeks: [
      { theme: 'Tear and paste', templateIds: ['cr-tear-paste'] }, { theme: 'Safe scissors', templateIds: ['cr-scissor-skills'] },
      { theme: 'Clay and puppets', templateIds: ['cr-clay-pot', 'cr-puppet'] }, { theme: 'Makers’ table', templateIds: ['cr-show-table'] }] },
    { id: 'cr-month-2', title: 'Fold, cut, weave', ageBands: MIDDLE, weeks: [
      { theme: 'Neat folds', templateIds: ['cr-fold-start'] }, { theme: 'Festival lanterns', templateIds: ['cr-paper-lantern'] },
      { theme: 'Weave and reuse', templateIds: ['cr-weaving', 'cr-best-waste'] }, { theme: 'Makers’ table', templateIds: ['cr-show-table'] }] },
    { id: 'cr-month-3', title: 'Made for real life', ageBands: OLDER, weeks: [
      { theme: 'Clay and clean waste', templateIds: ['cr-clay-pot', 'cr-best-waste'] }, { theme: 'Needle and thread', templateIds: ['cr-stitch', 'cr-weaving'] },
      { theme: 'Design for someone', templateIds: ['cr-design-brief'] }, { theme: 'Finish and show', templateIds: ['cr-show-table'] }] },
  ],
  observationDimensions: ['hand skills', 'following steps', 'ideas', 'neatness', 'safe use of tools', 'patience'],
  faqDefaults: { learn: 'Tearing, cutting, folding, shaping clay, weaving and planning their own creations, step by step.', bring: 'Round-tip scissors, a glue stick and clean waste such as cartons and old paper.' },
  opportunities: {
    weekend: ['Best-from-waste workshop', 'Parent and child clay morning'], oneToOne: 'One-to-one project help',
    short: ['Two-week paper craft course', 'Four-week sewing basics course'],
    seasonal: [{ months: [4, 5], idea: 'Summer craft camp' }, { months: [10, 11], idea: 'Festival decoration workshop' }, { months: [7, 8], idea: 'Rakhi and thread craft workshop' }],
    advanced: 'Design and make projects for older learners', onlineAllowed: true, complementary: ['Drawing', 'Painting'],
  },
  welcomeKit: { bring: ['Round-tip scissors and a glue stick', 'Clean cartons, tubes and old paper', 'An old shirt or apron'], howClassesRun: 'Each class wakes up the hands, teaches one skill, uses it in a project, and ends with tidying up and showing.' },
  review: { reviewer: 'AI-drafted; pending craft-tutor review', date: '2026-12-23', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    'hand skills': ['Cuts and folds with control', 'Uses both hands well together', 'Next: turn the paper, not the scissors'],
    'following steps': ['Follows the steps in order', 'Checks before moving on', 'Next: look at the sample once more'],
    ideas: ['Finds a new use for a material', 'Adds something of their own', 'Next: plan with a quick sketch'],
    neatness: ['Lines up edges carefully', 'Uses just enough glue', 'Next: press folds firmly'],
    'safe use of tools': ['Sits down to cut', 'Passes scissors handle first', 'Next: put tools back after each use'],
    patience: ['Waits for things to dry', 'Tries again when a part slips', 'Next: take a short break, then go on'],
  },
  parentQuestions: [
    { q: 'Are scissors safe at this age?', a: 'Children use round-tip scissors, sit down to cut and stay close to the coach. The coach cuts anything thick.' },
    { q: 'What waste should we save at home?', a: 'Clean cartons, paper tubes, old magazines, cloth scraps, wool and big jar lids. Please no small lids, no glass and nothing with sharp edges.' },
    { q: 'My child gets upset when things break. What helps?', a: 'We build, test and mend together, so a break is part of making. At home, ask "What could hold it better?"' },
    { q: 'Do you use hot glue or cutters?', a: 'No. Children do not use hot glue, blades or flame in class.' },
    { q: 'Does my child bring the work home?', a: 'Yes, once it is dry. Clay needs two or three days.' },
  ],
  tips: [
    ['Make a sample first', 'Make each project once at home. You find the step where children get stuck.'],
    ['Trays, not piles', 'Give each child a tray with only what the next step needs.'],
    ['Count tools out and in', 'Say the number of scissors aloud at the start and at the end.'],
  ],
  growthIdeas: [
    ['Festival making morning', 'Lanterns before Diwali, rakhis in the monsoon, stars in December.'],
    ['A waste-to-useful corner', 'Collect clean cartons from families and show what became of them.'],
    ['Mend it evening', 'Families bring one torn or loose thing and mend it together.'],
  ],
  specialisationsOf: {
    'paper craft': ['cr-tear-paste', 'cr-paper-lantern', 'cr-a-paper-chain', 'cr-a-pop-up', 'cr-a-quilt'],
    origami: ['cr-fold-start', 'cr-a-fan', 'cr-a-envelope'],
    'clay modelling': ['cr-clay-pot', 'cr-a-dough', 'cr-a-clay-tiles'],
    'best from waste': ['cr-best-waste', 'cr-a-bottle-planter', 'cr-a-repair'],
    'thread craft': ['cr-weaving', 'cr-stitch', 'cr-a-tassel', 'cr-a-lacing', 'cr-a-knots'],
  },
};
export const craft = course('cr', base, extras);
