// Skating pack v1 (physical, high-risk). AI-drafted 14 Dec 2026 (lane L7), not separately approved. Roller and inline skating
// on flat, smooth ground only. Everything on skates needs age 5+, skates, helmet and knee, elbow and wrist guards; falling
// practice also needs mats; no jumps, ramps, tricks, spins, speed or slopes in this pack. Before age and kit are known only the
// in-shoes balance work shows. Needs a qualified human coach review before G+1.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import type { AgeBand } from '../types';

const ALL: AgeBand[] = ['3-5', '6-8', '9-12'];
const SCHOOL: AgeBand[] = ['6-8', '9-12'];
const FLOOR = ['open floor space'];
const KIT = ['flat smooth floor', 'skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'];

export const skating: AnyPack = {
  ...PACK_MANIFESTS.skating, version: 2,
  theme: { accent: 'sky', mood: ['Free', 'Sky', 'Steady'] },
  avatarProps: ['helmet', 'cone'],
  copy: {
    headlines: [['Steady feet.', 'Smooth glides.'], ['Balance first.', 'Confidence next.'], ['One push.', 'One glide.']],
    roadmapTitle: 'A month of steady rolling awaits.', monthTheme: 'rolling',
  },
  sessionTemplates: [
    template({ id: 'sk-posture', title: 'Balance and posture basics', objective: 'Practise a steady ready position and balance in shoes first.', ageBands: ALL, equipment: FLOOR,
      stages: [stage('warmup', 'Wake up the legs', 1, 'March on the spot, then gentle knee bends.'),
        stage('main', 'Ready position', 3, 'Knees soft, hands forward, eyes up; hold for five counts while the coach checks each child.'),
        stage('explore', 'Statue game', 2, 'Children walk around the room and freeze in the ready position on the signal.'),
        stage('close', 'Stretch and share', 1, 'Calf and thigh stretches; each child shows their steadiest ready position.')],
      materials: ['open floor space'], observe: ['balance', 'posture', 'listening to instructions'] }),
    template({ id: 'sk-fall', title: 'Falling safely', objective: 'Learn to fall forward onto the guards and get up again, on mats, in full kit.', ageBands: SCHOOL, equipment: [...KIT, 'mats'],
      stages: [stage('warmup', 'Kit check', 1, 'Coach checks every helmet strap and every guard before anyone stands up.'),
        stage('main', 'Safe fall', 3, 'From a low crouch on the mats, children fall forward onto knee guards, then wrist guards, coach beside each child.'),
        stage('explore', 'Get up the safe way', 2, 'Kneel on one knee, hands on the knee, stand up slowly.'),
        stage('close', 'Calm down', 1, 'Sit, take off the skates and stretch.')],
      materials: ['mats', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], observe: ['control', 'confidence', 'listening to instructions'] }),
    template({ id: 'sk-glide', title: 'Balance and gliding', objective: 'Make small pushes and short glides on flat ground with knees bent.', ageBands: SCHOOL, equipment: KIT,
      stages: [stage('warmup', 'Duck walk', 1, 'In full kit, children duck-walk on skates holding the coach\'s hand or a wall.'),
        stage('main', 'Push and glide', 3, 'One small push, then glide with both feet; the coach walks alongside.'),
        stage('explore', 'Glide and count', 2, 'Children count how long each glide lasts; slow and steady wins.'),
        stage('close', 'Skates off and stretch', 1, 'Sit down to remove skates, then stretch.')],
      materials: ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], observe: ['balance', 'control', 'confidence'] }),
    template({ id: 'sk-stop', title: 'Stopping with control', objective: 'Stop at a line with a slow plough stop or a heel brake.', ageBands: SCHOOL, equipment: KIT,
      stages: [stage('warmup', 'Short glides', 1, 'Two or three short glides in full kit to warm up.'),
        stage('main', 'Plough stop', 3, 'Toes in, heels out, push gently outward to slow down; coach demonstrates first.'),
        stage('explore', 'Stop at the line', 2, 'Glide slowly towards a taped line and stop before it.'),
        stage('close', 'Review and stretch', 1, 'Each child names one thing that helped them stop.')],
      materials: ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], observe: ['control', 'balance', 'listening to instructions'] }),
    template({ id: 'sk-turns', title: 'Gentle turns', objective: 'Turn slowly by looking and leaning a little.', ageBands: SCHOOL, equipment: [...KIT, 'cones'],
      stages: [stage('warmup', 'Glide warm-up', 1, 'Slow glides in a straight line in full kit.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Look and lean', 3, 'Look where you want to go and lean a little; slow wide curves around a cone.'),
        stage('explore', 'Cone curve', 2, 'Glide slowly around widely spaced cones.'),
        stage('close', 'Skates off and stretch', 1, 'Sit down to remove skates, then stretch.')],
      materials: ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards', 'cones'], observe: ['control', 'balance', 'confidence'] }),
  ],
  activities: [
    activity('sk-a-statue', 'Statue balance', 5, 'Hold a steady balance in shoes.', ['Clear the floor.'], ['Children stand on one foot for five counts, arms out.', 'Swap feet.'], 'Hold a wall.', 'Close the eyes for two counts.', ALL, FLOOR, true),
    activity('sk-a-ready', 'Ready position check', 5, 'Find the knees-bent ready shape.', ['Clear the floor.'], ['Coach calls "ready"; children bend the knees, hands forward, eyes up.'], 'Coach shapes each child gently.', 'Hold for ten counts.', ALL, FLOOR, true),
    activity('sk-a-march', 'March and freeze', 5, 'Listen and control the body.', ['Clear the floor.'], ['Children march around the room and freeze in the ready position on the clap.'], 'Slow marching.', 'Freeze on one foot.', ALL, FLOOR, true),
    activity('sk-a-duck', 'Duck walk on skates', 5, 'First steps on wheels.', ['Full kit checked by the coach.'], ['Toes out, small steps on skates along a wall.'], 'Hold the coach\'s hand.', 'Let go of the wall for three steps.', SCHOOL, KIT, true),
    activity('sk-a-glide', 'Glide and count', 10, 'Short, steady glides.', ['Full kit checked by the coach.'], ['One push, then glide; children count the glide out loud.'], 'Glide holding a partner\'s hand.', 'Two pushes, then a longer glide.', SCHOOL, KIT, true),
    activity('sk-a-stop-line', 'Stop at the line', 10, 'Stop with control.', ['Tape a line on the floor; full kit checked.'], ['Glide slowly to the line and stop before it with a plough stop.'], 'Start closer to the line.', 'Start a few steps further back.', SCHOOL, KIT, true),
    activity('sk-a-cone-curve', 'Cone curve', 10, 'Slow, wide turns.', ['Widely spaced cones; full kit checked.'], ['Glide slowly around each cone, looking where to go.'], 'Walk around the cones on skates.', 'Curve the other way.', SCHOOL, [...KIT, 'cones'], true),
    activity('sk-a-fall', 'Safe fall drill', 10, 'Fall and get up safely.', ['Mats down; full kit checked.'], ['From a crouch, fall forward onto the knee guards, then the wrist guards.', 'Get up on one knee.'], 'Kneel first, then fall.', 'Fall from standing on the mats.', SCHOOL, [...KIT, 'mats'], true),
    activity('sk-a-follow', 'Follow the leader glide', 10, 'Glide in a line with space.', ['Full kit checked by the coach.'], ['Children glide slowly in a line, a big gap between each, following the coach.'], 'Walk on skates.', 'The coach adds a slow curve.', SCHOOL, KIT, true),
  ],
  roadmaps: [
    { id: 'sk-month-1', title: 'Rolling foundations', ageBands: SCHOOL, weeks: [
      { theme: 'Kit, balance and falling safely', templateIds: ['sk-posture', 'sk-fall'] },
      { theme: 'Push and glide', templateIds: ['sk-glide'] },
      { theme: 'Stopping with control', templateIds: ['sk-stop'] },
      { theme: 'Gentle turns', templateIds: ['sk-turns', 'sk-glide'] }] },
  ],
  observationDimensions: ['balance', 'posture', 'control', 'confidence', 'listening to instructions'],
  faqDefaults: { learn: 'Balance, gliding, stopping and gentle turns on flat ground, step by step under supervision.', bring: 'Skates that fit, a helmet, and knee, elbow and wrist guards. No one skates without the full kit.' },
  opportunities: {
    weekend: ['Weekend balance and gliding session'], oneToOne: 'One-to-one first-wheels session', short: ['Two-week stopping and turning programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer skating camp' }], advanced: 'Steady skaters group', onlineAllowed: false, complementary: ['Balance games', 'Yoga for kids'],
  },
  welcomeKit: { bring: ['Skates that fit', 'Helmet', 'Knee, elbow and wrist guards', 'Water bottle'], howClassesRun: 'Every class starts with a kit check and balance in shoes, then supervised practice on flat ground, and ends with skates off and a stretch.' },
  review: { reviewer: 'AI-drafted, safety rules applied; needs qualified human coach review before G+1', date: '2026-12-14', safetyChecked: true, reviewRequired: true },
};
