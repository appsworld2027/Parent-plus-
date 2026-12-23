// Football pack v1 (physical). AI-drafted 14 Dec 2026, not separately approved. Low-risk play only: soft, size-appropriate balls,
// no heading, no slide tackles, no diving keeper drills; every session has a warm-up, water breaks and a cool-down under supervision.
import type { AgeBand } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { careActivity, careLesson, feedback, game, lesson, lines, REVIEW, type Care } from './sport';

const A: AgeBand[] = ['3-5', '6-8', '9-12'];
const OLDER: AgeBand[] = ['6-8', '9-12'];
const KIT = ['open floor space', 'soft ball', 'cones'];

const F = 'open floor space', B = 'soft ball', C = 'cones';
const BASE: Care = { space: 'flat ground with no stones or holes, any goal fixed down, two big steps between children', stop: 'a child is hurt, dizzy or too hot, or play gets rough', place: ['ground', 'school', 'hall'] };
const CARE: Record<string, Partial<Care>> = { 'fb-ball-control': { pic: 'week/football-1' }, 'fb-dribble-turn': { pic: 'week/football-2' }, 'fb-passing': { pic: 'week/football-3' }, 'fb-small-games': { pic: 'week/football-4', spec: ['grassroots football', 'futsal'] },
  'fb-a-sole-roll': { spec: ['futsal', 'grassroots football'] }, 'fb-a-wall-pass': { spec: ['futsal', 'goalkeeping'] }, 'fb-a-ready-stance': { spec: ['goalkeeping', 'grassroots football'] } };
