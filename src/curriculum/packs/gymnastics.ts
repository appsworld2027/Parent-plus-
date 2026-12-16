// Gymnastics pack v2 (physical). AI-drafted 13 Dec 2026; v2 14 Dec 2026 (lane L7): rolls, landings and stations are 6+ only (prototype
// safety rules: rolls and landings need age 5+, so the 3-5 band is excluded); materials stay within each template's equipment; 3-5 get a
// floor-play month. Every activity is coach-supervised, has an age band and equipment.
// Specific skills are low-height, beginner movements; the planner shows them only when age band and equipment are known (P12).
// Content review pending with a qualified gymnastics coach (not separately approved).
import type { ExpertisePack } from '../types';
import { activity, stage, template } from './build';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const FLOOR = ['open floor space', 'mats'];
const OLDER = ['6-8', '9-12'] as ('6-8' | '9-12')[];

export const gymnastics: ExpertisePack = {
  code: 'gymnastics', version: 3, label: 'Gymnastics',
  keywords: ['gymnastics', 'gymnastic', 'gym', 'tumble', 'tumbling', 'cartwheel', 'cartwheels', 'acrobatics', 'acrobatic', 'handstand', 'handstands', 'flexibility', 'balance beam', 'somersault'],
  specialisations: { 'artistic gymnastics': [], 'rhythmic gymnastics': [], 'trampoline': [], 'pre-school gymnastics': ['toddler gym'] },
  physical: true,
  theme: { accent: 'mint', mood: ['Energetic', 'Mint', 'Athletic'] },
  avatarProps: ['balance-beam', 'cone', 'mat', 'ribbon'],
  copy: {
    headlines: [['Small moves.', 'Big confidence.'], ['Find your balance.', 'Grow your strength.'], ['Step by step.', 'Move with confidence.']],
    roadmapTitle: 'A month of movement awaits.', monthTheme: 'movement',
  },
  sessionTemplates: [
    template({ id: 'gy-body-awareness', title: 'Find your balance', objective: 'Hold steady shapes and know where the body is in space.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Animal walks', 1, 'Bear walk, crab walk and frog jumps across the mat, coach watching each child.'),
        stage('main', 'Balance shapes', 3, 'Hold star, tuck and pencil shapes for five counts.', 'Coach checks each child\'s posture.'),
        stage('explore', 'Shape game', 2, 'Children hold a shape on the mat while the coach counts to five, then choose a new shape.'),
        stage('close', 'Cool down and review', 1, 'Gentle stretches; each child shows their best shape.')],
      materials: ['mats'], observe: ['balance', 'body control', 'listening to instructions'] }),
    template({ id: 'gy-rolls', title: 'Rolling safely', objective: 'Learn a safe log roll and a tucked rocking movement.', ageBands: OLDER, equipment: FLOOR,
      stages: [stage('warmup', 'Joint warm-up', 1, 'Neck, wrist and ankle circles; marching on the spot.'),
        stage('main', 'Log roll and rocking', 3, 'Log roll down the mat; rocking on the back in a tight tuck, coach beside each child.'),
        stage('explore', 'Roll relay', 2, 'Gentle log-roll relay in pairs.'),
        stage('close', 'Stretch and breathe', 1, 'Slow stretches and three deep breaths.')],
      materials: ['mats'], observe: ['body control', 'confidence', 'safety awareness'] }),
    template({ id: 'gy-jumps', title: 'Jump and land', objective: 'Jump with control and land softly with bent knees.', ageBands: OLDER, equipment: ['open floor space', 'mats', 'cones'],
      stages: [stage('warmup', 'Bounce warm-up', 1, 'Small bounces, then jogging in a circle.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Safe landings', 3, 'Practise straight, tuck and star jumps from the floor, landing on two feet.'),
        stage('explore', 'Cone course', 2, 'Jump over low cones in a line.'),
        stage('close', 'Cool down', 1, 'Stretch calves and thighs.')],
      materials: ['mats', 'cones'], observe: ['coordination', 'body control', 'strength'] }),
    template({ id: 'gy-strength', title: 'Little strength circuit', objective: 'Build core and arm strength with short holds.', ageBands: ['6-8', '9-12'], equipment: FLOOR,
      stages: [stage('warmup', 'Movement warm-up', 1, 'Jog, skip and arm circles.'),
        stage('main', 'Holds', 3, 'Short plank on knees, dish hold and bridge, coach checking form.'),
        stage('explore', 'Circuit', 2, 'Three stations, thirty seconds each, rest between.'),
        stage('close', 'Stretch', 1, 'Full-body stretch and breathing.')],
      materials: ['mats'], observe: ['strength', 'effort', 'body control'] }),
    template({ id: 'gy-flexibility', title: 'Flexible and calm', objective: 'Practise safe, gentle stretches that feel good.', ageBands: A, equipment: FLOOR,
      stages: [stage('warmup', 'Warm muscles first', 1, 'Light jogging and marching before any stretch.'),
        stage('main', 'Stretch sequence', 3, 'Butterfly, pike reach and side stretches, never forced.'),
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
        stage('main', 'Animal moves', 3, 'Bear walk, crab walk and frog hops across the mat, coach beside the group.'),
        stage('explore', 'Stop and go', 2, 'Children move like the animal the coach calls and freeze when the coach raises a hand.'),
        stage('close', 'Rest like a sleeping cat', 1, 'Curl up quietly and breathe slowly.')],
      materials: ['mats'], observe: ['body control', 'listening to instructions', 'confidence'] }),
  ],
  activities: [
    activity('gy-a-balance', 'Balance explorer', 5, 'Hold balance on different body parts.', ['Lay mats with space between children.'], ['Call a body part count (two feet, one foot and one hand).', 'Children make a shape and hold for five counts, coach watching.'], 'Use wide, two-point balances.', 'Hold with eyes closed for three counts, coach close by (ages 6 and up).', A, FLOOR, true),
    activity('gy-a-statue', 'Shape statues', 5, 'Freeze in clear shapes.', ['Clear floor.'], ['Children move freely; on the signal they freeze in a named shape.'], 'Show the shape first.', 'Hold the shape on one foot.', A, ['open floor space'], true),
    activity('gy-a-animal', 'Animal walk relay', 10, 'Warm up with coordination.', ['Two lines of cones.'], ['Teams travel as bears, crabs and frogs between cones.'], 'Walk the distance at their own pace.', 'Add a turn at the far cone.', A, ['open floor space', 'cones'], true),
    activity('gy-a-line', 'Tightrope walk', 5, 'Balance along a line.', ['Tape a straight line on the floor.'], ['Walk heel to toe along the line, arms out.'], 'Walk beside the line.', 'Walk backwards slowly.', A, ['open floor space', 'floor tape'], true),
    activity('gy-a-mirror', 'Mirror moves', 5, 'Copy movement and control.', ['Children in pairs facing each other.'], ['One leads slow movements; the partner mirrors them.'], 'Coach leads for everyone.', 'Add a level change (high, low).', A, ['open floor space'], true),
    activity('gy-a-stop-go', 'Traffic lights', 5, 'Listen and control speed.', ['Clear floor.'], ['Green: jog. Amber: walk. Red: freeze in a shape.'], 'Only green and red.', 'Add purple: balance on one foot.', A, ['open floor space'], true),
    activity('gy-a-tuck', 'Tuck and stretch', 5, 'Change shape quickly.', ['Mats.'], ['On the signal, curl into a tuck, then stretch long.'], 'Slow signals.', 'Do it while sitting balanced.', A, FLOOR, true),
    activity('gy-a-beanbag', 'Beanbag balance', 5, 'Posture and focus.', ['A beanbag per child.'], ['Walk with a beanbag on the head, back straight.'], 'Hold the beanbag on the hand.', 'Step over a low cone.', A, ['open floor space', 'beanbags'], true),
    activity('gy-a-jump-count', 'Jump count', 5, 'Controlled jumps and soft landings.', ['Mats.'], ['Jump on the spot three times; land softly and freeze.'], 'Two small jumps.', 'Add a quarter turn in the air.', OLDER, FLOOR, true),
    activity('gy-a-roll', 'Log roll lanes', 5, 'Rolling with control.', ['Mats in lanes.'], ['Log roll down the lane with arms stretched.'], 'Roll half the lane.', 'Roll there and back in a straight line.', OLDER, FLOOR, true),
    activity('gy-a-bridge', 'Bridge builders', 5, 'Core and shoulder strength.', ['Mats.'], ['Make a low bridge with hips lifted; a partner rolls a soft ball under.'], 'Hold a table-top shape instead.', 'Hold the bridge for five counts.', ['6-8', '9-12'], FLOOR, true),
    activity('gy-a-cone-hop', 'Cone hop', 5, 'Jumping coordination.', ['Low cones in a line.'], ['Two-foot jumps over each cone, landing softly.'], 'Step over the cones.', 'Hop on one foot over flat markers.', OLDER, ['open floor space', 'cones', 'mats'], true),
    activity('gy-a-stretch-story', 'Stretch story', 10, 'Gentle flexibility.', ['Mats.'], ['Tell a story where children become a tree, a bridge and a cat.'], 'Fewer shapes.', 'Hold each shape longer.', A, FLOOR, true),
    activity('gy-a-plank', 'Plank count', 5, 'Core strength.', ['Mats.'], ['Hold a plank on knees while the group counts together.'], 'Five counts.', 'Full plank for ten counts if form is good.', ['6-8', '9-12'], FLOOR, true),
    activity('gy-a-crab-football', 'Crab football', 10, 'Strength and teamwork.', ['A soft ball and two cones as goals.'], ['In crab position, children push the ball to the goal.'], 'Sit and push with feet.', 'Play in small teams.', ['6-8', '9-12'], ['open floor space', 'soft ball', 'cones'], true),
    activity('gy-a-freeze-dance', 'Shape freeze', 5, 'Listening and control.', ['Clap rhythm.'], ['Move to the clap; freeze in a gymnastic shape when it stops.'], 'Name the shape before stopping.', 'Freeze on one foot.', A, ['open floor space'], true),
  ],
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
  ],
  observationDimensions: ['balance', 'body control', 'strength', 'coordination', 'confidence', 'listening to instructions'],
  faqDefaults: { learn: 'Balance, body control, strength and safe movement, progressing at each child\'s own pace under supervision.', bring: 'Comfortable clothes, a water bottle and bare feet or grip socks.' },
  opportunities: {
    weekend: ['Movement fundamentals workshop', 'Parent-child movement session'], oneToOne: 'Individual technique session',
    short: ['Two-week holiday movement camp', 'Four-week coach-supervised balance programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer movement camp' }, { months: [12, 1], idea: 'Winter holiday movement camp' }],
    advanced: 'Intermediate skills programme', onlineAllowed: false, complementary: ['Yoga for kids', 'Dance and rhythm'],
  },
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'Hair tied back, no jewellery'], howClassesRun: 'Every class starts with a warm-up, practises skills under supervision, and ends with a cool down.' },
  review: { reviewer: 'AI-drafted, safety rules applied; pending qualified-coach review', date: '2026-12-13', safetyChecked: true, reviewRequired: true },
};
