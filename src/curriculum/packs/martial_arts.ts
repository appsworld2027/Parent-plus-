// Martial arts pack v1 (physical, high-risk). AI-drafted 14 Dec 2026 (lane L7), not separately approved. Karate, taekwondo, judo,
// kung fu and self-defence for children, taught as solo technique: kicks, punches and blocks into the air or a pad held by the
// coach, on mats, age 6+. No sparring, no throws and no head contact in this pack. Before age and kit are known only stance,
// etiquette and focus work shows. Needs a qualified human coach review before G+1.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { careActivity, careLesson, feedback, game, lesson, lines, REVIEW, type Care } from './sport';
import type { AgeBand, SessionTemplate } from '../types';
import { homeLines, tipLines } from './words';

const ALL: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
const SCHOOL: AgeBand[] = ['6-8', '9-12', '13+'];
const FLOOR = ['open floor space'];
const MATS = ['open floor space', 'mats'];
const FALL = ['open floor space', 'thick mats']; // named by itself: a thin yoga mat does not do for a fall

const F = 'open floor space', M = 'mats';
const BASE: Care = { space: 'clean, dry floor or mats pushed together, two arms\' lengths between children', stop: 'anyone touches another child without being asked, or a child is dizzy, hurt or upset', place: ['studio', 'hall', 'school', 'at_home'] };
const THICK = 'thick mats pushed together with no gaps, one child to a mat';
const CARE: Record<string, Partial<Care>> = { 'mr-punch-block': { spec: ['karate', 'taekwondo'] }, 'mr-kicks': { spec: ['taekwondo', 'karate'] }, 'mr-breakfall': { space: THICK, spec: ['judo'] }, 'mr-form': { spec: ['karate', 'taekwondo', 'kung fu'] },
  'mr-a-breakfall': { space: THICK, spec: ['judo'] }, 'mr-a-form': { spec: ['karate', 'taekwondo', 'kung fu'] }, 'mr-a-kick-count': { spec: ['taekwondo', 'karate'] }, 'mr-a-shadow': { spec: ['karate'] } };
