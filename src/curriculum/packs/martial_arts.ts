// Martial arts pack v1 (physical, high-risk). AI-drafted 14 Dec 2026 (lane L7), not separately approved. Karate, taekwondo, judo,
// kung fu and self-defence for children, taught as solo technique: kicks, punches and blocks into the air or a pad held by the
// coach, on mats, age 6+. No sparring, no throws and no head contact in this pack. Before age and kit are known only stance,
// etiquette and focus work shows. Needs a qualified human coach review before G+1.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import type { AgeBand } from '../types';

const ALL: AgeBand[] = ['3-5', '6-8', '9-12'];
const SCHOOL: AgeBand[] = ['6-8', '9-12'];
const FLOOR = ['open floor space'];
const MATS = ['open floor space', 'mats'];

export const martialArts: AnyPack = {
  ...PACK_MANIFESTS.martial_arts, version: 2,
  theme: { accent: 'gold', mood: ['Focused', 'Gold', 'Respectful'] },
  avatarProps: ['belt', 'mat'],
  copy: {
    headlines: [['Strong stance.', 'Calm mind.'], ['Respect first.', 'Technique next.'], ['Step by step.', 'Focus and control.']],
    roadmapTitle: 'A month of focus and control awaits.', monthTheme: 'focus',
  },
  sessionTemplates: [
    template({ id: 'mr-stance', title: 'Stance and control', objective: 'Hold steady stances, bow with respect and keep focus.', ageBands: ALL, equipment: FLOOR,
      stages: [stage('warmup', 'Bow and wake up', 1, 'Children bow to the coach, then march and swing the arms gently.'),
        stage('main', 'Ready stance', 3, 'Feet apart, knees soft, hands ready; hold for five counts while the coach checks each child.'),
        stage('explore', 'Stance switch', 2, 'Coach calls a stance name; children step into it slowly and hold.'),
        stage('close', 'Breathe and bow', 1, 'Three slow breaths, then bow to finish.')],
      materials: ['open floor space'], observe: ['focus', 'posture', 'self-control'] }),
    template({ id: 'mr-punch-block', title: 'Punches and blocks in the air', objective: 'Make slow, controlled punches and blocks into the air, never at a person.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Joint warm-up', 1, 'Wrist, shoulder and neck circles on the mats.'),
        stage('main', 'Air technique', 3, 'Slow straight punch into the air, then a rising block; coach counts each one.'),
        stage('explore', 'Count and control', 2, 'Children do five slow punches and five blocks, stopping on the signal.'),
        stage('close', 'Calm down and bow', 1, 'Stretch the arms, breathe and bow.')],
      materials: ['mats'], observe: ['technique', 'self-control', 'focus'] }),
    template({ id: 'mr-kicks', title: 'Kicks into the air', objective: 'Make low, controlled front kicks into the air with good balance.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Leg warm-up', 1, 'Knee lifts, gentle leg swings holding a wall.'),
        stage('main', 'Front kick', 3, 'Lift the knee, kick low into the air, bring the foot back; the coach checks balance.'),
        stage('explore', 'Kick and hold', 2, 'Kick, then hold the knee up for three counts.'),
        stage('close', 'Stretch and bow', 1, 'Leg stretches, then bow.')],
      materials: ['mats'], observe: ['balance', 'technique', 'self-control'] }),
    template({ id: 'mr-breakfall', title: 'Breakfalls on mats', objective: 'Learn a gentle back breakfall from sitting, on mats.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Rock and roll back', 1, 'Sit on the mats and rock back gently with the chin tucked.'),
        stage('main', 'Back breakfall', 3, 'From sitting, roll back with the chin tucked and slap the mats with both arms; coach beside each child.'),
        stage('explore', 'Breakfall from a squat', 2, 'Older children try from a low squat, one at a time.'),
        stage('close', 'Calm down', 1, 'Lie still and breathe for one minute.')],
      materials: ['mats'], observe: ['body control', 'confidence', 'listening to instructions'] }),
    template({ id: 'mr-form', title: 'A short form', objective: 'Link stances, punches, blocks and a kick into a short, slow sequence.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Recap warm-up', 1, 'Bow, march, and two slow punches.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Learn the sequence', 3, 'Stance, block, punch, front kick into the air, back to stance; learnt slowly in parts.'),
        stage('explore', 'Show the form', 2, 'Small groups show their form to the class.'),
        stage('close', 'Breathe and bow', 1, 'Three slow breaths, then bow.')],
      materials: ['mats'], observe: ['memory for steps', 'technique', 'focus'] }),
  ],
  activities: [
    activity('mr-a-ready', 'Ready stance challenge', 5, 'Hold a strong, calm stance.', ['Clear the floor.'], ['Coach calls "ready"; children step into the ready stance and hold for five counts.'], 'Hold for three counts.', 'Hold with eyes closed for two counts.', ALL, FLOOR, true),
    activity('mr-a-bow', 'Bow and focus', 5, 'Practise respect and attention.', ['Clear the floor.'], ['Children bow to a partner, then look at the coach and stay still for five counts.'], 'Bow only.', 'Stay still for ten counts.', ALL, FLOOR, true),
    activity('mr-a-statues', 'Statue stances', 5, 'Switch stances with control.', ['Clear the floor.'], ['Coach names a stance; children step into it and freeze.'], 'Two stances only.', 'Switch on one count.', ALL, FLOOR, true),
    activity('mr-a-shadow', 'Shadow punches', 5, 'Controlled punches into the air.', ['Mats with space between children.'], ['Five slow punches into the air, counting out loud.'], 'Three punches.', 'Alternate punch and block.', SCHOOL, MATS, true),
    activity('mr-a-kick-count', 'Front kick count', 5, 'Balanced front kicks into the air.', ['Mats with space between children.'], ['Kick low into the air and return to stance, five times on each leg.'], 'Hold a wall.', 'Hold the knee up before each kick.', SCHOOL, MATS, true),
    activity('mr-a-block-signal', 'Block on the signal', 5, 'React with a block into the air.', ['Mats with space between children.'], ['Coach raises a hand; children make a rising block into the air.'], 'Slow signals.', 'Mix rising and side blocks.', SCHOOL, MATS, true),
    activity('mr-a-breakfall', 'Back breakfall from sitting', 10, 'Fall back safely.', ['Mats; children one at a time.'], ['Sit, tuck the chin, roll back and slap the mats with both arms.'], 'Rock back only.', 'Start from a low squat.', SCHOOL, MATS, true),
    activity('mr-a-pad', 'Kick to the coach\'s pad', 10, 'Aim a low kick at a pad held by the coach.', ['Mats; the coach holds a kick pad low and to the side.'], ['One child at a time makes a low front kick to the pad, then returns to stance.'], 'Touch the pad with the foot.', 'Kick with the other leg.', SCHOOL, [...MATS, 'kick pad'], true),
    activity('mr-a-form', 'Form practice', 10, 'Remember a short sequence.', ['Mats with space between children.'], ['Stance, block, punch, kick into the air, stance; slowly, all together.'], 'Two moves only.', 'Do it in silence.', SCHOOL, MATS, true),
  ],
  roadmaps: [
    { id: 'mr-month-1', title: 'Respect and technique', ageBands: SCHOOL, weeks: [
      { theme: 'Stance, bow and focus', templateIds: ['mr-stance'] },
      { theme: 'Punches and blocks in the air', templateIds: ['mr-punch-block'] },
      { theme: 'Kicks and safe breakfalls', templateIds: ['mr-kicks', 'mr-breakfall'] },
      { theme: 'Our short form', templateIds: ['mr-form'] }] },
  ],
  observationDimensions: ['focus', 'self-control', 'technique', 'balance', 'respect for others'],
  faqDefaults: { learn: 'Stances, respect, focus and controlled technique into the air, step by step on mats under supervision. There is no sparring and no contact between children.', bring: 'Comfortable clothes, bare feet on the mats and a water bottle.' },
  opportunities: {
    weekend: ['Weekend focus and stances session'], oneToOne: 'One-to-one technique session', short: ['Two-week stances and form programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer focus camp' }], advanced: 'Steady technique group', onlineAllowed: false, complementary: ['Yoga for kids', 'Gymnastics'],
  },
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'Hair tied back, no jewellery'], howClassesRun: 'Every class starts and ends with a bow, practises stances first, then supervised technique into the air on mats.' },
  review: { reviewer: 'AI-drafted, safety rules applied; needs qualified human coach review before G+1', date: '2026-12-14', safetyChecked: true, reviewRequired: true },
};
