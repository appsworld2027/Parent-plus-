// Swimming course v1 (physical, high-risk). AI-drafted 23 Dec 2026 (P289), not reviewed by a qualified coach. Anything in the water needs
// a shallow, standing-depth pool AND a qualified adult at the water (safety.ts refuses it otherwise). Never offered: deep water, diving
// or jumping in, underwater swimming, breath holding. Ages 6+; water classes for 3 to 5 need a parent in the water and a
// specialist, so they are left out. Only land practice is published for now (see below).
import type { AgeBand } from '../types';
import { SPORT_MANIFESTS } from './lanes/sport';
import type { AnyPack } from './manifests';
import { feedback, game, lesson, lines, REVIEW, type Care } from './sport';
import { homeLines, tipLines } from './words';

const ALL: AgeBand[] = ['6-8', '9-12', '13+'], UP: AgeBand[] = ['9-12', '13+'];
const F = 'open floor space', M = 'mats', P = 'shallow pool', Q = 'qualified adult at the water', K = 'kickboards';
const LAND: Care = { space: 'dry, non-slip floor indoors or in the shade, one big step between children', stop: 'a child is dizzy, hurt or too warm', place: ['hall', 'studio', 'at_home', 'school'] };
const WATER: Care = { space: 'a roped-off part of the shallow pool where every child stands with shoulders above the surface; one adult in the water for every four beginners, within arm\'s reach of the child who is trying; and a lifeguard or a swimming teacher trained in rescue on the side, who only watches',
  stop: 'a child shivers, coughs, tires or looks worried; everyone comes out and goes indoors if the qualified adult must leave, thunder is heard or lightning is seen (wait 30 minutes after the last one), or the floor of the pool cannot be seen', place: ['pool'] };
const DECK: Care = { ...WATER, space: 'one adult stands in the water at the foot of the steps; one child on the steps at a time; the others sit against the wall, well back from the edge, with a second adult trained in rescue who only watches; walking only' };

