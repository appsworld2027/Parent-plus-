// Gymnastics pack v2 (physical). AI-drafted 13 Dec 2026; v2 14 Dec 2026 (lane L7): rolls, landings and stations are 6+ only (prototype
// safety rules: rolls and landings need age 5+, so the 3-5 band is excluded); materials stay within each template's equipment; 3-5 get a
// floor-play month. Every activity is coach-supervised, has an age band and equipment.
// Specific skills are low-height, beginner movements; the planner shows them only when age band and equipment are known (P12).
// Content review pending with a qualified gymnastics coach (not separately approved).
import type { ExpertisePack } from '../types';
import { activity, stage, template } from './build';
import { careActivity, careLesson, feedback, game, lesson, lines, REVIEW, type Care } from './sport';
import { homeLines, tipLines } from './words';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const FLOOR = ['open floor space', 'mats'];
const OLDER = ['6-8', '9-12'] as ('6-8' | '9-12')[];

const F = 'open floor space', M = 'mats', SPOT = 'spotter (second adult)';
const BASE: Care = { space: 'flat, dry floor with nothing to trip on, two big steps between children', stop: 'a child is dizzy, hurt or loses control of the shape', place: ['studio', 'hall', 'school', 'at_home'] };
const MAT: Partial<Care> = { space: 'mats pushed together with no gaps, one child to a mat, clear of walls' };
const CARE: Record<string, Partial<Care>> = { 'gy-body-awareness': { pic: 'week/gymnastics-1', spec: ['artistic gymnastics', 'pre-school gymnastics'] }, 'gy-rolls': { ...MAT, pic: 'week/gymnastics-2', spec: ['artistic gymnastics'] }, 'gy-strength': { ...MAT, pic: 'week/gymnastics-3' },
  'gy-bring-together': { ...MAT, pic: 'week/gymnastics-4', spec: ['artistic gymnastics', 'rhythmic gymnastics'] }, 'gy-jumps': MAT, 'gy-animal-play': { spec: ['pre-school gymnastics'] }, 'gy-a-balance': { pic: 'activity/gymnastics' },
  'gy-a-jump-count': MAT, 'gy-a-roll': MAT, 'gy-a-bridge': MAT, 'gy-a-cone-hop': MAT, 'gy-a-plank': MAT, 'gy-a-freeze-dance': { spec: ['rhythmic gymnastics', 'pre-school gymnastics'] } };