// Said at the bow, first and last, in every lesson.
const withPromise = (t: SessionTemplate): SessionTemplate => ({ ...t, stages: t.stages.map(s => s.kind === 'warmup' ? { ...s, steps: [...s.steps, 'Say together: "I practise my moves only in class, and never to hurt anyone. Anywhere, any time, I can say stop, walk away and tell an adult." Ages 3 to 5 say: "Kind hands. I can say stop and tell an adult."'] } : s.kind === 'close' ? { ...s, steps: [...s.steps, 'Repeat the class promise together before leaving.'] } : s) });
const LESSONS = [
  lesson('mr-listen-move', 'Listen, bow, move', 'Start and stop with respect and move without bumping.', { ...BASE, ages: ALL, kit: [F], observe: ['respect for others', 'self-control'] },
    ['Bow in', 'Line up, bow to the coach, then march and swing the arms for two minutes.'],
    ['Three commands', '"Ready": stand still. "Move": walk with quiet feet. "Return": go back to your own spot.', 'Mix the commands for one minute, rest, and repeat three times.'],
    ['Silent line', 'Change places with a friend across the room without a sound or a touch.', 'Easier: one pair at a time. Harder: the whole class moves together.'],
    ['Bow out', 'Kneel or sit, take three slow breaths, and bow to finish.']),
  lesson('mr-animal-stances', 'Tiger, crane, bear', 'Hold animal shapes low, tall and wide with a calm face.', { ...BASE, ages: ['3-5', '6-8', '9-12'], kit: [F], observe: ['balance', 'focus'], spec: ['kung fu'] },
    ['Animal walk', 'Two minutes: walk softly like a tiger, then slowly like a bear.'],
    ['Three shapes', 'Tiger: wide feet, bent knees, hands open. Crane: tall, arms like wings, one heel lifted. Bear: wide and heavy.', 'Stay in each for five counts, four rounds, shaking the legs between.'],
    ['Guess and copy', 'One child shows an animal; the group copies it and holds still.', 'Easier: use two animals. Harder: change slowly without wobbling.'],
    ['Sleeping animals', 'Curl up, breathe slowly for one minute, then sit and bow.']),
  lesson('mr-strong-voice', 'Strong voice, safe steps', 'Say no clearly, step away and tell a trusted adult.', { ...BASE, ages: ALL, kit: [F], observe: ['self-control', 'respect for others'], spec: ['self-defence'] },
    ['Tall and calm', 'Two minutes: walk with shoulders down, head up and easy breaths.'],
    ['Stop, step, tell', 'Hands up in front like a gentle wall. Say "Stop, I don\'t like that." Take two steps back and go to an adult.', 'Practise with the coach acting a small, everyday story, such as a toy being taken. No grabbing. Six turns.'],
    ['Who can help me?', 'Each child names two trusted adults, or thinks of them quietly. Nobody has to share a private story.', 'If a child tells you something worrying, listen, stay calm and follow your academy\'s child-safety steps the same day.'],
    ['Calm finish', 'Shake the hands loose, breathe slowly, and remind everyone that telling is brave.']),
  lesson('mr-combination', 'Step, block, return', 'Join a step with a rising or low block into the air.', { ...BASE, ages: SCHOOL, kit: MATS, levels: ['beginner', 'intermediate'], observe: ['technique', 'focus'], spec: ['karate'] },
    ['Bow and warm', 'Bow, then two minutes of marching, knee lifts and shoulder circles.'],
    ['Step and block', 'Step forward into the front stance and make a slow low block. Step again and make a rising block, forearm finishing just above and in front of the forehead.', 'Five steps, turn, five back. Rest, then repeat three times. Everyone moves the same way.'],
    ['Count in turns', 'Each child counts one step for the class in any language they know.', 'Easier: stand still and block. Harder: hold each finish for two counts.'],
    ['Slow stretch', 'Stretch hips and shoulders slowly, breathe and bow.']),
  lesson('mr-side-breakfall', 'Side breakfall', 'Go down to the side from low and slap the mat with a flat arm.', { ...BASE, space: 'thick mats pushed together with no gaps, one child to a mat', ages: ['9-12', '13+'], kit: FALL, observe: ['self-control', 'balance'], spec: ['judo'] },
    ['Rock and tuck', 'Two minutes: march, then sit and rock back gently with the chin tucked.'],
    ['From lying to squat', 'Lie on one side: lower arm flat, palm down, head off the mat. Slap softly, five times on each side.', 'Then one at a time with the coach beside you: start from a squat, slide the lower leg across and sit down to the side. Slap with the whole flat arm; never reach back with a straight hand. Six turns with rest.'],
    ['Look at your belt', 'A partner checks from a distance that the chin stays tucked and says "good chin".', 'Easier: stay lying down. Harder: go from squat to side and back to ready.'],
    ['Rest', 'Lie still, breathe slowly for one minute, then bow.']),
  lesson('mr-knee-chamber', 'Knee up, foot out', 'Lift the knee first so that a low side or front kick stays balanced.', { ...BASE, ages: SCHOOL, kit: MATS, observe: ['balance', 'technique'], spec: ['taekwondo'] },
    ['Leg wake-up', 'Two minutes: march, knee lifts and ankle circles.'],
    ['Four counts', 'One: knee up. Two: low kick into the air. Three: knee back. Four: foot down.', 'Five front kicks on each side, rest, then five side kicks holding a wall. Keep every kick below the waist.'],
    ['Freeze on three', 'The coach calls a number; stop there and stay balanced.', 'Easier: hold a wall. Harder: do all four counts slowly without stopping.'],
    ['Stretch and bow', 'Stretch the backs of the legs slowly, breathe and bow.']),
];
const GAMES = [
  game('mr-a-quiet-ninja', 'Quiet feet path', 5, 'Move softly and with care.', { ...BASE, ages: ALL, kit: [F, 'flat markers'] }, ['Lay a few flat, non-slip markers as a path.'], ['Step from spot to spot without a sound, arms relaxed.', 'Bow to the next friend when you reach the end.'], 'Put the spots closer.', 'Pause for two counts on each spot.'),
  game('mr-a-crane', 'Crane balance', 5, 'Stand tall and steady.', { ...BASE, ages: ALL, kit: [F], spec: ['kung fu'] }, ['Stand near a wall if needed.'], ['Lift one heel, open the arms like wings and look at one spot.', 'Hold for four counts, then change sides. Six times.'], 'Keep both feet flat.', 'Lift the foot a little off the floor.'),
  game('mr-a-stop-voice', 'Big clear "stop"', 5, 'Use a strong voice kindly.', { ...BASE, ages: ALL, kit: [F], spec: ['self-defence'] }, ['Stand in a line facing the coach, three steps away.'], ['Hands up in front, stand tall and say "Stop" in a clear voice.', 'Step back twice and point to a safe adult. Five times.'], 'Say it together with the coach.', 'Add "I am telling an adult."'),
  game('mr-a-mirror-stance', 'Mirror stances', 5, 'Watch and copy with control.', { ...BASE, ages: ALL, kit: [F] }, ['Pairs face each other, two big steps apart.'], ['One changes stance slowly; the other copies like a mirror.', 'Swap after one minute and bow.'], 'The coach leads.', 'Change stance only when both are still.'),
  game('mr-a-candle-breath', 'Candle breathing', 5, 'Calm down after activity.', { ...BASE, quiet: true, ages: ALL, kit: [F] }, ['Sit or kneel comfortably.'], ['Breathe in through the nose, and out slowly as if making a candle flicker.', 'Eight easy breaths. Look at the coach and bow.'], 'Watch the coach\'s hand rise and lower.', 'Notice one sound in the room at the same time.'),
  game('mr-a-count-steps', 'Count your steps', 5, 'Remember a short order of steps.', { ...BASE, ages: ALL, kit: [F] }, ['Each child stands on a home spot.'], ['Step forward, side, back and home while counting to four.', 'Repeat five times, then try it with the eyes on the coach.'], 'Do two steps only.', 'Start with the other foot.'),
  game('mr-a-kind-words', 'Belt of kindness', 5, 'Practise respect in words.', { ...BASE, quiet: true, ages: ALL, kit: [F, 'a scarf or belt'] }, ['Sit in a circle.'], ['Pass a folded scarf or belt. The child holding it thanks someone for something real.', 'Everyone bows to the circle at the end.'], 'The coach begins the sentence.', 'Thank someone you do not often speak to.'),
  game('mr-a-low-block', 'Wipe the table', 5, 'Learn the path of a low block.', { ...BASE, ages: SCHOOL, kit: MATS, spec: ['karate'] }, ['Ready stance, facing the coach.'], ['Bring a hand to the opposite shoulder, then draw it down and across to finish above the knee.', 'Ten slow blocks on each side.'], 'Trace the path with an open hand.', 'Add a step on each block.'),
  game('mr-a-side-slap', 'Side and slap', 5, 'Use a flat arm to go down safely.', { ...BASE, space: 'thick mats with no gaps, one child to a mat', ages: SCHOOL, kit: FALL, spec: ['judo'] }, ['Lie on the back with knees bent and chin tucked.'], ['Rock gently to one side and slap the mat with a flat arm, then rock to the other side.', 'Ten slow slaps in all.'], 'Practise only the arm.', 'Come up to sitting after each one.'),
  game('mr-a-knee-hold', 'Knee-up hold', 5, 'Balance before a kick.', { ...BASE, ages: SCHOOL, kit: MATS, spec: ['taekwondo', 'karate'] }, ['Stand beside a wall.'], ['Lift one knee to waist height and hold for three counts with the hands ready.', 'Lower it slowly. Six on each side. No kick yet.'], 'Rest one hand on the wall.', 'Turn the held knee slowly to the side and back.'),
  game('mr-a-flow-hands', 'Cloud hands', 5, 'Move the arms slowly and smoothly.', { ...BASE, ages: ALL, kit: [F], spec: ['kung fu'] }, ['Stand with feet wide and knees soft.'], ['Draw a big slow circle with one hand, then the other, as the weight moves from side to side.', 'Go on for one minute, rest and repeat.'], 'Move one hand only.', 'Take one side step with each circle.'),
  game('mr-a-which-choice', 'Safe choice stories', 10, 'Choose a safe action early.', { ...BASE, quiet: true, ages: SCHOOL, kit: [F], spec: ['self-defence'] }, ['The coach prepares four everyday stories.'], ['Read a story. Groups choose: walk away, use a clear voice, or find an adult.', 'Act out the safe choice with no touching.'], 'Offer two choices.', 'Groups explain what to do if the first choice does not work.'),
];