// HELD BACK, NOT PUBLISHED (P125 and P280, 23 Dec 2026): nothing in the water reaches a coach until a qualified swimming teacher has read
// POOL_LESSONS, POOL_GAMES and POOL_MONTHS. `swimming` below, the course the app and the database load, is dry-land practice and water safety only.
const POOL_LESSONS = [
  lesson('sw-water-hello', 'Hello, water', 'Enter by the steps, walk in the shallow pool and feel at ease.', { ...WATER, ages: ALL, kit: [P, Q, 'ping-pong ball'], observe: ['water confidence', 'water safety'], spec: ['water confidence', 'learn to swim'] },
    ['On the side', 'Stand against the wall, well back from the edge, for two minutes of arm circles and marching on the spot. Agree the stop signal and count the children aloud.'],
    ['Steps and walking', 'Turn to face the steps and climb in slowly, feet first, one at a time, holding the rail. Walk along the wall with one hand on it, there and back three times.', 'Scoop water over the arms and shoulders. Then walk away from the wall and back beside an adult.'],
    ['Wash the face', 'Scoop water, wash the cheeks, then the forehead. Blow a ping-pong ball along the surface.', 'Easier: use a wet hand only. Harder: walk sideways while blowing.'],
    ['Out and warm', 'Climb out by the steps, count everyone, and wrap up in a towel. Walk slowly and stretch the arms.']),
  lesson('sw-breathing', 'Bubbles and breathing', 'Breathe out into the water and in above it, in an easy rhythm.', { ...WATER, ages: ALL, kit: [P, Q], observe: ['breathing', 'water confidence'], spec: ['water confidence', 'learn to swim'] },
    ['Walk and warm', 'Two minutes: walk in the shallow pool, swinging the arms.'],
    ['Blow, lift, breathe', 'Hold the wall. Put the mouth in and hum bubbles, lift and breathe in. Repeat five times, then rest.', 'When happy, put the mouth and nose in. Three sets of five. Breathing out never stops while the face is in.'],
    ['Bubble talk', 'Say your name in bubbles; a partner guesses. Then blow bubbles while walking five steps.', 'Easier: lips only. Harder: turn the head to the side to breathe in.'],
    ['Slow and warm', 'Walk slowly to the steps, climb out, count everyone and stretch the neck gently with a towel on.']),
  lesson('sw-float', 'Star and pencil floats', 'Float on the back and front with support, then stand up again.', { ...WATER, ages: ALL, kit: [P, Q], observe: ['body position', 'water confidence'], spec: ['learn to swim', 'water confidence'] },
    ['Stand-up practice', 'Hold the wall with both hands. Lift the feet, then tuck the knees and place both feet down. Five times.'],
    ['Supported floats', 'An adult supports the head and back of one child at a time. Ears in, tummy up, look at the ceiling or sky for five counts.', 'Tuck the knees, press the hands down and stand. Four turns each; waiting children hold the wall.', 'Front float: hold the adult\'s hands, put the face in and blow out. Lift the face, tuck the knees, press the hands down and put both feet on the floor. Four turns each.'],
    ['Star to pencil', 'From a star float, slowly bring the arms and legs together like a pencil, with an adult\'s hand ready beneath.', 'Easier: keep the head on the adult\'s shoulder. Harder: the adult moves the hand a little lower, still ready.'],
    ['Warm up again', 'Climb out by the steps and count everyone. Dry off, breathe slowly and stretch the back.']),
  lesson('sw-glide-kick', 'Glide and kick', 'Push gently from the wall, glide long and add small kicks.', { ...WATER, ages: ALL, kit: [P, Q, K], observe: ['body position', 'kicking', 'breathing'], spec: ['learn to swim', 'swimming strokes'] },
    ['Wall kicks', 'Hold the wall and make small kicks from the hips for twenty seconds, rest, and repeat three times.'],
    ['Push and glide', 'One child goes at a time; the others hold the wall. Hold a kickboard with straight arms and keep the chin on the water, or put the face in and blow out. Push softly to an adult three steps away, then stand up. Six turns.', 'Add small, quick kicks. Rest at the wall after each turn.'],
    ['Quiet kicks', 'Can you kick so that the splash is tiny? Try it on the front with the board, then hugging the board on the back beside an adult.', 'Easier: the adult pulls the board. Harder: kick to an adult five steps away.'],
    ['Loosen the legs', 'Walk slowly in the shallow pool, climb out, count everyone and stretch the calves.']),
  lesson('sw-front-crawl', 'Front crawl arms', 'Add long arm pulls and side breathing to a kick.', { ...WATER, ages: UP, kit: [P, Q, K], levels: ['beginner', 'intermediate'], observe: ['arm action', 'breathing', 'kicking'], spec: ['swimming strokes'] },
    ['Swim-ready', 'Three minutes: walk, then glide and kick two short widths with a board.'],
    ['One arm, then two', 'Hold the board with one hand. Reach, pull down to the hip and lift the elbow over. Six pulls each side.', 'Change arms each time and turn the head to the side to breathe in. Four short widths with thirty seconds of rest.'],
    ['Count your pulls', 'Count the pulls in one short width. Now reach longer and count again. Breathe whenever you need to; if you get puffed, stop and stand.', 'Easier: stand and practise the arms. Harder: try it without the board, along the wall side.'],
    ['Easy finish', 'One slow width on the back beside an adult, then climb out, count everyone and stretch both shoulders.']),
  lesson('sw-backstroke', 'Backstroke basics', 'Kick on the back with a high tummy and add slow arms.', { ...WATER, ages: UP, kit: [P, Q, K], levels: ['beginner', 'intermediate'], observe: ['body position', 'arm action'], spec: ['swimming strokes'] },
    ['Back floats', 'Two supported back floats each, then walk and circle the arms backward.'],
    ['Kick, then reach', 'Hug a board on the tummy and kick on the back for a short width, with an adult alongside. Look straight up.', 'Put the board away. Kick with arms by the sides, then lift one straight arm at a time, little finger in first. Four widths with rest.'],
    ['Stand before the wall', 'One child at a time. An adult stands at the wall with a hand ready behind the child\'s head. Kick on the back towards the wall; when the adult says "stand", tuck the knees and stand up two steps before it.', 'Easier: keep the board. Harder: change arms smoothly without a pause.'],
    ['Out and stretch', 'Walk slowly, climb out, count everyone and stretch chest and shoulders.']),
  lesson('sw-breast-legs', 'Breaststroke legs', 'Feel the bend, turn and squeeze of a breaststroke kick.', { ...WATER, ages: UP, kit: [P, Q, K, F], levels: ['beginner', 'intermediate'], observe: ['kicking', 'body position'], spec: ['swimming strokes'] },
    ['On dry floor', 'Sit on the non-slip side. Bend the knees, turn the feet out, push round and squeeze the legs together. Ten slow ones.'],
    ['Wall, then board', 'Hold the wall and do six slow kicks while an adult checks that the feet turn out. Stop if the knees feel sore.', 'Hold a board and kick across a short width: bend, turn, squeeze, glide for two counts. Four widths with rest.'],
    ['Long glide game', 'Kick, glide for two counts, lift the face and breathe in, every time. Can you keep that rhythm for one short width? Smooth and easy is the aim.', 'Easier: on the back, holding a board. Harder: breathe in as the heels come up.'],
    ['Soft knees', 'Walk slowly, climb out, count everyone and stretch the inner thighs gently.']),
  lesson('sw-safe-return', 'Roll, rest, return', 'Turn onto the back to rest, then get back to the wall.', { ...WATER, ages: ALL, kit: [P, Q], observe: ['water safety', 'body position'], spec: ['water confidence', 'learn to swim'] },
    ['Walk and float', 'Two minutes: walk, then one supported back float each.'],
    ['Turn to rest', 'Glide on the front beside an adult. Turn onto the back, rest for five easy breaths, then stand up. Five turns with rest between.', 'Next, turn from the back to the front and paddle three pulls to the wall.'],
    ['Find the wall', 'Two children go at a time, each with an adult beside them; the others hold the wall. Walk or paddle to the wall the adult names, hold on with both hands and move along to the steps.', 'Easier: walk all the way. Harder: rest on the back once on the way.'],
    ['Count and calm', 'Climb out by the steps and count everyone. Sit wrapped in a towel, breathe slowly, and say the first golden rule again.']),
];
const POOL_GAMES = [
  game('sw-a-steps-in', 'Climb in, climb out', 5, 'Enter and leave by the steps.', { ...DECK, ages: ALL, kit: [P, Q], spec: ['water confidence'] }, ['Count the children aloud.'], ['One at a time, turn to face the steps and hold the rail.', 'Climb down, touch the floor with both feet, then climb out again. Three turns.'], 'Hold an adult\'s hand.', 'Move along the wall to a second exit.'),
  game('sw-a-pool-walk', 'Shallow pool parade', 5, 'Keep balance while moving through water.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['water confidence'] }, ['Children line up along the wall.'], ['Walk like a giant, then like a crab, then on tiptoe, following the adult.', 'Change the walk every thirty seconds.'], 'Keep one hand on the wall.', 'Walk backward slowly beside an adult.'),
  game('sw-a-rain', 'Make your own rain', 5, 'Get used to water on the face.', { ...WATER, ages: ALL, kit: [P, Q, 'plastic cups'], spec: ['water confidence'] }, ['One cup for each child.'], ['Pour water on one hand, then a shoulder, then the back of the head.', 'Each child decides whether to pour it over the hair. Nobody pours on a friend.'], 'Stop at the shoulders.', 'Let it run down the face while breathing out.'),
  game('sw-a-hum', 'Humming bubbles', 5, 'Breathe out steadily with the mouth in the water.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['water confidence', 'learn to swim'] }, ['Everyone holds the wall.'], ['Breathe in, put the lips in and hum a tune.', 'Lift the chin and breathe in again. Five hums, rest, five more.'], 'Hum with the chin just touching.', 'Put the nose in as well.'),
  game('sw-a-toy-look', 'What can you see?', 5, 'Look down while breathing out.', { ...WATER, ages: ALL, kit: [P, Q, 'coloured toys'], spec: ['water confidence'] }, ['An adult holds a toy just below the surface.'], ['Put the eyes in, breathe out, and lift up to say the colour.', 'Three turns each, with goggles if the child likes.'], 'Look from above the surface.', 'Say two things about the toy.'),
  game('sw-a-back-float', 'Starfish rest', 5, 'Relax on the back with support.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['learn to swim', 'water confidence'] }, ['One child at a time with an adult; others hold the wall.'], ['Lean back until the ears are in. The adult supports the head and back.', 'Open the arms and legs like a starfish and take five easy breaths. Then tuck the knees, press the hands down and stand, with the adult\'s hand still behind the back.'], 'Keep the feet on the floor and lean back only.', 'Close the star into a long pencil.'),
  game('sw-a-stand-up', 'Tuck and stand', 5, 'Return to the feet from a float.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['learn to swim'] }, ['Each child faces the wall and holds it.'], ['Let the legs rise behind and blow out while the face is in.', 'Tuck the knees to the tummy, press down, lift the face and put both feet on the floor. Six turns.'], 'Lift one foot at a time.', 'Do it holding an adult\'s hands, away from the wall.'),
  game('sw-a-rocket', 'Slow rocket glide', 10, 'Push off gently and stay long.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['learn to swim'] }, ['An adult stands three steps from the wall.'], ['One foot on the wall, arms long. Push softly and glide to the adult with the face in, breathing out.', 'Stand up before the next child goes. Five turns.'], 'Glide while holding the adult\'s hands.', 'The adult stands four steps away; the child still finishes at the adult\'s hands.'),
  game('sw-a-board-kick', 'Quiet kickboard', 10, 'Kick with small, steady movements.', { ...WATER, ages: ALL, kit: [P, Q, K], spec: ['learn to swim', 'swimming strokes'] }, ['Two children kick at a time with an adult between them; the others hold the wall.'], ['Hold the board with long arms and kick a short width, keeping the splash small.', 'Rest for thirty seconds. Four widths. A board is for practice only; it does not keep a child safe.'], 'An adult pulls the front of the board.', 'Put the face in and breathe out for three kicks.'),
  game('sw-a-back-kick', 'Board on the tummy', 10, 'Kick on the back with the hips up.', { ...WATER, ages: ALL, kit: [P, Q, K], spec: ['swimming strokes'] }, ['An adult walks beside each child who is trying.'], ['Hug the board on the tummy, look up and kick with long legs.', 'An adult stands two steps before the wall. When the adult says "stand", tuck the knees and stand up. Three turns.'], 'Rest the head on the adult\'s shoulder.', 'Hold the board over the knees and keep it still.'),
  game('sw-a-catch-up', 'Hand meets hand', 10, 'Finish one arm pull before starting the next.', { ...WATER, ages: UP, kit: [P, Q, K], spec: ['swimming strokes'] }, ['The next swimmer leaves only when the one in front is standing at the other side.'], ['Hold the board with both hands. Pull with the right, turn the head to breathe in, bring the hand back to the board, then the left. Breathe whenever you need to; if puffed, stop and stand.', 'Four short widths, resting after each.'], 'Stand and do the arms only.', 'Swim it with no board, touching hand to hand.'),
  game('sw-a-paddle-wall', 'Paddle to the wall', 5, 'Reach the wall calmly from a short way out.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['learn to swim', 'water confidence'] }, ['Start two steps from the wall, beside an adult.'], ['Lean forward and paddle with both hands, kicking gently, until the wall is reached.', 'Hold on with both hands and turn to smile. Four turns.'], 'Walk with paddling hands.', 'Start four steps away.'),
  game('sw-a-breathe-three', 'One, two, breathe', 10, 'Find a steady breathing pattern in front crawl.', { ...WATER, ages: UP, kit: [P, Q], levels: ['intermediate'], spec: ['swimming strokes'] }, ['Swim beside the wall, one behind the other. Leave only when the one in front is standing.'], ['Always breathe on the same side: breathe out for one pull, turn and breathe in on the next.', 'Swim one short width, rest until breathing is easy, and repeat four times.'], 'Hold a board with one hand and breathe on every pull of the other arm.', 'Breathe on the third pull, so the side changes each time. Go back if you feel short of air.'),
  game('sw-a-stroke-count', 'Fewer, longer pulls', 10, 'Reach longer, not faster.', { ...WATER, ages: UP, kit: [P, Q], levels: ['intermediate'], spec: ['swimming strokes'] }, ['Mark a short width.'], ['Count the pulls for one width at an easy pace.', 'Rest until breathing is easy, reach a little further, and count again. Breathe at least once in every two pulls. Each child compares only with their own last count.'], 'Count kicks with a board.', 'Do it on the back as well.'),
  game('sw-a-turn-rest', 'Turn over and rest', 5, 'Move from the front to a restful back float.', { ...WATER, ages: ALL, kit: [P, Q], spec: ['water confidence', 'learn to swim'] }, ['One child at a time, with an adult within arm\'s reach.'], ['Glide on the front, turn the head and shoulder, and end on the back.', 'Breathe easily for five counts, then stand.'], 'The adult turns the child gently.', 'Turn back to the front and paddle to the wall.'),
  game('sw-a-pass-toy', 'Pass the floating toy', 5, 'Move and share calmly in a group.', { ...WATER, ages: ALL, kit: [P, Q, 'coloured toys'], spec: ['water confidence'] }, ['Stand in a circle, shoulders above the surface.'], ['Push a floating toy to a friend and say their name.', 'After two minutes, everyone takes one step to the left.'], 'Pass it by hand.', 'Push it with one finger only.'),
];
const POOL_MONTHS = [
  { id: 'sw-month-6-8', title: 'Water confidence month', ageBands: ['6-8'] as AgeBand[], weeks: [
    { theme: 'Safe near water', templateIds: ['sw-safety-first', 'sw-land-shapes'] }, { theme: 'Hello water, first bubbles', templateIds: ['sw-water-hello', 'sw-breathing'] },
    { theme: 'Float with a helper', templateIds: ['sw-float'] }, { theme: 'Glide, turn and return', templateIds: ['sw-glide-kick', 'sw-safe-return'] }] },
  { id: 'sw-month-9-12', title: 'Glide to first strokes', ageBands: ['9-12'] as AgeBand[], weeks: [
    { theme: 'Safety and breathing', templateIds: ['sw-safety-first', 'sw-breathing'] }, { theme: 'Float and glide', templateIds: ['sw-float', 'sw-glide-kick'] },
    { theme: 'First front crawl', templateIds: ['sw-front-crawl'] }, { theme: 'On the back and home', templateIds: ['sw-backstroke', 'sw-safe-return'] }] },
  { id: 'sw-month-13', title: 'Smooth strokes month', ageBands: ['13+'] as AgeBand[], weeks: [
    { theme: 'Safety, breathing and float', templateIds: ['sw-safety-first', 'sw-breathing', 'sw-float'] }, { theme: 'Glide and front crawl', templateIds: ['sw-glide-kick', 'sw-front-crawl'] },
    { theme: 'Backstroke rhythm', templateIds: ['sw-backstroke'] }, { theme: 'Breaststroke legs', templateIds: ['sw-breast-legs', 'sw-safe-return'] }] },
];

// What the course says to coaches and families once the pool lessons are released.
const POOL_TALK: Partial<AnyPack> = {
  copy: { headlines: [['Easy breaths.', 'Calm water.'], ['Float first.', 'Glide next.'], ['Safe by the pool.', 'Happy in the water.']], roadmapTitle: 'A month of water confidence awaits.', monthTheme: 'water confidence' },
  observationDimensions: ['water confidence', 'breathing', 'body position', 'kicking', 'arm action', 'water safety'],
  feedbackWords: feedback('sw', [
    ['water confidence', 'Climbs in by the steps calmly', 'Moves away from the wall beside an adult', 'Enjoys water on the face', 'Next: try the same thing with a little less support'],
    ['breathing', 'Breathes out into the water', 'Lifts the face to breathe in without rushing', 'Keeps an easy rhythm', 'Next: turn the head to the side to breathe'],
    ['body position', 'Stays long in a glide', 'Keeps the tummy up in a back float', 'Stands up calmly from a float', 'Next: look down, not forward'],
    ['kicking', 'Kicks from the hips', 'Keeps the kicks small and steady', 'Relaxes the ankles', 'Next: kick with longer legs'],
    ['arm action', 'Reaches forward before pulling', 'Pulls all the way to the hip', 'Moves the arms one after the other', 'Next: lift the elbow first'],
    ['water safety', 'Waits for the adult before going in', 'Walks at the poolside', 'Knows how to call for help', 'Next: teach one safety rule at home'],
  ]),
  faqDefaults: { learn: 'Water safety, long body shapes, kicking, arm paths and easy breathing on land. Anything in the water is planned by the coach with a qualified adult at the water.', bring: 'A swimsuit, cap, goggles if used, towel, slippers with grip, a water bottle and warm clothes for afterwards.' },
  parentQuestions: lines('sw-q', [
    ['Who watches my child?', 'A qualified adult stays at the water for the whole class, with one adult in the water for every four beginners. If that person has to leave, everyone comes out.'],
    ['How deep is the water?', 'Children stay where they can stand with their shoulders above the surface. This course does not use deep water.'],
    ['My child is afraid. Is that a problem?', 'Not at all. Your child can start with walking and bubbles and moves on only when ready. Nobody is pushed or dipped.'],
    ['How soon can a child swim alone?', 'It is different for each child, so we do not promise a date. Even a child who swims well must always have an adult watching at the water.'],
    ['When should we stay home?', 'Stay home with a fever, cough, upset tummy, ear pain, eye infection, open cut or skin infection. Tell the coach about asthma, fits or any medical condition before the first class.'],
    ['What can we practise at home?', 'Only dry practice: long arrow shapes, seated kicks and slow windmill arms on the floor, with an adult nearby. Please do not practise in a bath, bucket or tank, and leave swimming for class.'],
    ['What about food?', 'A light snack about an hour before class is usually enough. Bring water and a small snack for afterwards.'],
  ]),
  tips: lines('sw-t', [
    ['Count in, count out', 'Count the children aloud as they enter, every time the activity changes and as they leave. In between, the person on the side never looks away.'],
    ['Know this before anyone gets in', 'Who watches from the side, where the rescue pole and float ring are, and who rings 112. If a child panics, hold them under the arms from behind, lift the face clear and walk to the wall. Then everyone comes out. A child who went under or keeps coughing needs a doctor that day, even if they seem well.'],
    ['No trained adult, no water', 'If the lifeguard or trained teacher is late, teach the land lesson. Never start in the water while you wait.'],
    ['Short and warm', 'Thirty minutes in the water is plenty for young beginners. End early if anyone shivers.'],
  ]),
  growthIdeas: lines('sw-g', [
    ['Water safety morning', 'A one-hour land session on the golden rules, open to families before the summer holidays.'],
    ['Nervous starter group', 'A small class for children who are unsure, with walking, bubbles and floats only.'],
    ['Stroke tidy-up block', 'Four weekly lessons for ages 9 and up on long pulls and side breathing.'],
    ['Rainy-day land class', 'When the pool is shut, offer the long-shapes lesson in a hall in place of a cancelled class.'],
  ]),
  opportunities: { weekend: ['Weekend water confidence session', 'Family water safety morning'], oneToOne: 'Individual shallow-water session', short: ['Two-week summer water confidence course', 'Four-week stroke basics programme'],
    seasonal: [{ months: [3, 4, 5, 6], idea: 'Summer water safety and confidence course' }, { months: [11, 12, 1], idea: 'Winter land practice for strokes and shapes' }], advanced: 'Smooth strokes group in the shallow pool', onlineAllowed: false, complementary: ['Yoga for kids', 'Stretching and movement'] },
  welcomeKit: { bring: ['Swimsuit and cap', 'Towel', 'Slippers with grip', 'Water bottle', 'Warm, dry clothes'], howClassesRun: 'Every class starts with a head count and a warm-up on land, stays in shallow water with a qualified adult at the water, and ends with everyone out, counted, dry and warm.' },
};

export const swimming: AnyPack = {
  ...SPORT_MANIFESTS.swimming, version: 4,
  theme: { accent: 'sky', mood: ['Calm', 'Sky', 'Fresh'] },
  avatarProps: ['mat', 'whistle', 'towel'],
  copy: { headlines: [['Easy breaths.', 'Calm water.'], ['Long and calm.', 'Kick and reach.'], ['Safe near water.', 'Strong on land.']], roadmapTitle: 'A month of getting ready awaits.', monthTheme: 'getting ready for water' },
  sessionTemplates: [
    lesson('sw-land-shapes', 'Long shapes on land', 'Learn long, straight body shapes and easy breathing before going near water.', { ...LAND, ages: ALL, kit: [F, M], observe: ['body position', 'listening to instructions'], spec: ['learn to swim', 'swimming strokes'] },
      ['Warm the joints', 'Two minutes: march, then ten slow arm circles forward and ten back.', 'Circle the ankles and stretch the toes.'],
      ['Arrow and star', 'Lie on the mat. Arrow: arms long beside the ears, legs together. Star: arms and legs wide. Five slow breaths in each, four times.', 'Breathe in through the mouth, breathe out slowly through the nose. Keep the breathing easy all the time.'],
      ['Little kicks', 'Sit with hands behind and make small, quick kicks from the hips for twenty seconds. Rest and repeat three times.', 'Easier: one leg at a time. Harder: lie on the front and kick with long legs.'],
      ['Loosen and rest', 'Stretch shoulders and calves gently, then lie still for five easy breaths.']),
    lesson('sw-safety-first', 'Water safety on land', 'Know the rules that keep everyone safe near water, and practise calling for help.', { ...LAND, ages: ALL, kit: [F, 'empty closed bottle', 'towel'], observe: ['water safety', 'listening to instructions'], spec: ['learn to swim', 'water confidence'] },
      ['Stop, look, listen', 'Two minutes: walk round the room. One clap means stop, two claps mean come to the coach.'],
      ['Five golden rules', 'Ask a grown-up first. Wait for the grown-up to be there. Walk, never run. Go in slowly, feet first, by the steps. Never push or hold a friend. Say each rule and act it out.', 'Practise help: do not go in after a friend. Shout "help" and fetch an adult. Then throw a ring or an empty closed bottle. Ages 6 to 8 practise only the shout, the fetching and the throw.', 'Ages 9 and up, only if no adult is near: lie flat with your whole body well back from the edge, hold out a long stick or towel, and let go at once if you are being pulled.'],
      ['What would you do?', 'Read out four short stories, such as "A toy has blown towards the water." Groups show the safe answer.', 'Easier: choose from two answers. Harder: explain it to the class.'],
      ['Calm finish', 'Sit still, take five slow breaths, and each say one rule to share at home.']),
    lesson('sw-land-kick', 'Kick from the hips', 'Feel long legs, loose ankles and a steady rhythm on the mat.', { ...LAND, ages: ALL, kit: [F, M], observe: ['kicking', 'body position'], spec: ['learn to swim', 'swimming strokes'] },
      ['Ankles awake', 'Two minutes: march, then sit and draw five slow circles with each foot.'],
      ['Three ways to kick', 'Sit with hands behind: small, quick kicks for fifteen seconds. Rest for thirty.', 'Lie on the back, arms by the sides: long, slow kicks from the hips. Then lie on the front, forehead on the hands. That is one round: do four, with two minutes of rest between.', 'In the rest, one child shows a kick and a friend says whether the legs stay long.'],
      ['Kick to the count', 'The coach counts one to six; make one small kick for each number and stop still at the end.', 'Easier: one leg at a time. Harder: keep the toes long and the knees soft while the count goes quicker.'],
      ['Loosen the legs', 'Stretch calves and the front of the thighs slowly, then lie still for five easy breaths.']),
    lesson('sw-land-arms', 'Reach, pull, finish', 'Practise long arm paths and an easy side breath while standing.', { ...LAND, ages: ALL, kit: [F], observe: ['arm action', 'breathing'], spec: ['swimming strokes'] },
      ['Shoulders ready', 'Two minutes: lift and lower the shoulders, then ten slow arm circles forward and ten back.'],
      ['One arm, other arm', 'Stand two big steps from the next child, all facing the same way. Bend forward a little, one hand resting on the thigh. Reach the other arm forward, pull it down past the hip and lift the elbow over. Eight slow ones on each side.', 'Now change arms smoothly. Turn one ear to the shoulder to breathe in as that arm finishes. Four sets of eight with a rest between.'],
      ['Back-of-the-hand path', 'Stand tall against a wall. Lift one straight arm up past the ear and bring it down to the side, then the other.', 'Easier: one arm for the whole turn. Harder: change arms without a pause for thirty seconds.'],
      ['Ease and breathe', 'Hug yourself to stretch the back of the shoulders, five slow breaths on each side.']),
    lesson('sw-land-help', 'Help from the ground', 'Know how to call for help and stay out of danger yourself.', { ...LAND, ages: ALL, kit: [F, 'towel', 'floor tape'], observe: ['water safety', 'listening to instructions'], spec: ['water confidence', 'learn to swim'] },
      ['Loud and clear', 'Two minutes: walk round the room; on the clap, stop, face the coach and call "Help!" together.'],
      ['Shout, fetch, throw', 'Tape a line on the floor: one side is water, the other is ground. One child sits on the water side and calls. The others stay on the ground side, shout for an adult, fetch the coach and throw a rolled towel to land near. The towel stands for a ring or an empty closed bottle.', 'Say the number 112 aloud; do not ring it. Practise saying who you are and where you are. Change jobs until each child has had a turn.'],
      ['Flat and far', 'Ages 6 to 8 shout, fetch and throw only. Ages 9 and up, only when no adult is near: lie flat well back from the line, hold out the towel, and let go at once if it is pulled.', 'Easier: practise only the shout. Harder: one child explains each step to the group.'],
      ['Quiet circle', 'Sit, breathe slowly, and each name one grown-up they would fetch.']),
  ],
  activities: [
    game('sw-a-arrow', 'Arrow stretch', 5, 'Make a long, straight body.', { ...LAND, ages: ALL, kit: [F], spec: ['learn to swim', 'swimming strokes'] }, ['Stand with the back near a wall.'], ['Stretch both arms up beside the ears, one hand on the other.', 'Stand tall for five easy breaths, then shake loose. Five times.'], 'Keep the arms a little apart.', 'Rise onto the toes and stay long.'),
    game('sw-a-seated-kick', 'Seated flutter', 5, 'Kick from the hips with loose ankles.', { ...LAND, ages: ALL, kit: [F, M], spec: ['learn to swim', 'swimming strokes'] }, ['Children sit on mats with hands behind them.'], ['Lift both legs a little and make small up-and-down kicks for fifteen seconds.', 'Rest for fifteen. Four rounds.'], 'Keep one heel on the mat.', 'Point the toes and make the kicks smaller and quicker.'),
    game('sw-a-side-breath', 'Turn and breathe', 5, 'Learn to turn the head without lifting it.', { ...LAND, ages: ALL, kit: [F], spec: ['swimming strokes'] }, ['Stand and bend forward a little, hands on the knees.'], ['Look down and breathe out. Turn one ear to the shoulder and breathe in.', 'Look down again. Six slow turns on each side.'], 'Do it standing tall.', 'Reach one arm forward as the head turns.'),
    game('sw-a-arm-windmill', 'Slow windmill arms', 5, 'Move the arms one after the other.', { ...LAND, ages: ALL, kit: [F], spec: ['swimming strokes'] }, ['Stand two big steps apart, all facing the same way.'], ['One arm reaches forward as the other pushes back past the hip.', 'Go slowly for thirty seconds, rest, then go backward.'], 'Move one arm at a time.', 'Walk forward one step with every reach.'),
    game('sw-a-rules-relay', 'Safe or stop?', 5, 'Remember the rules for being near water.', { ...LAND, ages: ALL, kit: [F], spec: ['water confidence', 'learn to swim'] }, ['Mark a "safe" side and a "stop" side of the room.'], ['Read out a sentence, such as "I go to the water alone."', 'Children walk to the side they choose and say why. Eight sentences.'], 'Coach acts it out first.', 'Children invent the next sentence.'),
    game('sw-a-reach-help', 'Reach, never go in', 5, 'Help a friend without going in yourself.', { ...LAND, ages: UP, kit: [F, 'towel'], spec: ['water confidence'] }, ['Draw a line on the floor to be the edge.'], ['A friend sits beyond the line and calls "help". Shout for an adult first.', 'Only as the last choice, when no adult is near: lie flat, well back from the line, and hold out a towel.', 'When the friend pulls, let go at once, stay on the ground and shout again. Swap roles.'], 'Practise only the shout.', 'Say each step aloud as you do it.'),
    game('sw-a-ankle-paint', 'Paint with your toes', 5, 'Loosen the ankles.', { ...LAND, ages: ALL, kit: [F, M], spec: ['swimming strokes', 'learn to swim'] }, ['Sit on mats with legs long.'], ['Pretend the toes are brushes. Draw circles, a line and your first letter in the air.', 'Shake the legs loose and change feet. Twice each.'], 'Bend one knee, hold that leg behind the thigh, and draw with that foot.', 'Draw the same shape with both feet.'),
    game('sw-a-side-log', 'Long on your side', 5, 'Keep a long body while lying on one side.', { ...LAND, ages: ALL, kit: [F, M], spec: ['swimming strokes'] }, ['One mat for each child.'], ['Lie on one side, lower arm long beside the ear, top arm on the leg.', 'Stay long for three easy breaths, then change sides. Four times each.'], 'Bend the lower knee for balance.', 'Add six small kicks from the hips.'),
    game('sw-a-paper-breath', 'Move the paper', 5, 'Breathe out slowly and evenly.', { ...LAND, quiet: true, ages: ALL, kit: [F, 'paper strips'], spec: ['water confidence', 'learn to swim'] }, ['A thin paper strip for each child.'], ['Hold the strip in front of the mouth. Breathe in easily, then breathe out so that it lifts gently.', 'Five breaths, then rest and breathe normally for a minute.'], 'Bring the strip closer.', 'Keep the strip up for the whole easy breath out.'),
    game('sw-a-rule-cards', 'Which comes first?', 5, 'Put the safety steps in order.', { ...LAND, quiet: true, ages: ALL, kit: [F, 'picture cards'], spec: ['water confidence', 'learn to swim'] }, ['Four cards for each group: ask a grown-up, wait, walk, go in by the steps feet first.'], ['In small groups, put the cards in the order you would do them near water.', 'The order above is the right one. Each group says why its first card comes first.'], 'Use three cards.', 'Hide one card and say which is missing.'),
  ],
  roadmaps: [
    { id: 'sw-month-land', title: 'Water safety month on land', ageBands: ALL, weeks: [
      { theme: 'Safety rules first', templateIds: ['sw-safety-first', 'sw-land-shapes'] }, { theme: 'Long body, easy kicks', templateIds: ['sw-land-kick', 'sw-land-shapes'] },
      { theme: 'Arms and breathing', templateIds: ['sw-land-arms'] }, { theme: 'Help from the ground', templateIds: ['sw-land-help', 'sw-safety-first'] }] },
  ],
  observationDimensions: ['breathing', 'body position', 'kicking', 'arm action', 'water safety', 'listening to instructions'],
  feedbackWords: feedback('sw', [
    ['breathing', 'Breathes out slowly', 'Turns the head to breathe in', 'Keeps an easy rhythm', 'Next: breathe in time with the arms'],
    ['body position', 'Keeps a long, straight shape on the mat', 'Stays still in the star shape with easy breaths', 'Lies long on one side', 'Next: keep the arms beside the ears'],
    ['kicking', 'Kicks from the hips', 'Keeps the kicks small and steady', 'Relaxes the ankles', 'Next: kick with longer legs'],
    ['arm action', 'Reaches forward before pulling', 'Finishes the pull past the hip', 'Moves the arms one after the other', 'Next: lift the elbow first'],
    ['water safety', 'Says the five golden rules', 'Shouts for an adult first', 'Stays on the ground side of the line', 'Next: teach one safety rule at home'],
    ['listening to instructions', 'Stops on one clap', 'Waits for a turn', 'Explains a rule to a friend', 'Next: lead the stop signal'],
  ]),
  faqDefaults: { learn: 'Water safety, long body shapes, kicks, arm paths and easy breathing, all on dry land.', bring: 'Comfortable clothes, a water bottle and a small towel.' },
  parentQuestions: lines('sw-q', [
    ['Do children go into the water?', 'No. These classes are on dry land. Children learn water safety, body shapes, kicks, arm paths and easy breathing on a mat.'],
    ['Why begin on land?', 'On a mat a child can learn long shapes and calm breathing without worry, and the safety rules come first.'],
    ['Can my child swim after this course?', 'No. This is preparation, not swimming. Even a child who swims well must always have an adult watching at the water.'],
    ['What can we practise at home?', 'Only dry practice: long arrow shapes, seated kicks and slow arm circles on the floor, with an adult nearby. Please do not practise in a bath, bucket or tank.'],
    ['What should they wear?', 'Comfortable clothes that let them stretch, bare feet or grip socks, and hair tied back.'],
    ['When should we stay home?', 'Stay home with a fever or if your child is unwell. Tell the coach about asthma, fits or any medical condition before the first class.'],
  ]),
  tips: tipLines('sw-t', [
    ['Dry land only', 'For now this course is for dry land only. Do not take a class into the water from it. If a child ever needs help in water, shout for the trained lifeguard and ring 112.', 'new first steady'],
    ['Safety rules every time', 'Begin each class with one golden rule. Let a child say it and show it.', 'first steady'],
    ['Room for long arms', 'Two big steps between children, all facing the same way, keeps arms from meeting.', 'first steady'],
    ['Look for a dry floor', 'A clean hall with mats and room for long arms is all this course needs.', 'new'],
    ['Learn the golden rules yourself', 'Say all five aloud without the page before you teach them. Children copy how sure you sound.', 'new first'],
    ['A rule card for each group', 'Tick the golden rules a group can show by itself. The next class starts with the missing one.', 'growing'],
    ['Let a helper lead the count', 'With more groups, a second adult counts names in and out while you greet the families.', 'growing'],
  ]),
  homeTasks: homeLines('sw-home', [
    ['6-8 9-12 13+', 'breathing', 'Sit tall and breathe out slowly through the mouth.'],
    ['6-8 9-12 13+', 'body position', 'Stand straight like a pencil with your arms up.'],
    ['6-8 9-12 13+', 'kicking', 'Sit on a firm chair and move straight legs up and down softly.'],
    ['6-8 9-12 13+', 'arm action', 'Stand and draw big, slow circles with each arm.'],
    ['6-8 9-12 13+', 'water safety', 'Say "I ask a grown-up first and wait until they are with me."'],
    ['6-8 9-12 13+', 'listening to instructions', 'March on the spot and stop when someone calls "stop".'],
    ['6-8 9-12 13+', 'kicking', 'Point your toes and relax them, ten times each foot.'],
    ['6-8 9-12 13+', 'water safety, listening to instructions', 'Say the class rules about water from memory.'],
    ['9-12 13+', 'breathing', 'Look down, turn your head slowly to the side and breathe in.'],
    ['9-12 13+', 'arm action, body position', 'At a mirror, reach one arm forward, then the other.'],
  ]),
  growthIdeas: lines('sw-g', [
    ['Water safety morning', 'A one-hour land session on the golden rules, open to families before the summer holidays.'],
    ['Nervous starter group', 'A small land class for children who are unsure, with safety games, easy breathing and long shapes.'],
    ['Kick and reach block', 'Four weekly land lessons for ages 9 and up on kicks, arm paths and side breathing.'],
    ['School safety visit', 'Offer a nearby school a short talk and the "Safe or stop?" game before holidays.'],
  ]),
  opportunities: { weekend: ['Weekend water safety session on land', 'Family water safety morning'], oneToOne: 'Individual dry-land kick and arm session', short: ['Two-week water safety course on land', 'Four-week kick and reach programme'],
    seasonal: [{ months: [3, 4, 5, 6], idea: 'Water safety course on land before the holidays' }, { months: [11, 12, 1], idea: 'Winter land practice for shapes and kicks' }], advanced: 'Longer dry-land kick and arm practice', onlineAllowed: false, complementary: ['Yoga for kids', 'Stretching and movement'] },
  basicKit: ['mats', 'towel', 'empty closed bottle', 'floor tape', 'paper strips', 'picture cards'],
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'Small towel'], howClassesRun: 'Every class is on dry land. It starts with a head count and a warm-up, practises safety, kicks, arms or breathing, and ends with a slow stretch.' },
  review: REVIEW,
};

/** The whole course with its held pool content: for tests and for the swimming teacher who reads it. Never register this one. */
export const swimmingWithPool: AnyPack = { ...swimming, ...POOL_TALK, homeTasks: swimming.homeTasks!.map(t => ({ ...t, skills: t.skills.filter(k => POOL_TALK.observationDimensions!.includes(k)) })).filter(t => t.skills.length), sessionTemplates: [...swimming.sessionTemplates, ...POOL_LESSONS], activities: [...swimming.activities, ...POOL_GAMES], roadmaps: [...POOL_MONTHS] };
