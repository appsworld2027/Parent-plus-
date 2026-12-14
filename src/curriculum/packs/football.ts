// Football pack v1 (physical). AI-drafted 14 Dec 2026, not separately approved. Low-risk play only: soft, size-appropriate balls,
// no heading, no slide tackles, no diving keeper drills; every session has a warm-up, water breaks and a cool-down under supervision.
import type { AgeBand } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A: AgeBand[] = ['3-5', '6-8', '9-12'];
const OLDER: AgeBand[] = ['6-8', '9-12'];
const KIT = ['open floor space', 'soft ball', 'cones'];

export const football: AnyPack = {
  ...PACK_MANIFESTS.football, version: 1,
  theme: { accent: 'mint', mood: ['Energetic', 'Mint', 'Team spirit'] },
  avatarProps: ['soft-ball', 'cone', 'whistle', 'small-goal'],
  copy: {
    headlines: [['Small touches.', 'Big teamwork.'], ['Keep it close.', 'Play it together.'], ['One pass at a time.', 'Play with confidence.']],
    roadmapTitle: 'A month of football awaits.', monthTheme: 'teamwork',
  },
  sessionTemplates: [
    template({ id: 'fb-ball-control', title: 'Ball control', objective: 'Keep the ball close using gentle touches with both feet.', ageBands: A, equipment: KIT,
      stages: [stage('warmup', 'Jog and stretch', 1, 'Easy jogging around the space, then leg swings and ankle circles.'),
        stage('main', 'Little touches', 3, 'Each child taps the ball forward with the inside of the foot, keeping it within a step.', 'Coach walks beside each child and points out soft touches.'),
        stage('explore', 'Cone gates', 2, 'Dribble through wide cone gates at walking pace, using either foot.'),
        stage('close', 'Water break and cool down', 1, 'Water break, slow walking and calf stretches; each child shows one touch they liked.')],
      materials: ['soft size-appropriate balls', 'cones', 'water bottles'], observe: ['ball control', 'balance', 'focus'] }),
    template({ id: 'fb-passing', title: 'Pass and receive', objective: 'Pass along the ground to a partner and stop the ball under the foot.', ageBands: A, equipment: KIT,
      stages: [stage('warmup', 'Moving warm-up', 1, 'Skipping, side steps and gentle knee lifts.'),
        stage('main', 'Partner passing', 3, 'Pairs stand a few steps apart and pass with the inside of the foot.', 'The partner stops the ball with the sole before passing back.'),
        stage('explore', 'Pass through the gate', 2, 'Pairs score a point when the pass rolls between two cones.'),
        stage('close', 'Water break and stretch', 1, 'Drink water, then slow stretches for thighs and calves.')],
      materials: ['soft size-appropriate balls', 'cones', 'water bottles'], observe: ['passing accuracy', 'teamwork', 'listening to instructions'] }),
    template({ id: 'fb-dribble-turn', title: 'Dribble and turn', objective: 'Change direction with the ball while staying in control.', ageBands: A, equipment: KIT,
      stages: [stage('warmup', 'Traffic light jog', 1, 'Jog, walk and stop on the coach signal.'),
        stage('main', 'Turn at the cone', 3, 'Dribble to a cone, turn with the sole or the inside of the foot, and come back.'),
        stage('explore', 'Follow the leader', 2, 'In small groups, copy the leader dribbling and turning; swap leaders often.'),
        stage('close', 'Cool down', 1, 'Water break, slow walk and gentle stretches.')],
      materials: ['soft size-appropriate balls', 'cones', 'water bottles'], observe: ['ball control', 'balance', 'awareness of space'] }),
    template({ id: 'fb-shooting', title: 'Aim and shoot', objective: 'Strike a rolling or still ball towards a wide target with the laces or inside of the foot.', ageBands: A, equipment: ['open floor space', 'soft ball', 'cones', 'small goal or two cones'],
      stages: [stage('warmup', 'Kick and fetch', 1, 'Gentle kicks against a wall or to a partner, then jogging to fetch.'),
        stage('main', 'Target practice', 3, 'Shoot at a wide goal from a few steps away; the coach stands to the side, never in goal.'),
        stage('explore', 'Shoot through the cones', 2, 'Score by rolling the ball between two cones; move the cones closer for a challenge.'),
        stage('close', 'Water break and cool down', 1, 'Drink water, then slow stretches and deep breaths.')],
      materials: ['soft size-appropriate balls', 'cones', 'small goal', 'water bottles'], observe: ['coordination', 'focus', 'effort'] }),
    template({ id: 'fb-small-games', title: 'Small-sided games', objective: 'Play short, friendly games that use passing, dribbling and sharing the ball.', ageBands: OLDER, equipment: ['open floor space', 'soft ball', 'cones', 'coloured bibs'],
      stages: [stage('warmup', 'Passing warm-up', 1, 'Jog, then pass in a circle calling the next name.'),
        stage('main', 'Three versus three', 3, 'Short games on a small space with wide cone goals; no tackling from behind and no slide tackles.', 'Coach pauses play to praise good passes.'),
        stage('explore', 'Everyone touches', 2, 'A goal counts only after every player on the team has touched the ball.'),
        stage('close', 'Handshakes and cool down', 1, 'Shake hands, drink water and stretch slowly.')],
      materials: ['soft size-appropriate balls', 'cones', 'coloured bibs', 'water bottles'], observe: ['teamwork', 'fair play', 'awareness of space'] }),
    template({ id: 'fb-footwork', title: 'Quick feet', objective: 'Build light, quick footwork and balance without the ball, then with it.', ageBands: A, equipment: ['open floor space', 'cones', 'flat markers', 'soft ball'],
      stages: [stage('warmup', 'Animal moves', 1, 'Bunny hops, side steps and tiptoe walking.'),
        stage('main', 'Marker ladder', 3, 'Step in and out of flat markers on the floor, slowly first, then quicker.'),
        stage('explore', 'Toe taps', 2, 'Tap the top of the ball with alternate feet while the ball stays still.'),
        stage('close', 'Water break and stretch', 1, 'Water break, slow walking and ankle circles.')],
      materials: ['flat markers', 'cones', 'soft size-appropriate balls', 'water bottles'], observe: ['coordination', 'balance', 'effort'] }),
  ],
  activities: [
    activity('fb-a-dribble', 'Dribbling challenge', 10, 'Dribble around cones while keeping the ball close.', ['Set a line of wide-spaced cones.', 'One soft ball per child.'], ['Children dribble in and out of the cones at their own pace.', 'Coach counts how many cones each child passes with the ball close.'], 'Walk the ball through with wider gaps.', 'Use only the weaker foot, or add a turn at the last cone.', A, KIT, true),
    activity('fb-a-treasure', 'Treasure guards', 10, 'Protect the ball by keeping the body between ball and partner.', ['Mark a small square with cones.'], ['Each child keeps a foot on the ball and turns slowly to shield it while the coach walks around.'], 'Shield a still ball.', 'Shield while slowly moving the ball.', OLDER, KIT, true),
    activity('fb-a-red-light', 'Red light, green light', 5, 'Start and stop the ball on a signal.', ['Clear space and one ball each.'], ['Green: dribble. Amber: slow dribble. Red: stop the ball under the sole.'], 'Only green and red.', 'Add blue: turn and dribble the other way.', A, KIT, true),
    activity('fb-a-gate-pass', 'Gate passing', 10, 'Pass accurately along the ground.', ['Set pairs of cones as gates around the space.'], ['Pairs pass the ball through as many gates as they can, moving between gates.'], 'Wide gates and short passes.', 'Narrow gates or pass with the weaker foot.', A, KIT, true),
    activity('fb-a-target', 'Cone knockdown', 5, 'Aim a pass or shot at a target.', ['Place tall cones a few steps away.'], ['Children roll the ball with the inside of the foot to knock a cone over.'], 'Move closer to the cone.', 'Use a smaller target or step further back.', A, KIT, true),
    activity('fb-a-sole-roll', 'Sole rolls', 5, 'Move the ball with the bottom of the foot.', ['One ball each, standing still.'], ['Roll the ball side to side with the sole, then forward and back.'], 'Hold a chair or the coach\'s hand for balance.', 'Alternate feet in a steady rhythm.', A, ['open floor space', 'soft ball'], true),
    activity('fb-a-copy', 'Copy the coach', 5, 'Watch and copy simple ball moves.', ['One ball each.'], ['Coach shows a toe tap, a sole roll or a stop; children copy it.'], 'Show each move slowly twice.', 'Join two moves together.', A, ['open floor space', 'soft ball'], true),
    activity('fb-a-sharks', 'Sharks and minnows', 10, 'Dribble across a space while staying in control.', ['Mark two end lines with cones.', 'Coach is the shark at first, walking only.'], ['Minnows dribble from one line to the other; the shark walks and gently taps loose balls out.', 'No tackling from behind and no slide tackles.'], 'The shark stands still.', 'Choose a child as a walking shark.', OLDER, KIT, true),
    activity('fb-a-ladder', 'Marker ladder', 5, 'Quick, light footwork.', ['Lay flat markers in a ladder shape on the floor.'], ['Step one foot, then two feet, in each space.'], 'Walk the ladder slowly.', 'Side-step through the ladder.', A, ['open floor space', 'flat markers'], true),
    activity('fb-a-wall-pass', 'Wall passes', 5, 'Pass and receive a rebound.', ['A clear wall with no windows nearby.'], ['Pass gently against the wall and stop the returning ball with the sole.'], 'Stand very close to the wall.', 'Use alternate feet each pass.', OLDER, ['open floor space', 'soft ball', 'clear wall'], true),
    activity('fb-a-colours', 'Colour corners', 5, 'Dribble with the head up to listen and look.', ['Place a different coloured cone in each corner.'], ['Coach calls a colour; children dribble to that corner.'], 'Walk with the ball in the hands first.', 'Coach shows the colour instead of calling it.', A, ['open floor space', 'soft ball', 'coloured cones'], true),
    activity('fb-a-relay', 'Dribble relay', 10, 'Team play and control at speed.', ['Two lines of cones and one ball per team.'], ['Each child dribbles round the far cone and passes to the next teammate.', 'Water break after each round.'], 'Walk the ball round the cone.', 'Weave through a line of cones on the way.', A, KIT, true),
  ],
  roadmaps: [
    { id: 'fb-month-1', title: 'Football fundamentals', ageBands: A, weeks: [
      { theme: 'Getting to know the ball', templateIds: ['fb-ball-control', 'fb-footwork'] },
      { theme: 'Moving with the ball', templateIds: ['fb-dribble-turn', 'fb-ball-control'] },
      { theme: 'Passing and aiming', templateIds: ['fb-passing', 'fb-shooting'] },
      { theme: 'Play together', templateIds: ['fb-small-games', 'fb-passing'] }] },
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
  review: { reviewer: 'AI-drafted, safety rules applied; pending qualified-coach review', date: '2026-12-14', safetyChecked: true },
};