const LESSONS = [
  lesson('fb-little-explorers', 'Ball explorers', 'Enjoy moving a ball with the feet and stop when asked.', { ...BASE, ages: ['3-5'], kit: [F, B, C], observe: ['ball control', 'listening to instructions'], spec: ['grassroots football'] },
    ['Follow me', 'Two minutes: walk, tiptoe and march behind the coach round the space.'],
    ['Wake the ball, park the ball', 'Each child has a ball. "Wake it" means tiny taps while walking. "Park it" means one foot on top.', 'One minute of play, thirty seconds of rest, four times.'],
    ['Feed the cone', 'Tap the ball gently to a cone and say hello to it, then find a new cone.', 'Easier: roll the ball by hand. Harder: use the other foot.'],
    ['Sleepy ball', 'Sit by the ball, breathe slowly, and stretch both legs out long.']),
  lesson('fb-keeper-basics', 'Safe hands in goal', 'Stand ready, move the feet and gather a rolling ball.', { ...BASE, ages: OLDER, kit: [F, B, C], observe: ['awareness of space', 'coordination'], spec: ['goalkeeping'] },
    ['Side steps', 'Two minutes: jog, then side-step between two cones without crossing the feet.'],
    ['Scoop and hug', 'Stand with knees soft and hands low. The coach rolls the ball from six steps; step behind it, scoop with both hands and hug it to the chest.', 'Eight turns each, always on the feet. Rest while a partner goes.'],
    ['Roll it out', 'After each save, look up and roll the ball to a friend standing free.', 'Easier: sit and roll. Harder: the coach rolls a little to one side.'],
    ['Loose hands', 'Walk slowly and stretch fingers, shoulders and thighs.']),
  lesson('fb-tight-space', 'Calm in a tight space', 'Use the sole of the foot and quick looks to keep the ball in a small area.', { ...BASE, space: 'a flat hall or court with a clear edge two steps from any wall', ages: OLDER, kit: [F, B, C], levels: ['beginner', 'intermediate'], observe: ['ball control', 'awareness of space'], spec: ['futsal'], place: ['hall', 'court', 'ground'] },
    ['Sole warm-up', 'Three minutes: easy jog, then twenty slow sole rolls with each foot.'],
    ['Look, roll, pass', 'Four children pass round a square five steps wide. Look over a shoulder, stop the ball with the sole, pass with the inside of the foot.', 'Two minutes, one of rest, three times. Change direction each time.'],
    ['One in the middle', 'A fifth player walks in the middle and tries to read the pass, with no tackling. Swap every minute.', 'Easier: a wider square. Harder: only two touches.'],
    ['Slow walk', 'Walk slowly round the square and stretch calves and thighs.']),
  lesson('fb-move-receive', 'Move to help', 'Find a free place so that a friend can pass to you.', { ...BASE, ages: OLDER, kit: [F, B, C], observe: ['teamwork', 'awareness of space'], spec: ['grassroots football'] },
    ['Empty places', 'Two minutes: jog, and stop in an empty place on each clap.'],
    ['Pass, then go', 'In threes with four cones, pass to a friend and jog to the empty cone. Call the name before passing.', 'Two minutes, one of rest, four times.'],
    ['Show me', 'The player with the ball waits until a friend moves and shows open hands.', 'Easier: walk. Harder: add one player who walks in the way without tackling.'],
    ['Quiet stretch', 'Walk slowly, stretch the legs and name a friend who helped.']),
];
const GAMES = [
  game('fb-a-three-stations', '3-Station Skill Challenge', 15, 'Practise dribbling, passing and aiming in turn.', { ...BASE, ages: OLDER, kit: [F, B, C], spec: ['grassroots football', 'futsal'], pic: 'activity/football' }, ['Three areas well apart: a cone path, a passing gate and a pair of target cones.'], ['Groups of three or four spend four minutes at each area.', 'Dribble the path; pass through the gate; roll the ball between the targets.', 'Walk to the next area together with a drink of water.'], 'Make every gap wider.', 'Use the other foot at each area.'),
  game('fb-a-parking', 'Park the ball', 5, 'Stop a moving ball under the foot.', { ...BASE, ages: A, kit: [F, B], spec: ['grassroots football'] }, ['One ball for each child, all facing the same way.'], ['Tap the ball forward while walking. On "park", put one foot softly on top.', 'Hold for two counts and start again. Ten parks.'], 'Hold the coach\'s hand while stopping it.', 'Park with the other foot.'),
  game('fb-a-knee-hug', 'Scoop and hug', 5, 'Gather a rolling ball with two hands.', { ...BASE, ages: OLDER, kit: [F, B], spec: ['goalkeeping'] }, ['Pairs stand five steps apart.'], ['Roll the ball to your partner. They step behind it, scoop it up and hug it.', 'Eight each. Stay on your feet all the time.'], 'Kneel to gather it.', 'Roll it one step to the side.'),
  game('fb-a-guard-gate', 'Move across the goal', 5, 'Use small side steps to stay in line with the ball.', { ...BASE, ages: OLDER, kit: [F, B, C], spec: ['goalkeeping'] }, ['Two cones four steps apart make a goal.'], ['The coach walks along an arc with the ball at the feet.', 'The keeper side-steps to stay between the ball and the middle of the goal, then freezes on "set".'], 'The coach stops at three marked places.', 'The coach changes direction early.'),
  game('fb-a-square-pass', 'Round the square', 10, 'Take a look before the ball arrives.', { ...BASE, ages: OLDER, kit: [F, B, C], spec: ['futsal'] }, ['Four players on the corners of a square, six steps wide.'], ['Pass round the square. Before each pass comes, look over a shoulder and say what colour the coach is showing.', 'Two minutes one way, two the other.'], 'Pause the ball before every pass.', 'Send it either way.'),
  game('fb-a-name-goal', 'Say it, then pass', 5, 'Talk to teammates.', { ...BASE, ages: A, kit: [F, B] }, ['Circle of five with one ball.'], ['Say a friend\'s name, wait until they look, and push the ball to them.', 'Everyone claps after ten passes.'], 'Roll it with the hands.', 'Walk to the friend\'s place after passing.'),
  game('fb-a-body-ball', 'Knee, toe, stop', 5, 'Know which body part to use.', { ...BASE, ages: ['3-5', '6-8'], kit: [F, B], spec: ['grassroots football'] }, ['One ball on the ground for each child.'], ['The coach calls a body part: knee, foot, elbow. Touch the still ball gently with it.', 'On "go", tap it for five steps and stop.'], 'The coach shows each one.', 'Call two parts in a row.'),
  game('fb-a-fair-play', 'What would a good friend do?', 5, 'Choose kind, fair actions in play.', { ...BASE, ages: A, kit: [F], place: ['ground', 'school', 'hall', 'at_home'] }, ['Sit in a circle in the shade.'], ['Tell a tiny story: a friend trips, or two children want the same ball.', 'Children act out a kind answer, then shake hands.'], 'Choose between two answers.', 'Children tell the next story.'),
];

