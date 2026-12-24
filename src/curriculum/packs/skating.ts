// Skating pack v1 (physical, high-risk). AI-drafted 14 Dec 2026 (lane L7), not separately approved. Roller and inline skating
// on flat, smooth ground only. Everything on skates needs age 5+, skates, helmet and knee, elbow and wrist guards; falling
// practice also needs mats; no jumps, ramps, tricks, spins, speed or slopes in this pack. Before age and kit are known only the
// in-shoes balance work shows. Needs a qualified human coach review before G+1.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { careActivity, careLesson, feedback, game, lesson, lines, REVIEW, type Care } from './sport';
import type { AgeBand } from '../types';
import { homeLines, tipLines } from './words';

const ALL: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
const SCHOOL: AgeBand[] = ['6-8', '9-12', '13+'];
const FLOOR = ['open floor space'];
const KIT = ['flat smooth floor', 'skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'];

const PADS = ['helmet', 'knee guards', 'elbow guards', 'wrist guards'], F = 'open floor space', C = 'cones';
const SHOES: Partial<Care> = { space: 'dry, non-slip floor with nothing to trip on, two big steps between children', stop: 'a child is dizzy, hurt, tired or too hot', place: ['hall', 'school', 'at_home', 'rink'] };
const BASE: Care = { space: 'a closed, flat, dry, smooth place where no vehicle can come in, no gravel, never on a road, in a car park or where cars pass; three big steps between children, at most four beginners on wheels for each coach, the others sitting behind a line', stop: 'a strap or guard comes loose, the ground gets wet or a child is hurt, tired or too hot', place: ['rink', 'court', 'hall', 'school'] };
const CARE: Record<string, Partial<Care>> = { 'sk-posture': SHOES, 'sk-a-statue': SHOES, 'sk-a-ready': SHOES, 'sk-a-march': SHOES, 'sk-fall': { space: 'thick mats on a dry floor, one child to a mat' }, 'sk-a-fall': { space: 'thick mats on a dry floor, one child to a mat' } };
const S = { ...BASE, ...SHOES } as Care;
const LESSONS = [
  lesson('sk-bend-sway', 'Bend, sway and step', 'Move weight from one foot to the other in shoes.', { ...S, ages: ALL, kit: [F], observe: ['balance', 'posture'], spec: ['roller skating', 'inline skating'] },
    ['Wake up knees', 'Two minutes: march, then ten slow knee bends with a long back.'],
    ['Side to side', 'Stand with feet apart. Bend one knee and lean gently that way, then the other. Ten slow sways.', 'Next, lift the free foot a little off the floor at the end of each sway. Rest and repeat three times.'],
    ['Duck, penguin, person', 'Walk with toes out like a duck, then with arms down like a penguin, then normally.', 'Easier: hold a wall. Harder: sway to a slow count of four.'],
    ['Loose legs', 'Shake the legs, stretch calves and thighs slowly, and breathe.']),
  lesson('sk-space-signals', 'Space and signals', 'Look around, keep a gap and act on hand signals.', { ...S, ages: ALL, kit: [F], observe: ['listening to instructions', 'control'], spec: ['roller skating', 'inline skating'] },
    ['Walk and look', 'Two minutes: walk one way round the space and wave to three friends.'],
    ['Learn three signals', 'Hand up: stop. Flat hand down: slow. Arm out: turn that way.', 'Walk in a big circle with two steps between friends and follow the signals. Three rounds of one minute.'],
    ['Lead the line', 'A child leads four friends and gives the signals. Change leaders each minute.', 'Easier: the coach leads. Harder: two lines share the space.'],
    ['Quiet circle', 'Sit, breathe slowly, and show the signal you liked best.']),
  lesson('sk-kit-check', 'Kit on, kit checked', 'Put on a helmet and guards and check that they fit.', { ...S, ages: ALL, kit: [F, ...PADS], observe: ['listening to instructions', 'confidence'], spec: ['roller skating', 'inline skating'] },
    ['Joint song', 'Two minutes: touch head, elbows, wrists and knees as the coach calls them, then march.'],
    ['Four checks', 'Helmet level, two fingers above the eyebrows. Strap snug under the chin. Guards the right way up. Straps flat.', 'An adult checks each child and gives a thumbs up.'],
    ['Move like a robot', 'Walk, bend and kneel gently in the kit to feel how it moves.', 'Easier: wear one item at a time. Harder: help a friend to spot a loose strap.'],
    ['Pack it away', 'Take the kit off, put it in its bag, and stretch the arms slowly.']),
  lesson('sk-lemons', 'Lemon shapes', 'Push both feet out and draw them in to roll forward.', { ...BASE, ages: SCHOOL, kit: KIT, observe: ['control', 'balance'], spec: ['roller skating', 'inline skating'] },
    ['Kit and bends', 'The coach checks each child\'s kit. Then eight knee bends holding a wall.'],
    ['Out and in', 'Heels together, toes out. Bend, let the feet go apart, then turn the toes in and bring them together, like drawing a lemon.', 'Three lemons, stop and rest. Six turns each beside the coach.'],
    ['Lemon trail', 'Follow a wide, straight line and count the lemons to the end.', 'Easier: do it holding a rail. Harder: make each lemon a little longer.'],
    ['Skates off', 'Sit down, take the skates off and stretch the inner thighs slowly.']),
  lesson('sk-one-foot', 'One-foot moments', 'Lift one foot for a short, steady glide.', { ...BASE, ages: ['9-12', '13+'], kit: KIT, levels: ['intermediate'], observe: ['balance', 'posture'], spec: ['inline skating', 'roller skating'] },
    ['Easy laps', 'After the kit check, three minutes of slow gliding and stopping.'],
    ['Lift and lower', 'Glide on two feet, lift one foot ankle high for one count, and put it down softly.', 'Six tries on each side with rest between. The coach stays alongside.'],
    ['Count calmly', 'Notice how many calm counts you can stay up before lowering the foot.', 'Easier: lift only the heel. Harder: use a softer knee and stay one count longer.'],
    ['Skates off', 'Sit, remove the skates, and stretch hips and ankles slowly.']),
  lesson('sk-share-floor', 'Share the floor', 'Skate in a small group with gaps, signals and calm stops.', { ...BASE, ages: SCHOOL, kit: [...KIT, C], observe: ['control', 'listening to instructions', 'confidence'], spec: ['roller skating', 'inline skating'] },
    ['Check and walk', 'Kit check with the coach, then walk the route in skates by the wall.'],
    ['One-way circle', 'Mark a big circle with cones. All go the same way, three steps apart, and stop on the hand signal.', 'Two minutes moving, one minute resting, four times. Four children at once; the others sit and give the signals.'],
    ['Give way', 'Practise waiting at a cone until the path is clear, then joining the circle.', 'Easier: three children at once. Harder: change direction together after a full stop.'],
    ['Slow and off', 'One very slow lap, then sit, take the skates off and stretch.']),
];
const GAMES = [
  game('sk-a-sway', 'Boat sway', 5, 'Shift weight gently.', { ...S, ages: ALL, kit: [F] }, ['Stand on a chosen spot.'], ['Pretend to stand on a boat. Lean slowly left, then right, with soft knees.', 'Twelve sways, rest, then twelve more.'], 'Hold a friend\'s hand.', 'Touch the knee on the side you lean to.'),
  game('sk-a-signal', 'Signal walk', 5, 'React to hand signals.', { ...S, ages: ALL, kit: [F] }, ['Everyone walks the same way round.'], ['Hand up means stop; flat hand means slow; arm out means turn.', 'Mix the signals for two minutes.'], 'Say the word with the signal.', 'Use signals with no talking.'),
  game('sk-a-gap-train', 'Keep the gap', 5, 'Stay a safe distance behind.', { ...S, ages: ALL, kit: [F] }, ['Lines of four, two steps apart.'], ['Follow the leader at a walk and keep the same gap when the leader slows.', 'Change the leader each minute.'], 'Put a hand out to measure the gap.', 'The leader changes pace.'),
  game('sk-a-knee-touch', 'Soft knee touches', 5, 'Bend low with a long back.', { ...S, ages: ALL, kit: [F] }, ['Feet a little apart.'], ['Bend the knees, touch both kneecaps, look up and stand tall.', 'Two sets of eight slow ones.'], 'Hold the back of a steady chair.', 'Stay low for three counts.'),
  game('sk-a-line-tiptoe', 'Narrow road', 5, 'Balance on a narrow path.', { ...S, ages: ALL, kit: [F, 'floor tape'] }, ['Tape two lines a hand apart.'], ['Walk between the lines with arms out and eyes ahead.', 'Go there and back four times.'], 'Make the road wider.', 'Stop and lift one heel at each end.'),
  game('sk-a-strap-spy', 'Strap spy', 5, 'Notice when kit does not fit.', { ...S, quiet: true, ages: ALL, kit: [F, ...PADS] }, ['The coach wears the kit with one thing wrong.'], ['Look closely and point to the loose or upside-down piece.', 'Say how to fix it, then check your own kit with an adult.'], 'Give a clue.', 'Leave two things wrong.'),
  game('sk-a-lemons', 'Three lemons', 10, 'Roll by moving the feet out and in.', { ...BASE, ages: SCHOOL, kit: KIT }, ['Full kit checked by the coach.'], ['Make three lemon shapes along a line, then stop.', 'Rest while two friends go. Six turns each.'], 'Hold a rail.', 'Make a slow half lemon with each foot.'),
  game('sk-a-scooter-push', 'Scooter pushes', 10, 'Push with one foot and stand on the other.', { ...BASE, ages: SCHOOL, kit: KIT }, ['Full kit checked by the coach.'], ['Keep one foot pointing ahead. Push gently to the side with the other, three times, then roll on both feet, plough and stop.', 'Change sides after four turns.'], 'Push beside a wall.', 'Bring the pushing foot in slowly after each push.'),
  game('sk-a-heel-brake', 'Heel brake practice', 10, 'Stop slowly with a heel brake.', { ...BASE, ages: SCHOOL, kit: KIT, spec: ['inline skating'] }, ['Check that each brake is fixed well; full kit checked by the coach.'], ['Standing still, slide the brake foot forward and lift its toes. Then roll slowly and press the heel down.', 'Six gentle stops with rest.'], 'Practise the foot position by a wall.', 'Stop beside a cone.'),
  game('sk-a-toe-drag', 'T-shape stop', 10, 'Slow down by drawing one foot behind.', { ...BASE, ages: ['9-12', '13+'], kit: KIT, levels: ['intermediate'], spec: ['roller skating'] }, ['Full kit checked by the coach.'], ['Roll slowly on one foot. Place the other behind it like a letter T and let it drag lightly.', 'Five on each side with rest.'], 'Make the T shape standing still.', 'Use an even lighter drag.'),
  game('sk-a-one-foot', 'Flamingo glide', 10, 'Balance for a moment on one foot.', { ...BASE, ages: ['9-12', '13+'], kit: KIT, levels: ['intermediate'] }, ['Full kit checked by the coach.'], ['Glide on two feet, lift one a little, count one, and set it down.', 'Swap feet. Eight calm tries.'], 'Lift only the heel.', 'Count two, with arms still.'),
  game('sk-a-back-wall', 'First backward steps', 10, 'Move backward slowly from a wall.', { ...BASE, ages: ['9-12', '13+'], kit: KIT, levels: ['intermediate'] }, ['Full kit checked. One child at a time, the coach behind with hands ready.'], ['The others sit. Face the wall, knees bent, and push off gently. Point the toes in and make three small steps back, looking over a shoulder.', 'Stop and rest after each try.'], 'Take one small step back, then stop.', 'Take five small steps back.'),
];