const LESSONS = [
  lesson('gy-scarf-shapes', 'Scarves and big shapes', 'Make wide, tall and small shapes while moving a light scarf.', { ...BASE, ages: A, kit: [F, 'light scarves'], observe: ['coordination', 'listening to instructions'], spec: ['rhythmic gymnastics', 'pre-school gymnastics'] },
    ['Wake up slowly', 'Two minutes: march, then draw big circles in the air with empty hands.'],
    ['Wave, circle, freeze', 'Scarves stay in the hands, never round a neck. Hold the scarf by one corner. Wave it high, low and side to side for eight counts each.', 'On "freeze", stand still in a wide, tall or small shape. Four rounds with a short rest.'],
    ['Weather story', 'Be soft rain, then wind, then sunshine with the scarf as the coach tells the story.', 'Easier: sit on the floor. Harder: change hands without stopping.'],
    ['Falling leaf', 'Let the scarf float down, then sit, breathe slowly and stretch the arms.']),
  lesson('gy-tiptoe-paths', 'Tiptoe and line paths', 'Walk along a floor line with a tall back and quiet feet.', { ...BASE, ages: A, kit: [F, 'floor tape'], observe: ['balance', 'body control'], spec: ['pre-school gymnastics', 'artistic gymnastics'] },
    ['Feet first', 'Two minutes: walk on toes, on heels, then with big slow steps.'],
    ['Four paths', 'Tape a straight, a curved, a zigzag and a dotted path. Walk each one with arms out and eyes ahead.', 'Three children on each path with a gap between them. Move on after two minutes.'],
    ['Statue on the line', 'Stop halfway and hold a still shape for three counts, then walk on.', 'Easier: walk with one foot beside the line. Harder: turn round slowly on the line.'],
    ['Quiet feet', 'Sit, circle the ankles and breathe slowly.']),
  lesson('gy-ribbon-flow', 'Ribbon patterns', 'Draw snakes and circles with a ribbon and link them to steps.', { ...BASE, space: 'flat, dry floor with a ribbon\'s length plus two steps around each child; in a small room two or three move while the others sit by the wall', stop: 'a ribbon wraps round anyone or a child steps on one', ages: OLDER, kit: [F, M, 'ribbons'], observe: ['coordination', 'confidence'], spec: ['rhythmic gymnastics'] },
    ['Loose shoulders', 'Two minutes: skip lightly, then make slow arm circles each way.'],
    ['Snake, circle, wave', 'With a relaxed wrist, make small snakes near the floor, then big circles at the side, then tall waves. Eight counts each.', 'Change hands and repeat three times with rest between.'],
    ['Four-move pattern', 'Choose two ribbon moves and two still shapes, and join them slowly.', 'Easier: copy the coach. Harder: walk while the ribbon moves.'],
    ['Ribbon to rest', 'Roll nothing up yet: lay the ribbons straight, sit and stretch slowly.']),
  lesson('gy-low-beam', 'Low beam walk', 'Walk along a low beam with calm eyes and a straight back.', { ...BASE, ...MAT, space: 'one steady beam no higher than the smallest child\'s shin, with empty mats along both sides, one child on it at a time', ages: OLDER, kit: [F, M, 'low beam', 'floor tape'], observe: ['balance', 'confidence'], spec: ['artistic gymnastics'] },
    ['Floor beam', 'Two minutes: walk along a taped line with arms out, then backward.'],
    ['Walk with a helper', 'Step on with the coach beside you. Walk with small steps, look at the far end, and step off with soft knees.', 'Three turns each. The mats beside the beam stay empty. The others sit behind a taped line three steps away, where the coach can see them, and hold a seated shape.'],
    ['Stop in the middle', 'Pause halfway and hold both arms high for three counts.', 'Easier: hold the coach\'s hand. Harder: rise on the toes for two counts.'],
    ['Slow finish', 'Walk slowly on the floor, stretch the calves and breathe.']),
  lesson('gy-trampoline-first', 'First bounces', 'Bounce low in the middle and stop with bent knees.', { ...BASE, space: 'a checked trampoline with pads and a net or mats all round, one child on it at a time, a second adult at the side', stop: 'a child leaves the middle, bounces high or feels sore or dizzy', ages: OLDER, kit: [F, M, 'trampoline', SPOT], observe: ['body control', 'listening to instructions'], spec: ['trampoline'] },
    ['Floor practice', 'Two minutes: march, bend the knees, and practise the stop shape on the floor.'],
    ['Low bounce, stop', 'Climb on with help and stand in the middle. Bounce five times, ankle high, then bend the knees and stop.', 'Four short turns each. Waiting children sit well back. Feet and two-foot stops only.'],
    ['Count and stop', 'The coach calls a number up to five; bounce that many times and stop.', 'Easier: only bend and stretch. Harder: hold the arms still by the ears.'],
    ['Climb off, calm down', 'Climb down with help, never leap off. Walk slowly and stretch the calves.']),
];
const GAMES = [
  game('gy-a-scarf-catch', 'Float and catch', 5, 'Watch a slow scarf and catch it.', { ...BASE, ages: A, kit: [F, 'light scarves'], spec: ['rhythmic gymnastics', 'pre-school gymnastics'] }, ['One light scarf for each child, kept in the hands and never round a neck.'], ['Let the scarf go above the head and catch it before it touches the floor.', 'Eight tries, then use the other hand.'], 'Catch it on an open arm.', 'Turn round once before catching.'),
  game('gy-a-ribbon-snake', 'Ribbon snakes', 5, 'Make small, quick wrist movements.', { ...BASE, space: 'a ribbon\'s length plus two steps around each child', ages: OLDER, kit: [F, 'ribbons'], spec: ['rhythmic gymnastics'] }, ['Hand out short ribbons, two to three metres, one at a time.'], ['Hold the stick low and wiggle the wrist to make a snake along the floor.', 'Fifteen seconds on, fifteen off, four times on each side.'], 'Make one big slow snake.', 'Walk backward three slow steps while the snake follows.'),
  game('gy-a-beam-touch', 'Beam and back', 10, 'Balance with one foot in front of the other.', { ...BASE, ...MAT, space: 'one steady beam no higher than the smallest child\'s shin, with empty mats on both sides, one child at a time', ages: OLDER, kit: [F, M, 'low beam'], spec: ['artistic gymnastics'] }, ['Check that the beam does not rock. The others sit three steps away.'], ['Walk to the middle, lift the arms, and walk to the end beside the coach.', 'Step down with soft knees. Four turns each.'], 'Side-step along it.', 'Lift each knee slowly before stepping.'),
  game('gy-a-bounce-stop', 'Bounce and stop', 5, 'Stop a low bounce with bent knees.', { ...BASE, space: 'a checked trampoline with pads all round, one child on it, a second adult at the side', stop: 'a child leaves the middle or bounces above ankle height', ages: OLDER, kit: [F, M, 'trampoline', SPOT], spec: ['trampoline'] }, ['Waiting children sit behind a line.'], ['Bounce three times in the middle. On "stop", bend the knees and hold still.', 'Five stops, then climb down with help.'], 'Bend and stretch without leaving the surface.', 'Stop on a silent hand signal.'),
  game('gy-a-star-pencil', 'Star, pencil, ball', 5, 'Change between wide, long and small shapes.', { ...BASE, ages: A, kit: [F, M], spec: ['pre-school gymnastics', 'artistic gymnastics'] }, ['A mat or a clean piece of floor for each child.'], ['Lie down as a star, become a long pencil, then hug the knees like a ball.', 'Stay in each for three counts. Six changes.'], 'The coach shows a picture or makes the shape.', 'Change shape without using the hands.'),
  game('gy-a-quiet-mouse', 'Quiet mouse steps', 5, 'Place the feet softly.', { ...BASE, ages: A, kit: [F], spec: ['pre-school gymnastics'] }, ['One child sits with eyes closed as the listener.'], ['The others tiptoe past without a sound; the listener points when they hear a step.', 'Change the listener every minute.'], 'Walk on flat feet in socks with grip.', 'Tiptoe with arms held high.'),
];