export const martialArts: AnyPack = {
  ...PACK_MANIFESTS.martial_arts, version: 6,
  theme: { accent: 'gold', mood: ['Focused', 'Gold', 'Respectful'] },
  avatarProps: ['belt', 'mat'],
  copy: {
    headlines: [['Strong stance.', 'Calm mind.'], ['Respect first.', 'Technique next.'], ['Step by step.', 'Focus and control.']],
    roadmapTitle: 'A month of focus and control awaits.', monthTheme: 'focus',
  },
  sessionTemplates: [...[
    template({ id: 'mr-stance', title: 'Stance and control', objective: 'Hold steady stances, bow with respect and keep focus.', ageBands: ALL, equipment: FLOOR,
      stages: [stage('warmup', 'Bow and wake up', 1, 'Children bow to the coach, then march and swing the arms gently.'),
        stage('main', 'Ready stance', 3, 'Feet apart, knees soft, hands ready; hold for five counts while the coach checks each child.'),
        stage('explore', 'Stance switch', 2, 'Teach three. Ready: feet under the shoulders, knees soft. Front: one big step forward, front knee bent, back leg long. Horse: feet wide, knees bent, back straight.', 'Then call one; children step into it slowly and hold for three counts.'),
        stage('close', 'Breathe and bow', 1, 'Three slow breaths, then bow to finish.')],
      materials: ['open floor space'], observe: ['focus', 'posture', 'self-control'] }),
    template({ id: 'mr-punch-block', title: 'Punches and blocks in the air', objective: 'Make slow, controlled punches and blocks into the air, never at a person.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Joint warm-up', 1, 'Wrist and shoulder circles on the mats; look left and right slowly.'),
        stage('main', 'Air technique', 3, 'All face the same way. Fist: fingers rolled in, thumb outside across them, wrist straight. Punch: from the hip slowly to chest height, elbow a little soft.', 'Rising block: the forearm goes up across the body to finish a fist\'s width in front of and above the forehead. Coach counts each one.'),
        stage('explore', 'Count and control', 2, 'Children do five slow punches and five blocks, stopping on the signal.'),
        stage('close', 'Calm down and bow', 1, 'Stretch the arms, breathe and bow.')],
      materials: ['mats'], observe: ['technique', 'self-control', 'focus'] }),
    template({ id: 'mr-kicks', title: 'Kicks into the air', objective: 'Make low, controlled front kicks into the air with good balance.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Leg warm-up', 1, 'Knee lifts, gentle leg swings holding a wall.'),
        stage('main', 'Front kick', 3, 'Lift the knee, kick low into the air, bring the foot back; the coach checks balance.'),
        stage('explore', 'Kick and hold', 2, 'Kick, then hold the knee up for three counts.'),
        stage('close', 'Stretch and bow', 1, 'Leg stretches, then bow.')],
      materials: ['mats'], observe: ['balance', 'technique', 'self-control'] }),
    template({ id: 'mr-breakfall', title: 'Breakfalls on mats', objective: 'Learn a gentle back breakfall from sitting, on mats.', ageBands: SCHOOL, equipment: FALL,
      stages: [stage('warmup', 'Rock and roll back', 1, 'Sit on the mats and rock back gently with the chin tucked.'),
        stage('main', 'Back breakfall', 3, 'One child at a time, coach beside them. From sitting, chin on the chest, round back, roll back and slap the mat with both arms, palms down, a little away from the body. The head never touches.'),
        stage('explore', 'Tuck and slap', 2, 'From sitting, one at a time: chin on chest, roll back, slap the mats.', 'From age 9 only, and only when the chin stays tucked every time, a child may start from a low squat with the coach\'s hand behind the head.'),
        stage('close', 'Calm down', 1, 'Lie still and breathe for one minute.')],
      materials: ['thick mats'], observe: ['self-control', 'balance', 'focus'] }),
    template({ id: 'mr-form', title: 'A short form', objective: 'Link stances, punches, blocks and a kick into a short, slow sequence.', ageBands: SCHOOL, equipment: MATS,
      stages: [stage('warmup', 'Recap warm-up', 1, 'Bow, march, and two slow punches.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Learn the sequence', 3, 'Stance, block, punch, front kick into the air, back to stance; learnt slowly in parts.'),
        stage('explore', 'Show the form', 2, 'Small groups show their form to the class.'),
        stage('close', 'Breathe and bow', 1, 'Three slow breaths, then bow.')],
      materials: ['mats'], observe: ['memory for steps', 'technique', 'focus'] }),
  ].map(t => careLesson(t, { ...BASE, ...CARE[t.id] })), ...LESSONS].map(withPromise),
  activities: [...[
    activity('mr-a-ready', 'Ready stance challenge', 5, 'Hold a strong, calm stance.', ['Clear the floor.'], ['Coach calls "ready"; children step into the ready stance and hold for five counts.'], 'Hold for three counts.', 'Hold for eight counts.', ALL, FLOOR, true),
    activity('mr-a-bow', 'Bow and focus', 5, 'Practise respect and attention.', ['Clear the floor.'], ['Partners stand two big steps apart and bow, then look at the coach and stay still for five counts.'], 'Bow only.', 'Stay still for ten counts.', ALL, FLOOR, true),
    activity('mr-a-statues', 'Statue stances', 5, 'Switch stances with control.', ['Clear the floor.'], ['Show ready, front and horse stance once. Then name one; children step into it and freeze.'], 'Two stances only.', 'Switch on one count.', ALL, FLOOR, true),
    activity('mr-a-shadow', 'Shadow punches', 5, 'Controlled punches into the air.', ['Mats with space between children.'], ['Five slow punches into the air, counting out loud.'], 'Three punches.', 'Alternate punch and block.', SCHOOL, MATS, true),
    activity('mr-a-kick-count', 'Front kick count', 5, 'Balanced front kicks into the air.', ['Mats with space between children.'], ['Kick low into the air and return to stance, five times on each leg.'], 'Hold a wall.', 'Hold the knee up before each kick.', SCHOOL, MATS, true),
    activity('mr-a-block-signal', 'Block on the signal', 5, 'React with a block into the air.', ['Mats with space between children.'], ['Coach raises a hand; children make a rising block into the air, forearm finishing just above and in front of the forehead.'], 'Slow signals.', 'Mix rising and low blocks.', SCHOOL, MATS, true),
    activity('mr-a-breakfall', 'Back breakfall from sitting', 10, 'Fall back safely.', ['Thick mats; one child at a time.'], ['Sit, chin on the chest, round back; roll back and slap the mats with both arms, palms down. The head never touches.'], 'Rock back only.', 'Do it slowly without using the hands to sit up again.', SCHOOL, FALL, true),
    activity('mr-a-pad', 'Kick to the coach\'s pad', 10, 'Aim a low kick at a pad held by the coach.', ['Mats; the coach holds a kick pad low and to the side.'], ['One child at a time makes a low front kick to the pad, then returns to stance.'], 'Touch the pad with the foot.', 'Kick with the other leg.', SCHOOL, [...MATS, 'kick pad'], true),
    activity('mr-a-form', 'Form practice', 10, 'Remember a short sequence.', ['Mats with space between children.'], ['Stance, block, punch, kick into the air, stance; slowly, all together.'], 'Two moves only.', 'Do it in silence.', SCHOOL, MATS, true),
  ].map(a => careActivity(a, { ...BASE, ...CARE[a.id] })), ...GAMES],
  roadmaps: [
    { id: 'mr-month-1', title: 'Respect and technique', ageBands: SCHOOL, weeks: [
      { theme: 'Stance, bow and focus', templateIds: ['mr-stance'] },
      { theme: 'Punches and blocks in the air', templateIds: ['mr-punch-block'] },
      { theme: 'Kicks and safe breakfalls', templateIds: ['mr-kicks', 'mr-breakfall'] },
      { theme: 'Our short form', templateIds: ['mr-form'] }] },
    // For a class with ordinary mats: no breakfalls, which ask for thick ones.
    { id: 'mr-month-air', title: 'Punch, kick and form month', ageBands: SCHOOL, weeks: [
      { theme: 'Punches and blocks in the air', templateIds: ['mr-punch-block', 'mr-stance'] }, { theme: 'Kicks into the air', templateIds: ['mr-kicks', 'mr-knee-chamber'] },
      { theme: 'A short form', templateIds: ['mr-form', 'mr-combination'] }, { theme: 'Strong voice, safe steps', templateIds: ['mr-strong-voice', 'mr-listen-move'] }] },
    { id: 'mr-month-3-5', title: 'Stance and focus month', ageBands: ALL, weeks: [
      { theme: 'Bow and listen', templateIds: ['mr-listen-move'] }, { theme: 'Strong stances', templateIds: ['mr-stance'] },
      { theme: 'Animal shapes, calm feet', templateIds: ['mr-animal-stances', 'mr-listen-move'] }, { theme: 'Clear voice, kind hands', templateIds: ['mr-strong-voice', 'mr-stance'] }] },
    { id: 'mr-month-9-12', title: 'Technique month', ageBands: ['9-12', '13+'], weeks: [
      { theme: 'Punch, step and block', templateIds: ['mr-punch-block', 'mr-combination'] }, { theme: 'Balanced kicks', templateIds: ['mr-knee-chamber', 'mr-kicks'] },
      { theme: 'Go down safely', templateIds: ['mr-breakfall', 'mr-side-breakfall'] }, { theme: 'Form and strong voice', templateIds: ['mr-form', 'mr-strong-voice'] }] },
  ],
  observationDimensions: ['focus', 'self-control', 'technique', 'balance', 'respect for others'],
  faqDefaults: { learn: 'Stances, respect, focus and controlled technique into the air, step by step on mats under supervision. There is no sparring and no contact between children.', bring: 'Comfortable clothes, bare feet on the mats and a water bottle.' },
  opportunities: {
    weekend: ['Weekend focus and stances session'], oneToOne: 'One-to-one technique session', short: ['Two-week stances and form programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer focus camp' }], advanced: 'Steady technique group', onlineAllowed: false, complementary: ['Yoga for kids', 'Gymnastics'],
  },
  // Mats are never taken for granted here: what a child's safety depends on waits until the coach has named it.
  basicKit: ['flat markers', 'a scarf or belt'],
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'Hair tied back, no jewellery'], howClassesRun: 'Every class starts and ends with a bow, practises stances first, then supervised technique into the air on mats.' },
  feedbackWords: feedback('mr', [
    ['focus', 'Looks at the coach when it is time to listen', 'Holds a stance quietly', 'Comes back to the task after a distraction', 'Next: stay still for two more counts'],
    ['self-control', 'Stops on the signal', 'Uses a slow, careful movement', 'Keeps hands to themselves', 'Next: take a breath before moving'],
    ['technique', 'Lifts the knee before a kick', 'Finishes each block in the right place', 'Remembers the order of a form', 'Next: slow down the last part'],
    ['balance', 'Keeps knees soft', 'Holds a tall shape', 'Puts the foot down with control', 'Next: look at one spot'],
    ['respect for others', 'Bows at the start and end', 'Waits for a turn', 'Thanks a partner', 'Next: help a new friend with the rules'],
  ]),
  parentQuestions: lines('mr-q', [
    ['Do children fight each other?', 'No. In this course, techniques go into the air or to a pad held by the coach. There is no sparring and no throwing.'],
    ['Might my child use this at school?', 'We teach the opposite: calm words, stepping away and telling an adult. Moves are for class only.'],
    ['Do we need a uniform?', 'Not to begin. Loose, comfortable clothes are fine. Ask the coach before buying a uniform or belt.'],
    ['When does my child get a belt?', 'That depends on the style and the coach. We do not promise a date or a grade.'],
    ['Is this enough for self-defence?', 'It teaches early safe habits: notice, use a clear voice, step away, tell. No class can make a child safe in every situation, so adults stay responsible.'],
    ['What should stay at home?', 'Jewellery, watches and long nails. Please tell the coach about any neck, back, heart or breathing condition.'],
  ]),
  tips: tipLines('mr-t', [
    ['Distance first', 'Ask children to stretch both arms before any technique. If fingers meet, spread out.', 'new first steady'],
    ['Praise control, not force', 'Say what was calm and careful. Never ask for harder or faster from beginners.', 'first steady'],
    ['Ask before you touch', 'Show a correction on yourself first. If you need to guide an arm, ask the child.', 'first steady'],
    ['Write three class rules', 'Bow, listen, hands to yourself. Say them together on the first day.', 'new first'],
    ['Plan the first class on stance', 'Standing, stepping and stopping show you how well a group listens.', 'new first'],
    ['Tape a spot for each learner', 'Marks two arms\' lengths apart keep a fuller class well spread from the start.', 'growing'],
    ['Let older learners show, not teach', 'They can show a stance. Correcting others stays with you.', 'growing'],
  ]),
  homeTasks: homeLines('mr-home', [
    ['3-5 6-8 9-12 13+', 'technique, focus', 'Stand in your ready stance for five slow breaths.'],
    ['3-5 6-8 9-12 13+', 'respect for others', 'Greet someone at home politely before and after you practise.'],
    ['3-5 6-8', 'self-control, balance', 'Stand like a mountain while someone counts to ten.'],
    ['3-5 6-8 9-12 13+', 'balance', 'Walk along a floor line with a straight back.'],
    ['3-5 6-8', 'respect for others', 'Say "please" and "thank you" at each meal today.'],
    ['3-5 6-8', 'focus', 'Look at one spot and stand tall for ten counts.'],
    ['6-8 9-12 13+', 'technique, balance', 'Step slowly from one stance to the next, five times.'],
    ['6-8 9-12 13+', 'self-control', 'When you feel cross, take three slow breaths first.'],
    ['9-12 13+', 'technique, focus', 'Show someone a stance and say what keeps it steady.'],
    ['9-12 13+', 'self-control, respect for others', 'Tidy your practice space without being asked.'],
  ]),
  growthIdeas: lines('mr-g', [
    ['Little focus class', 'A thirty-minute class for ages 3 to 5 with bows, stances and animal shapes.'],
    ['Strong voice workshop', 'A family session on clear words, safe steps and trusted adults.'],
    ['Form club', 'Four weekly lessons for ages 6 and up on learning a short sequence calmly.'],
    ['Open mat for parents', 'Parents watch a class and try the bow, stances and slow breathing.'],
  ]),
  review: REVIEW,
};