export const skating: AnyPack = {
  ...PACK_MANIFESTS.skating, version: 6,
  theme: { accent: 'sky', mood: ['Free', 'Sky', 'Steady'] },
  avatarProps: ['helmet', 'cone'],
  copy: {
    headlines: [['Steady feet.', 'Smooth glides.'], ['Balance first.', 'Confidence next.'], ['One push.', 'One glide.']],
    roadmapTitle: 'A month of steady rolling awaits.', monthTheme: 'rolling',
  },
  sessionTemplates: [...[
    template({ id: 'sk-posture', title: 'Balance and posture basics', objective: 'Practise a steady ready position and balance in shoes first.', ageBands: ALL, equipment: FLOOR,
      stages: [stage('warmup', 'Wake up the legs', 1, 'March on the spot, then gentle knee bends.'),
        stage('main', 'Ready position', 3, 'Knees soft, hands forward, eyes up; hold for five counts while the coach checks each child.'),
        stage('explore', 'Statue game', 2, 'Children walk around the room and freeze in the ready position on the signal.'),
        stage('close', 'Stretch and share', 1, 'Calf and thigh stretches; each child shows their steadiest ready position.')],
      materials: ['open floor space'], observe: ['balance', 'posture', 'listening to instructions'] }),
    template({ id: 'sk-fall', title: 'Falling safely', objective: 'Learn to fall forward onto the guards and get up again, on thick mats, in full kit.', ageBands: SCHOOL, equipment: [...KIT, 'thick mats'],
      stages: [stage('warmup', 'Kit check', 1, 'Coach checks every helmet strap and every guard before anyone stands up.'),
        stage('main', 'Safe fall', 3, 'One child at a time, coach beside them. From a low crouch on the mats: knees first, then the wrist guards, palms down with fingers lifted, chin up so the face stays away from the mat.'),
        stage('explore', 'Get up the safe way', 2, 'Kneel on one knee, hands on the knee, stand up slowly.'),
        stage('close', 'Calm down', 1, 'Sit, take off the skates and stretch.')],
      materials: ['thick mats', 'skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], observe: ['control', 'confidence', 'listening to instructions'] }),
    template({ id: 'sk-glide', title: 'Balance and gliding', objective: 'Make small pushes and short glides on flat ground with knees bent.', ageBands: SCHOOL, equipment: [...KIT, 'floor tape'],
      stages: [stage('warmup', 'Duck walk', 1, 'In full kit, children duck-walk on skates holding the coach\'s hand or a wall.'),
        stage('main', 'Push and glide', 3, 'First, holding a wall, practise the plough: toes in, heels out, press gently.', 'Then three children at a time, one lane each: one small push, glide on both feet, plough and stop at the line. The coach walks alongside; the others sit behind a line, skates still.'),
        stage('explore', 'Glide and count', 2, 'Children count how long each glide lasts; slow and steady wins.'),
        stage('close', 'Skates off and stretch', 1, 'Sit down to remove skates, then stretch.')],
      materials: ['floor tape', 'skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], observe: ['balance', 'control', 'confidence'] }),
    template({ id: 'sk-stop', title: 'Stopping with control', objective: 'Stop at a line with a slow plough stop.', ageBands: SCHOOL, equipment: [...KIT, 'floor tape'],
      stages: [stage('warmup', 'Walk on skates', 1, 'In full kit, take small steps along a wall or rail, then stand still.'),
        stage('main', 'Plough stop', 3, 'Coach demonstrates first. Standing at the wall, turn the toes in and press the heels gently out.', 'Then roll slowly for one or two steps beside the coach and use the same shape to stop. Learn this before any longer glide.'),
        stage('explore', 'Stop at the line', 2, 'Glide slowly towards a taped line and stop before it.'),
        stage('close', 'Review and stretch', 1, 'Each child names one thing that helped them stop.')],
      materials: ['floor tape', 'skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], observe: ['control', 'balance', 'listening to instructions'] }),
    template({ id: 'sk-turns', title: 'Gentle turns', objective: 'Turn slowly by looking and leaning a little.', ageBands: SCHOOL, equipment: [...KIT, 'cones'],
      stages: [stage('warmup', 'Glide warm-up', 1, 'Slow glides in a straight line in full kit.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Look and lean', 3, 'Look where you want to go and lean a little; slow wide curves around a cone.'),
        stage('explore', 'Cone curve', 2, 'Three children at a time glide slowly around widely spaced cones.'),
        stage('close', 'Skates off and stretch', 1, 'Sit down to remove skates, then stretch.')],
      materials: ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards', 'cones'], observe: ['control', 'balance', 'confidence'] }),
  ].map(t => careLesson(t, { ...BASE, ...CARE[t.id] })), ...LESSONS],
  activities: [...[
    activity('sk-a-statue', 'Statue balance', 5, 'Hold a steady balance in shoes.', ['Clear the floor.'], ['Children stand on one foot for five counts, arms out.', 'Swap feet.'], 'Hold a wall.', 'Hold for eight counts.', ALL, FLOOR, true),
    activity('sk-a-ready', 'Ready position check', 5, 'Find the knees-bent ready shape.', ['Clear the floor.'], ['Coach calls "ready"; children bend the knees, hands forward, eyes up.'], 'Coach shapes each child gently.', 'Hold for ten counts.', ALL, FLOOR, true),
    activity('sk-a-march', 'March and freeze', 5, 'Listen and control the body.', ['Clear the floor.'], ['March on the spot to a count of eight, then sink into the ready position on eight. Change the count each round.'], 'Slow marching.', 'Freeze on one foot.', ALL, FLOOR, true),
    activity('sk-a-duck', 'Duck walk on skates', 5, 'First steps on wheels.', ['Full kit checked by the coach.'], ['Toes out, small steps on skates along a wall.'], 'Hold the coach\'s hand.', 'Let go of the wall for three steps.', SCHOOL, KIT, true),
    activity('sk-a-glide', 'Glide and count', 10, 'Short, steady glides.', ['Full kit checked by the coach.'], ['Only children who can already do the plough stop. One push, glide on both feet while the others count out loud, then plough and stop at the line.'], 'Hold the coach\'s hand, or a wall or rail. Children never hold each other.', 'Two pushes, then a longer glide.', SCHOOL, [...KIT, 'floor tape'], true),
    activity('sk-a-stop-line', 'Stop at the line', 10, 'Stop with control.', ['Tape a line on the floor; full kit checked by the coach.'], ['Glide slowly to the line and stop before it with a plough stop.'], 'Start closer to the line.', 'Start a few steps further back.', SCHOOL, [...KIT, 'floor tape'], true),
    activity('sk-a-cone-curve', 'Cone curve', 10, 'Slow, wide turns.', ['Widely spaced cones; full kit checked.'], ['Glide slowly around each cone, looking where to go.'], 'Walk around the cones on skates.', 'Curve the other way.', SCHOOL, [...KIT, 'cones'], true),
    activity('sk-a-fall', 'Safe fall drill', 10, 'Fall and get up safely.', ['Thick mats down; full kit checked.'], ['One child at a time: bend low, then fall forward onto the knee guards, then the wrist guards, fingers lifted and chin up.', 'Get up on one knee.'], 'Kneel first, then fall.', 'Get up on the other knee.', SCHOOL, [...KIT, 'thick mats'], true),
    activity('sk-a-follow', 'Follow the leader glide', 10, 'Glide in a line with space.', ['Full kit checked by the coach.'], ['Four children at a time glide slowly in a line, a big gap between each, following the coach.'], 'Walk on skates.', 'The coach adds a slow curve.', SCHOOL, KIT, true),
  ].map(a => careActivity(a, { ...BASE, ...CARE[a.id] })), ...GAMES],
  roadmaps: [
    { id: 'sk-month-1', title: 'Rolling foundations', ageBands: SCHOOL, weeks: [
      // Kit check, falling, stopping, then wheels that roll (FIRST_LESSONS in safety.ts keeps it so).
      { theme: 'Kit and balance', templateIds: ['sk-kit-check', 'sk-posture'] },
      { theme: 'Falling safely', templateIds: ['sk-fall', 'sk-bend-sway'] },
      { theme: 'Stopping with control', templateIds: ['sk-stop'] },
      { theme: 'Push, glide and stop', templateIds: ['sk-glide', 'sk-stop'] }] },
    // In shoes only, so it needs no skates or helmet: the month for 3 to 5, and for older beginners until the coach has said that the kit is there.
    { id: 'sk-month-3-5', title: 'Balance before wheels', ageBands: ALL, weeks: [
      { theme: 'Ready shape', templateIds: ['sk-posture'] }, { theme: 'Bend and sway', templateIds: ['sk-bend-sway'] },
      { theme: 'Signals and space', templateIds: ['sk-space-signals'] }, { theme: 'Put it all together', templateIds: ['sk-posture', 'sk-bend-sway'] }] },
    { id: 'sk-month-9-12', title: 'Smooth rolling month', ageBands: ['9-12', '13+'], weeks: [
      { theme: 'Safe start again', templateIds: ['sk-kit-check', 'sk-fall'] }, { theme: 'Falling safely', templateIds: ['sk-fall'] },
      { theme: 'Stopping with control', templateIds: ['sk-stop'] }, { theme: 'Glide and lemons', templateIds: ['sk-glide', 'sk-lemons'] }] },
  ],
  observationDimensions: ['balance', 'posture', 'control', 'confidence', 'listening to instructions'],
  faqDefaults: { learn: 'Balance, gliding, stopping and gentle turns on flat ground, step by step under supervision.', bring: 'Skates that fit, a helmet, and knee, elbow and wrist guards. No one skates without the full kit.' },
  opportunities: {
    weekend: ['Weekend balance and gliding session'], oneToOne: 'One-to-one first-wheels session', short: ['Two-week stopping and turning programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer skating camp' }], advanced: 'Steady skaters group', onlineAllowed: false, complementary: ['Balance games', 'Yoga for kids'],
  },
  basicKit: ['cones', 'floor tape'],
  welcomeKit: { bring: ['Comfortable shoes for the first class', 'Skates that fit, once the coach has advised you', 'Helmet', 'Knee, elbow and wrist guards', 'Water bottle'], howClassesRun: 'Every class starts with a kit check and balance in shoes, then supervised practice on flat ground, and ends with skates off and a stretch.' },
  feedbackWords: feedback('sk', [
    ['balance', 'Stands steady with soft knees', 'Finds balance again after a wobble', 'Moves weight from foot to foot', 'Next: keep the hands in front'],
    ['posture', 'Looks ahead, not down', 'Keeps knees bent', 'Holds a long back', 'Next: bend a little lower'],
    ['control', 'Stops at the line', 'Goes at a calm pace', 'Keeps a gap from others', 'Next: start to stop a little earlier'],
    ['confidence', 'Lets go of the wall', 'Tries again after a tumble', 'Asks for a hand when needed', 'Next: choose one new thing to try'],
    ['listening to instructions', 'Follows hand signals', 'Waits for the kit check', 'Remembers the one-way rule', 'Next: lead the signal game'],
  ]),
  parentQuestions: lines('sk-q', [
    ['Which skates should we buy?', 'Wait until after the first class. Skates should hold the ankle firmly with toes just brushing the end. Skates bought to grow into are harder to control.'],
    ['Is the full kit really needed?', 'Yes, each time: helmet, knee, elbow and wrist guards. A child without the full kit joins the balance games in shoes.'],
    ['Why does my 4-year-old not skate yet?', 'Children up to 5 learn balance, signals and kit in shoes first. Wheels start at 6. It is a gentle and safe start.'],
    ['Are tumbles normal?', 'A few small ones are, which is why children learn to go down onto their guards on mats first. The coach tells you about any bump the same day.'],
    ['Can we practise on the road?', 'Please do not. Use a flat, dry, closed space with an adult, never a road, car park or slope.'],
    ['How do we look after the kit?', 'Dry it after class, check wheels and straps each week, and replace a helmet that has had a hard knock.'],
  ]),
  tips: tipLines('sk-t', [
    ['Check kit in the same order', 'Helmet, wrists, elbows, knees, laces. The same order each day means nothing is missed.', 'first steady'],
    ['Sweep first', 'One small stone can stop a wheel. Sweep the floor before children put their skates on.', 'new first steady'],
    ['One way round', 'Fix the direction for the day and tell everyone, parents included.', 'first steady'],
    ['Begin in shoes', 'Plan a first class of stance, stops and balance on the floor. Skates can wait a week.', 'new first'],
    ['Look at the kit with parents', 'Show how a helmet sits and how pads close before the first class.', 'new first'],
    ['Mark spare kit by size', 'Coloured tape on helmets and pads makes changing groups much quicker.', 'growing'],
    ['Keep beginners apart', 'When groups share a floor, give new learners their own marked end and their own adult.', 'growing'],
  ]),
  homeTasks: homeLines('sk-home', [
    ['3-5 6-8 9-12 13+', 'balance', 'In shoes, lift one foot near a wall for five counts.'],
    ['3-5 6-8 9-12 13+', 'posture', 'In shoes, bend your knees, look ahead and count to ten.'],
    ['3-5 6-8', 'listening to instructions, control', 'In shoes, walk on "green" and stop when someone says "red".'],
    ['3-5 6-8 9-12 13+', 'posture, confidence', 'In shoes, show someone your V: heels together, toes apart.'],
    ['6-8 9-12 13+', 'control', 'In shoes, walk six slow steps and stop without a wobble.'],
    ['3-5 6-8', 'balance, control', 'In shoes, walk along a floor line with your arms in front.'],
    ['3-5 6-8 9-12 13+', 'confidence', 'In shoes, show someone how you make your knees soft.'],
    ['6-8 9-12 13+', 'listening to instructions, balance', 'In shoes, shift your weight left or right when someone calls.'],
  ]),
  growthIdeas: lines('sk-g', [
    ['Balance before wheels class', 'A short shoes-only class for ages 3 to 5, with a kit try-on at the end.'],
    ['Kit check morning', 'Families bring their kit; you help them check fit and straps before the term.'],
    ['Stopping block', 'Four weekly lessons for ages 6 and up only on calm stops and gentle turns.'],
    ['Family helper session', 'Show parents how to stand, support and give signals safely.'],
  ]),
  review: REVIEW,
};