export const gymnastics: ExpertisePack = {
  code: 'gymnastics', version: 8, label: 'Gymnastics',
  keywords: ['gymnastics', 'gymnastic', 'gym', 'tumble', 'tumbling', 'cartwheel', 'cartwheels', 'acrobatics', 'acrobatic', 'handstand', 'handstands', 'flexibility', 'balance beam', 'somersault'],
  specialisations: { 'artistic gymnastics': [], 'rhythmic gymnastics': [], 'trampoline': [], 'pre-school gymnastics': ['toddler gym'] },
  physical: true,
  theme: { accent: 'mint', mood: ['Energetic', 'Mint', 'Athletic'] },
  avatarProps: ['balance-beam', 'cone', 'mat', 'ribbon'],
  copy: {
    headlines: [['Small moves.', 'Big confidence.'], ['Find your balance.', 'Grow your strength.'], ['Step by step.', 'Move with confidence.']],
    roadmapTitle: 'A month of movement awaits.', monthTheme: 'movement',
  },
  sessionTemplates: [...[
    template({ id: 'gy-body-awareness', title: 'Find your balance', objective: 'Hold steady shapes and know where the body is in space.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Animal walks', 1, 'Bear walk, crab walk and slow giant steps across the floor, coach watching each child.'),
        stage('main', 'Balance shapes', 3, 'Hold star, tuck and pencil shapes for five counts.', 'Coach checks each child\'s posture.'),
        stage('explore', 'Shape game', 2, 'Children hold a shape on their own spot while the coach counts to five, then choose a new shape.'),
        stage('close', 'Cool down and review', 1, 'Gentle stretches; each child shows their best shape.')],
      materials: ['mats'], observe: ['balance', 'body control', 'listening to instructions'] }),
    template({ id: 'gy-rolls', title: 'Rolling safely', objective: 'Learn a safe log roll and a tucked rocking movement.', ageBands: OLDER, equipment: FLOOR,
      stages: [stage('warmup', 'Joint warm-up', 1, 'Look left, right, up and down slowly; wrist and ankle circles; marching on the spot.'),
        stage('main', 'Log roll and rocking', 3, 'One child moves at a time with the coach beside them; the others sit off the mats. Log roll: arms long, body like a pencil, slowly down the mat.', 'Rocking: sit, hug the knees, chin on the chest, round back; rock only from the seat to the shoulders and back. Never put weight on the neck or head.'),
        stage('explore', 'Roll and watch', 2, 'One child to a lane, no race; a partner sits off the mat and watches. Roll slowly to the end, sit for three breaths, walk back beside the mat.'),
        stage('close', 'Stretch and breathe', 1, 'Slow stretches and three deep breaths.')],
      materials: ['mats'], observe: ['body control', 'confidence', 'safety awareness'] }),
    template({ id: 'gy-jumps', title: 'Jump and land', objective: 'Jump with control and land softly with bent knees.', ageBands: OLDER, equipment: ['open floor space', 'mats', 'cones'],
      stages: [stage('warmup', 'Bounce warm-up', 1, 'Small bounces, then jogging in a circle.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Safe landings', 3, 'Practise straight and star jumps from the floor; add tuck jumps when these land well. Land on two feet, toes then heels, knees bent over the toes, and freeze for two counts. One child to a mat, five jumps, then rest.'),
        stage('explore', 'Jump and stop lane', 2, 'Cones mark the two sides of a lane; nothing lies in it. One child in the lane at a time: jump forward one step, land with soft knees and stop before the next jump. The next child starts when the lane is empty.'),
        stage('close', 'Cool down', 1, 'Stretch calves and thighs.')],
      materials: ['mats', 'cones'], observe: ['coordination', 'body control', 'strength'] }),
    template({ id: 'gy-strength', title: 'Little strength circuit', objective: 'Build core and arm strength with short holds.', ageBands: ['6-8', '9-12'], equipment: FLOOR,
      stages: [stage('warmup', 'Movement warm-up', 1, 'Jog, skip and arm circles.'),
        stage('main', 'Holds', 3, 'Short plank on knees, dish hold, and hip bridge: lie on the back, knees bent, feet flat, lift only the hips while shoulders and head stay on the mat. Ten seconds each, coach checking form.'),
        stage('explore', 'Circuit', 2, 'Three stations: plank on knees, dish hold, hip bridge. Fifteen seconds of work, thirty of rest, then walk to the next. Twice round.'),
        stage('close', 'Stretch', 1, 'Full-body stretch and breathing.')],
      materials: ['mats'], observe: ['strength', 'effort', 'body control'] }),
    template({ id: 'gy-flexibility', title: 'Flexible and calm', objective: 'Practise safe, gentle stretches that feel good.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Warm muscles first', 1, 'Light jogging and marching before any stretch.'),
        stage('main', 'Stretch sequence', 3, 'Butterfly, pike reach and side stretches: go only as far as feels easy and stay still for five slow breaths, no bouncing. Ages 3 to 5: three breaths. Nobody pushes or pulls a child into a stretch.'),
        stage('explore', 'Shape story', 2, 'Coach tells a story; children make the shapes in it.'),
        stage('close', 'Relax', 1, 'Lie still and breathe for one minute.')],
      materials: ['mats'], observe: ['flexibility', 'listening to instructions', 'focus'] }),
    template({ id: 'gy-bring-together', title: 'Mini routine', objective: 'Link three learnt movements into a short routine.', ageBands: OLDER, equipment: FLOOR,
      stages: [stage('warmup', 'Recap warm-up', 1, 'Animal walks and joint circles.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Build the routine', 3, 'Link a balance shape, a jump and a log roll.'),
        stage('explore', 'Show a friend', 2, 'Pairs show each other their routine.'),
        stage('close', 'Celebrate and stretch', 1, 'Applause, then a calm stretch.')],
      materials: ['mats'], observe: ['coordination', 'confidence', 'body control'] }),
    template({ id: 'gy-animal-play', title: 'Animal floor play', objective: 'Move like animals on the floor with control and stop when asked.', ageBands: ['3-5'], equipment: FLOOR,
      stages: [stage('warmup', 'Wake up the body', 1, 'March, clap and wiggle on the spot.'),
        stage('main', 'Animal moves', 3, 'Bear walk, crab walk and slow frog squats (sit low, hands to the floor, stand tall), coach beside the group.'),
        stage('explore', 'Stop and go', 2, 'Children move like the animal the coach calls and freeze when the coach raises a hand.'),
        stage('close', 'Rest like a sleeping cat', 1, 'Curl up quietly and breathe slowly.')],
      materials: ['mats'], observe: ['body control', 'listening to instructions', 'confidence'] }),
  ].map(t => careLesson(t, { ...BASE, ...CARE[t.id] })), ...LESSONS],
  activities: [...[
    activity('gy-a-balance', 'Balance explorer', 5, 'Hold balance on different body parts.', ['Give each child a clear space of their own.'], ['Call a body part count (two feet, one foot and one hand).', 'Children make a shape and hold for five counts, coach watching.'], 'Use wide, two-point balances.', 'Hold for eight counts.', A, FLOOR, true),
    activity('gy-a-statue', 'Shape statues', 5, 'Freeze in clear shapes.', ['Clear floor.'], ['Children move freely; on the signal they freeze in a named shape.'], 'Show the shape first.', 'Hold the shape on one foot.', A, ['open floor space'], true),
    activity('gy-a-animal', 'Animal walks', 10, 'Warm up with coordination.', ['Two lines of cones.'], ['Three or four children go at once, side by side with two steps between, no race. Bears there, walk back; then crabs; then slow frog squats. Rest the hands after each.'], 'Walk the distance at their own pace.', 'Add a turn at the far cone.', A, ['open floor space', 'cones'], true),
    activity('gy-a-line', 'Tightrope walk', 5, 'Balance along a line.', ['Tape a straight line on the floor.'], ['Walk heel to toe along the line, arms out.'], 'Walk beside the line.', 'Walk backwards slowly.', A, ['open floor space', 'floor tape'], true),
    activity('gy-a-mirror', 'Mirror moves', 5, 'Copy movement and control.', ['Children in pairs facing each other.'], ['One leads slow movements; the partner mirrors them.'], 'Coach leads for everyone.', 'Move from a star to a tuck to a pencil, two counts in each.', A, ['open floor space'], true),
    activity('gy-a-stop-go', 'Traffic lights', 5, 'Listen and control speed.', ['Clear floor.'], ['Green: jog. Amber: walk. Red: freeze in a shape.'], 'Only green and red.', 'Add purple: balance on one foot.', A, ['open floor space'], true),
    activity('gy-a-tuck', 'Tuck and stretch', 5, 'Change shape quickly.', ['Put the mats down first and close every gap.'], ['Lie on one side on the mat. On the signal, hug the knees and curl up small; on the next, stretch long like a pencil.', 'Eight times, then the other side.'], 'Slow signals.', 'Sit with hands on the floor, lift both feet a little, and tuck and stretch the legs.', A, FLOOR, true),
    activity('gy-a-beanbag', 'Beanbag balance', 5, 'Posture and focus.', ['A beanbag per child.'], ['Walk with a beanbag on the head, back straight.'], 'Hold the beanbag on the hand.', 'Step over a flat line of floor tape.', A, ['open floor space', 'beanbags', 'floor tape'], true),
    activity('gy-a-jump-count', 'Jump count', 5, 'Controlled jumps and soft landings.', ['Put the mats down first and close every gap.'], ['Jump on the spot three times; land softly and freeze.'], 'Two small jumps.', 'Add a quarter turn in the air.', OLDER, FLOOR, true),
    activity('gy-a-roll', 'Log roll lanes', 5, 'Rolling with control.', ['Mats in lanes.'], ['Log roll down the lane with arms stretched.'], 'Roll half the lane.', 'Roll there, sit for three breaths, then roll back in a straight line.', OLDER, FLOOR, true),
    activity('gy-a-bridge', 'Bridge builders', 5, 'Core and shoulder strength.', ['Put the mats down first and close every gap.'], ['Lie on the back, knees bent, feet flat; lift the hips while shoulders and head stay on the mat. A partner rolls a small soft ball under once, then the hips come down slowly.'], 'Lift the hips only a little.', 'Hold the hips up for five counts.', ['6-8', '9-12'], [...FLOOR, 'soft ball'], true),
    activity('gy-a-cone-hop', 'Line hop', 5, 'Jumping coordination.', ['Tape short lines on the floor, one step apart, with nothing else in the lane.'], ['One child in the lane at a time. Jump with two feet over each line and land softly.', 'Stop on each landing. The next child starts when the lane is empty.'], 'Step over the lines.', 'Hop on one foot over each line.', OLDER, ['open floor space', 'floor tape', 'mats'], true),
    activity('gy-a-stretch-story', 'Stretch story', 10, 'Gentle flexibility.', ['Put the mats down first and close every gap.'], ['Tell a story where children become a tree, a small stone and a sleepy cat.'], 'Fewer shapes.', 'Hold each shape longer.', A, FLOOR, true),
    activity('gy-a-plank', 'Plank count', 5, 'Core strength.', ['Put the mats down first and close every gap.'], ['Hold a plank on knees while the group counts together.'], 'Five counts.', 'Full plank for ten counts if form is good.', ['6-8', '9-12'], FLOOR, true),
    activity('gy-a-crab-football', 'Crab football', 10, 'Strength and teamwork.', ['One soft ball for each pair and two cones as goals.'], ['Two children to a ball, facing the same goal. In crab position, push the ball softly with the sole: no kicking and no crossing over a friend\'s hands.', 'Thirty seconds, then sit and shake the wrists.'], 'Sit and push with feet.', 'Push the ball to the goal and back, changing feet each time.', ['6-8', '9-12'], ['open floor space', 'soft ball', 'cones'], true),
    activity('gy-a-freeze-dance', 'Echo and shape', 5, 'Listening and control.', ['Children stand in a half circle.'], ['The coach claps a rhythm of four; children clap it back.', 'Then make a wide shape on count one and a small shape on count three.'], 'Make only one shape.', 'Children choose the two shapes.', A, ['open floor space'], true),
  ].map(a => careActivity(a, { ...BASE, ...CARE[a.id] })), ...GAMES],
  roadmaps: [
    { id: 'gy-month-1', title: 'Movement fundamentals', ageBands: OLDER, weeks: [
      { theme: 'Body awareness and balance', templateIds: ['gy-body-awareness', 'gy-flexibility'] },
      { theme: 'Rolling and landing safely', templateIds: ['gy-rolls', 'gy-jumps'] },
      { theme: 'Strength and control', templateIds: ['gy-strength', 'gy-body-awareness'] },
      { theme: 'Bring it all together', templateIds: ['gy-bring-together'] }] },
    { id: 'gy-month-preschool', title: 'Movement fundamentals', ageBands: ['3-5'], weeks: [
      { theme: 'Body awareness and balance', templateIds: ['gy-body-awareness'] },
      { theme: 'Animal moves', templateIds: ['gy-animal-play'] },
      { theme: 'Stretch and calm', templateIds: ['gy-flexibility'] },
      { theme: 'Play it all together', templateIds: ['gy-animal-play', 'gy-body-awareness'] }] },
    { id: 'gy-month-floor', title: 'Balance and shapes month', ageBands: OLDER, weeks: [
      { theme: 'Balance on lines', templateIds: ['gy-tiptoe-paths'] }, { theme: 'Strong, still shapes', templateIds: ['gy-body-awareness'] },
      { theme: 'Scarves and flow', templateIds: ['gy-scarf-shapes'] }, { theme: 'Calm and flexible', templateIds: ['gy-flexibility', 'gy-tiptoe-paths'] }] },
    { id: 'gy-month-9-12', title: 'Control and routine month', ageBands: ['9-12'], weeks: [
      { theme: 'Balance on lines', templateIds: ['gy-tiptoe-paths', 'gy-body-awareness'] }, { theme: 'Strength and safe rolls', templateIds: ['gy-strength', 'gy-rolls'] },
      { theme: 'Jumps and flow', templateIds: ['gy-jumps', 'gy-scarf-shapes'] }, { theme: 'Make a routine', templateIds: ['gy-bring-together', 'gy-flexibility'] }] },
  ],
  observationDimensions: ['balance', 'body control', 'strength', 'coordination', 'confidence', 'listening to instructions'],
  faqDefaults: { learn: 'Balance, body control, strength and safe movement, progressing at each child\'s own pace under supervision.', bring: 'Comfortable clothes, a water bottle and bare feet or grip socks.' },
  opportunities: {
    weekend: ['Movement fundamentals workshop', 'Parent-child movement session'], oneToOne: 'Individual technique session',
    short: ['Two-week holiday movement camp', 'Four-week coach-supervised balance programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer movement camp' }, { months: [12, 1], idea: 'Winter holiday movement camp' }],
    advanced: 'Intermediate skills programme', onlineAllowed: false, complementary: ['Yoga for kids', 'Dance and rhythm'],
  },
  // Mats are never taken for granted here: what a child's safety depends on waits until the coach has named it.
  basicKit: ['cones', 'floor tape', 'light scarves', 'beanbags', 'soft ball'],
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'Hair tied back, no jewellery'], howClassesRun: 'Every class starts with a warm-up, practises skills under supervision, and ends with a cool down.' },
  feedbackWords: feedback('gy', [
    ['balance', 'Holds a shape for three counts', 'Keeps the eyes on one spot', 'Finds balance again after a wobble', 'Next: hold the shape for one more breath'],
    ['body control', 'Moves slowly on purpose', 'Stops when asked', 'Keeps the shape tidy to the end', 'Next: finish each move before the next one'],
    ['strength', 'Keeps the tummy firm in a hold', 'Tries a hold for a little longer', 'Rests when tired', 'Next: keep the back flat'],
    ['coordination', 'Links two moves together', 'Uses both sides of the body', 'Follows a rhythm', 'Next: join the moves without a pause'],
    ['confidence', 'Tries a new shape', 'Shows a move to the group', 'Asks for help when needed', 'Next: choose the order of the moves'],
    ['listening to instructions', 'Waits for a turn', 'Freezes on the signal', 'Remembers the mat rules', 'Next: tell a friend the rule'],
  ]),
  parentQuestions: lines('gy-q', [
    ['When do children learn cartwheels?', 'Only from about age 8, with mats and a second adult to support, and only when balance and strength are ready. This course teaches the shapes that come before.'],
    ['My child is not flexible. Can they join?', 'Yes. Flexibility grows slowly and safely with gentle stretches. Nobody is pushed or pulled into a position.'],
    ['What should they wear?', 'Close-fitting comfortable clothes, bare feet or grip socks, hair tied back, and no jewellery or belts.'],
    ['Can they practise at home?', 'Balance shapes and line walks are fine with an adult nearby. Please leave rolls, bridges and anything upside down for class.'],
    ['What if something hurts?', 'Tell the coach at once and rest. If pain or swelling stays, see a doctor before the next class.'],
    ['Is there a place for shy children?', 'Yes. Showing a move to the group is always a choice.'],
  ]),
  tips: tipLines('gy-t', [
    ['Check every gap', 'Mats slide apart during class. Push them together before each new activity.', 'first steady'],
    ['Say what to do', '"Slow, soft knees" works better than "Don\'t bang your feet".', 'first steady'],
    ['Eyes on the riskiest place', 'Stand where help may be needed and give the other groups floor shapes they already know.', 'first steady'],
    ['See the floor before you plan', 'Measure the clear space and count the mats. Both decide how many can move at once.', 'new'],
    ['Start with shapes on the floor', 'Star, pencil and ball shapes need little kit and show you how a group listens.', 'new'],
    ['A second adult for a fuller class', 'When a group grows, ask for a helper before you add harder skills.', 'growing'],
    ['Set the hall out once', 'Plan classes that use the same mats one after the other. Check the gaps each time.', 'growing'],
  ]),
  homeTasks: homeLines('gy-home', [
    ['3-5 6-8 9-12', 'balance, body control', 'Hold a one-leg balance for ten seconds, near a wall.'],
    ['3-5 6-8', 'balance, confidence', 'Walk along a line on the floor with arms out wide.'],
    ['3-5 6-8', 'strength, coordination', 'Walk like a slow bear across a clear floor.'],
    ['3-5 6-8', 'body control', 'Stand like a statue while someone counts to ten.'],
    ['3-5 6-8', 'listening to instructions', 'March on the spot and stop when someone says "freeze".'],
    ['3-5 6-8 9-12', 'coordination', 'March slowly and tap each knee with the other hand.'],
    ['3-5 6-8 9-12', 'confidence, body control', 'Show someone your star shape and keep it still.'],
    ['6-8 9-12', 'strength', 'Stand up from a firm chair and sit down slowly, eight times.'],
    ['6-8 9-12', 'listening to instructions, coordination', 'Ask someone to say three arm moves, then do them in order.'],
    ['9-12', 'confidence, balance', 'Tiptoe beside a wall and show someone how to stay steady.'],
  ]),
  growthIdeas: lines('gy-g', [
    ['Little movers morning', 'A forty-minute play class for ages 3 to 5 with a parent on the next mat.'],
    ['Ribbon and scarf workshop', 'A one-off class on patterns and shapes, easy to run in a small hall.'],
    ['Balance block', 'Four weekly lessons on lines, still shapes and slow control.'],
    ['Families on the mat', 'Parents try the warm-up and balance games with their children.'],
  ]),
  review: REVIEW,
};