export const football: AnyPack = {
  ...PACK_MANIFESTS.football, version: 3,
  theme: { accent: 'mint', mood: ['Energetic', 'Mint', 'Team spirit'] },
  avatarProps: ['soft-ball', 'cone', 'whistle', 'small-goal'],
  copy: {
    headlines: [['Small touches.', 'Big teamwork.'], ['Keep it close.', 'Play it together.'], ['One pass at a time.', 'Play with confidence.']],
    roadmapTitle: 'A month of football awaits.', monthTheme: 'teamwork',
  },
  sessionTemplates: [...[
    template({ id: 'fb-ready-moves', title: 'Ready, steady, move', objective: 'Build quick feet, balance and awareness of space before any ball work.', ageBands: A, equipment: ['open floor space'],
      stages: [stage('warmup', 'Moving warm-up', 1, 'Walk, then skip and side-step around the space, coach watching each child.'),
        stage('main', 'Quick feet', 3, 'Toe taps on the spot, side steps left and right, and small quick steps in place.'),
        stage('explore', 'Find the space', 2, 'Children walk or jog and stop in an empty space when the coach calls.'),
        stage('close', 'Cool down and team talk', 1, 'Slow walk, gentle stretches and one thing each child enjoyed.')],
      materials: ['open floor space'], observe: ['coordination', 'balance', 'listening to instructions'] }),
    template({ id: 'fb-ball-control', title: 'Ball control', objective: 'Keep the ball close using gentle touches with both feet.', ageBands: A, equipment: KIT,
      stages: [stage('warmup', 'Jog and stretch', 1, 'Easy jogging around the space, then leg swings and ankle circles.'),
        stage('main', 'Little touches', 3, 'Each child taps the ball forward with the inside of the foot, keeping it within a step.', 'Coach walks beside each child and points out soft touches.'),
        stage('explore', 'Cone gates', 2, 'Dribble through wide cone gates at walking pace, using either foot.'),
        stage('close', 'Water break and cool down', 1, 'Water break, slow walking and calf stretches; each child shows one touch they liked.')],
      materials: ['soft ball', 'cones'], observe: ['ball control', 'balance', 'focus'] }),
    template({ id: 'fb-passing', title: 'Pass and receive', objective: 'Pass along the ground to a partner and stop the ball under the foot.', ageBands: A, equipment: KIT,
      stages: [stage('warmup', 'Moving warm-up', 1, 'Skipping, side steps and gentle knee lifts.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Partner passing', 3, 'Pairs stand a few steps apart and pass with the inside of the foot.', 'The partner stops the ball with the sole before passing back.'),
        stage('explore', 'Pass through the gate', 2, 'Pairs score a point when the pass rolls between two cones.'),
        stage('close', 'Water break and stretch', 1, 'Drink water, then slow stretches for thighs and calves.')],
      materials: ['soft ball', 'cones'], observe: ['passing accuracy', 'teamwork', 'listening to instructions'] }),
    template({ id: 'fb-dribble-turn', title: 'Dribble and turn', objective: 'Change direction with the ball while staying in control.', ageBands: A, equipment: KIT,
      stages: [stage('warmup', 'Traffic light jog', 1, 'Jog, walk and stop on the coach signal.'),
        stage('main', 'Turn at the cone', 3, 'Dribble to a cone, turn with the sole or the inside of the foot, and come back.'),
        stage('explore', 'Follow the leader', 2, 'In small groups, copy the leader dribbling and turning; swap leaders often.'),
        stage('close', 'Cool down', 1, 'Water break, slow walk and gentle stretches.')],
      materials: ['soft ball', 'cones'], observe: ['ball control', 'balance', 'awareness of space'] }),
    template({ id: 'fb-shooting', title: 'Aim and shoot', objective: 'Strike a rolling or still ball towards a wide target with the laces or inside of the foot.', ageBands: A, equipment: ['open floor space', 'soft ball', 'cones', 'small goal or two cones'],
      stages: [stage('warmup', 'Kick and fetch', 1, 'Gentle kicks against a wall or to a partner, then jogging to fetch.'),
        stage('main', 'Target practice', 3, 'Shoot at a wide goal from a few steps away; the coach stands to the side, never in goal.'),
        stage('explore', 'Shoot through the cones', 2, 'Score by rolling the ball between two cones; move the cones closer for a challenge.'),
        stage('close', 'Water break and cool down', 1, 'Drink water, then slow stretches and deep breaths.')],
      materials: ['soft ball', 'cones', 'small goal or two cones'], observe: ['coordination', 'focus', 'effort'] }),
    template({ id: 'fb-small-games', title: 'Small-sided games', objective: 'Play short, friendly games that use passing, dribbling and sharing the ball.', ageBands: OLDER, equipment: ['open floor space', 'soft ball', 'cones', 'coloured bibs'],
      stages: [stage('warmup', 'Passing warm-up', 1, 'Jog, then pass in a circle calling the next name.'),
        stage('main', 'Three versus three', 3, 'Short games on a small space with wide cone goals; everyone stays on their feet and nobody pushes or tackles from behind.', 'Coach pauses play to praise good passes.'),
        stage('explore', 'Everyone touches', 2, 'A goal counts only after every player on the team has touched the ball.'),
        stage('close', 'Handshakes and cool down', 1, 'Shake hands, drink water and stretch slowly.')],
      materials: ['soft ball', 'cones', 'coloured bibs'], observe: ['teamwork', 'fair play', 'awareness of space'] }),
    template({ id: 'fb-footwork', title: 'Quick feet', objective: 'Build light, quick footwork and balance without the ball, then with it.', ageBands: A, equipment: ['open floor space', 'cones', 'flat markers', 'soft ball'],
      stages: [stage('warmup', 'Animal moves', 1, 'Bunny hops, side steps and tiptoe walking.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Marker ladder', 3, 'Step in and out of flat markers on the floor, slowly first, then quicker.'),
        stage('explore', 'Toe taps', 2, 'Tap the top of the ball with alternate feet while the ball stays still.'),
        stage('close', 'Water break and stretch', 1, 'Water break, slow walking and ankle circles.')],
      materials: ['flat markers', 'cones', 'soft ball'], observe: ['coordination', 'balance', 'effort'] }),
  ].map(t => careLesson(t, { ...BASE, ...CARE[t.id] })), ...LESSONS],
  activities: [...[
    activity('fb-a-find-space', 'Find the space', 5, 'Move with care and spot an empty space.', ['Clear the floor.'], ['Children walk around the space.', 'On the call, everyone stops in an empty spot with arms out.'], 'Walk slowly.', 'Jog, then stop on one foot.', A, ['open floor space'], true),
    activity('fb-a-ready-stance', 'Ready stance', 5, 'Hold a balanced ready position and move on a signal.', ['Clear the floor.'], ['Children stand with knees soft and weight on the balls of the feet.', 'Coach points left or right; children side-step that way and return.'], 'Coach calls the direction slowly.', 'Coach points faster.', A, ['open floor space'], true),
    activity('fb-a-dribble', 'Dribbling challenge', 10, 'Dribble around cones while keeping the ball close.', ['Set a line of wide-spaced cones.', 'One soft ball per child.'], ['Children dribble in and out of the cones at their own pace.', 'Coach counts how many cones each child passes with the ball close.'], 'Walk the ball through with wider gaps.', 'Use only the weaker foot, or add a turn at the last cone.', A, KIT, true),
    activity('fb-a-treasure', 'Treasure guards', 10, 'Protect the ball by keeping the body between ball and partner.', ['Mark a small square with cones.'], ['Each child keeps a foot on the ball and turns slowly to shield it while the coach walks around.'], 'Shield a still ball.', 'Shield while slowly moving the ball.', OLDER, KIT, true),
    activity('fb-a-red-light', 'Red light, green light', 5, 'Start and stop the ball on a signal.', ['Clear space and one ball each.'], ['Green: dribble. Amber: slow dribble. Red: stop the ball under the sole.'], 'Only green and red.', 'Add blue: turn and dribble the other way.', A, KIT, true),
    activity('fb-a-gate-pass', 'Gate passing', 10, 'Pass accurately along the ground.', ['Set pairs of cones as gates around the space.'], ['Pairs pass the ball through as many gates as they can, moving between gates.'], 'Wide gates and short passes.', 'Narrow gates or pass with the weaker foot.', A, KIT, true),
    activity('fb-a-target', 'Cone knockdown', 5, 'Aim a pass or shot at a target.', ['Place tall cones a few steps away.'], ['Children roll the ball with the inside of the foot to knock a cone over.'], 'Move closer to the cone.', 'Use a smaller target or step further back.', A, KIT, true),
    activity('fb-a-sole-roll', 'Sole rolls', 5, 'Move the ball with the bottom of the foot.', ['One ball each, standing still.'], ['Roll the ball side to side with the sole, then forward and back.'], 'Hold a chair or the coach\'s hand for balance.', 'Alternate feet in a steady rhythm.', A, ['open floor space', 'soft ball'], true),
    activity('fb-a-copy', 'Copy the coach', 5, 'Watch and copy simple ball moves.', ['One ball each.'], ['Coach shows a toe tap, a sole roll or a stop; children copy it.'], 'Show each move slowly twice.', 'Join two moves together.', A, ['open floor space', 'soft ball'], true),
    activity('fb-a-sharks', 'Sharks and minnows', 10, 'Dribble across a space while staying in control.', ['Mark two end lines with cones.', 'Coach is the shark at first, walking only.'], ['Minnows dribble from one line to the other; the shark walks and gently taps loose balls out.', 'Everyone stays on their feet; nobody pushes or tackles from behind.'], 'The shark stands still.', 'Choose a child as a walking shark.', OLDER, KIT, true),
    activity('fb-a-ladder', 'Marker ladder', 5, 'Quick, light footwork.', ['Lay flat markers in a ladder shape on the floor.'], ['Step one foot, then two feet, in each space.'], 'Walk the ladder slowly.', 'Side-step through the ladder.', A, ['open floor space', 'flat markers'], true),
    activity('fb-a-wall-pass', 'Wall passes', 5, 'Pass and receive a rebound.', ['A clear wall with no windows nearby.'], ['Pass gently against the wall and stop the returning ball with the sole.'], 'Stand very close to the wall.', 'Use alternate feet each pass.', OLDER, ['open floor space', 'soft ball', 'clear wall'], true),
    activity('fb-a-colours', 'Colour corners', 5, 'Dribble with the head up to listen and look.', ['Place a different coloured cone in each corner.'], ['Coach calls a colour; children dribble to that corner.'], 'Walk with the ball in the hands first.', 'Coach shows the colour instead of calling it.', A, ['open floor space', 'soft ball', 'coloured cones'], true),
    activity('fb-a-relay', 'Dribble relay', 10, 'Team play and control at speed.', ['Two lines of cones and one ball per team.'], ['Each child dribbles round the far cone and passes to the next teammate.', 'Water break after each round.'], 'Walk the ball round the cone.', 'Weave through a line of cones on the way.', A, KIT, true),
  ].map(a => careActivity(a, { ...BASE, ...CARE[a.id] })), ...GAMES],
  roadmaps: [
    { id: 'fb-month-1', title: 'Football fundamentals', ageBands: A, weeks: [
      { theme: 'Getting to know the ball', templateIds: ['fb-ball-control', 'fb-footwork'] },
      { theme: 'Moving with the ball', templateIds: ['fb-dribble-turn', 'fb-ball-control'] },
      { theme: 'Passing and aiming', templateIds: ['fb-passing', 'fb-shooting'] },
      { theme: 'Play together', templateIds: ['fb-small-games', 'fb-passing'] }] },
    { id: 'fb-month-3-5', title: 'Ball play month', ageBands: ['3-5'], weeks: [
      { theme: 'Move and listen', templateIds: ['fb-ready-moves'] }, { theme: 'Meet the ball', templateIds: ['fb-little-explorers', 'fb-ball-control'] },
      { theme: 'Light, quick feet', templateIds: ['fb-footwork'] }, { theme: 'Roll it, aim it', templateIds: ['fb-shooting', 'fb-little-explorers'] }] },
    { id: 'fb-month-9-12', title: 'Smart football month', ageBands: ['9-12'], weeks: [
      { theme: 'Control in tight spaces', templateIds: ['fb-tight-space', 'fb-dribble-turn'] }, { theme: 'Move to help', templateIds: ['fb-move-receive', 'fb-passing'] },
      { theme: 'Safe hands, good aim', templateIds: ['fb-keeper-basics', 'fb-shooting'] }, { theme: 'Play and choose', templateIds: ['fb-small-games'] }] },
  ],
  observationDimensions: ['ball control', 'coordination', 'balance', 'teamwork', 'awareness of space', 'listening to instructions'],
  faqDefaults: { learn: 'Ball control, passing, simple footwork and playing fairly in a team, at each child\'s own pace under supervision. There is no heading and no slide tackling.', bring: 'Comfortable sports clothes, sports shoes, shin pads if available and a water bottle.' },
  opportunities: {
    weekend: ['Weekend football fundamentals session', 'Parent-child ball skills morning'], oneToOne: 'Individual ball skills session',
    short: ['Two-week holiday football camp', 'Four-week passing and teamwork programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer football camp (early morning or indoor, away from the afternoon heat)' }, { months: [10, 11], idea: 'Festive season friendly mini-games' }],
    advanced: 'Small-sided games programme for confident players', onlineAllowed: false, complementary: ['Yoga for kids', 'Gymnastics movement basics'],
  },
  welcomeKit: { bring: ['Sports shoes', 'Water bottle', 'Comfortable clothes', 'Shin pads if available'], howClassesRun: 'Every class starts with a warm-up, practises ball skills with soft balls under supervision, has water breaks, and ends with a cool down.' },
  feedbackWords: feedback('fb', [
    ['ball control', 'Keeps the ball close', 'Stops the ball under the foot', 'Uses both feet', 'Next: take a softer first touch'],
    ['coordination', 'Taps the ball in a steady rhythm', 'Steps lightly round the markers', 'Joins two moves together', 'Next: try it a little slower, then again'],
    ['balance', 'Turns with knees soft', 'Stops without stumbling', 'Stands steady on one foot to pass', 'Next: put the standing foot beside the ball'],
    ['teamwork', 'Calls a friend\'s name', 'Shares the ball', 'Moves to help after passing', 'Next: cheer for a teammate\'s try'],
    ['awareness of space', 'Finds an empty place', 'Looks up while moving', 'Spreads out from the group', 'Next: look over a shoulder before the ball comes'],
    ['listening to instructions', 'Stops on the signal', 'Remembers the safety rules', 'Listens to a friend\'s idea', 'Next: repeat the rule before starting'],
  ]),
  parentQuestions: lines('fb-q', [
    ['Is heading taught?', 'No. The ball stays on the ground and there is no slide tackling. Children learn control, passing and kind play first.'],
    ['Which shoes are right?', 'Ordinary sports shoes with grip are fine. Studs are not needed and can be unsafe on hard ground.'],
    ['Are shin pads needed?', 'They are a good idea for ages 6 and up once small games begin. Long socks hold them in place.'],
    ['What happens in hot weather or rain?', 'Class moves to a cooler hour, a shaded place or indoors, with extra water breaks. The coach stops outdoor play for thunder.'],
    ['What can we do at home?', 'Toe taps and sole rolls with a soft ball for five minutes, in a clear space with an adult nearby.'],
    ['My child is shy in a group. Is that a problem?', 'Shy children can begin with a partner and join small groups when ready. Let the coach know what helps.'],
  ]),
  tips: lines('fb-t', [
    ['A ball for each child', 'If you are short of balls, pair children so that one plays while the other counts, then swap often.'],
    ['Walk the ground first', 'Look for stones, holes and glass, and push any small goal to check that it cannot tip.'],
    ['Short lines, short talks', 'Keep talks under one minute and never more than four in a line.'],
  ]),
  growthIdeas: lines('fb-g', [
    ['Ball explorers taster', 'A thirty-minute play session for ages 3 to 5 with a parent beside each child.'],
    ['Safe hands clinic', 'Two short sessions for ages 6 and up on standing ready and gathering the ball.'],
    ['Small-space court night', 'An evening of futsal-style passing games in a school hall.'],
    ['Family passing gates', 'Parents and children pass through gates together, then finish with a group photo of the cones.'],
  ]),
  review: REVIEW,
};
