// Yoga pack v1 (physical). AI-drafted 14 Dec 2026, not separately approved. Child-safe: warm-up first, simple poses held
// briefly, natural breathing only (no breath-holding), no inversions or forced stretching, relaxation at the end, every
// activity coach-supervised with an age band and equipment. No medical or therapy claims; children are never compared.
import type { AgeBand, SessionTemplate } from '../types';
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { careActivity, careLesson, feedback, game, lesson, lines, REVIEW, type Care } from './sport';
import { homeLines, tipLines } from './words';

const A: AgeBand[] = ['3-5', '6-8', '9-12', '13+'];
const OLDER: AgeBand[] = ['6-8', '9-12', '13+'];
const MAT = ['yoga mat', 'open floor space'];

const F = 'open floor space', M = 'mats';
const BASE: Care = { space: 'clean, non-slip mat or floor with arms\' space all round, away from furniture; two to three hours after a full meal', stop: 'a child feels pain, dizzy or breathless; children may rest whenever they like', place: ['at_home', 'studio', 'hall', 'school', 'learner_home'] };
const CARE: Record<string, Partial<Care>> = { 'yo-breathing': { spec: ['pranayama', 'kids yoga'] }, 'yo-animal-poses': { spec: ['kids yoga'] }, 'yo-sun-flow': { spec: ['hatha'] }, 'yo-calm-focus': { spec: ['mindfulness'] }, 'yo-balance': { spec: ['kids yoga'] },
  'yo-a-balloon': { quiet: true, spec: ['pranayama'] }, 'yo-a-flower': { quiet: true, spec: ['pranayama', 'kids yoga'] }, 'yo-a-bell': { quiet: true, spec: ['mindfulness'] }, 'yo-a-body-scan': { quiet: true }, 'yo-a-animal-cards': { spec: ['kids yoga'] }, 'yo-a-sun-flow': { spec: ['hatha'] } };
// Asked before folds and twists, in every lesson.
const askMeal = (t: SessionTemplate): SessionTemplate => ({ ...t, stages: t.stages.map(s => s.kind === 'warmup' ? { ...s, steps: ['Ask who has just eaten a full meal: they join the breathing and resting parts only, with no folds or twists.', ...s.steps] } : s) });
const LESSONS = [
  lesson('yo-seated-shapes', 'Seated shapes', 'Sit tall and move the spine gently in every direction.', { ...BASE, ages: A, kit: [F, M], observe: ['body control', 'listening to instructions'], spec: ['kids yoga', 'hatha'] },
    ['Wake up on the mat', 'Two minutes: sit, tap the arms and legs lightly, then circle the wrists and ankles.'],
    ['Five directions', 'Sit cross-legged or with legs long. Reach up, lean left, lean right, fold forward a little, and turn to look behind.', 'Three easy breaths in each, two rounds. Move only as far as feels nice.'],
    ['Butterfly story', 'Bring the feet together and let the knees open. The butterfly flies slowly, lands and rests.', 'Easier: sit on a folded blanket. Harder: tell the next line of the story while sitting tall.'],
    ['Lie and rest', 'Lie on the back, arms wide, and breathe quietly for one minute.']),
  lesson('yo-strong-steady', 'Warrior and triangle', 'Stand wide and strong with easy breathing.', { ...BASE, ages: ['9-12', '13+'], kit: [F, M], observe: ['balance', 'body control', 'breath awareness'], spec: ['hatha'] },
    ['Joints and side bends', 'Two minutes: shoulder circles, side bends and slow marching.'],
    ['Wide and strong', 'Step the feet wide. Bend the front knee over the ankle and open the arms: warrior (Virabhadrasana). Three breaths on each side.', 'Straighten the leg and reach the hand to the shin, not the floor: triangle (Trikonasana). Two rounds, resting in mountain between.'],
    ['Walk and freeze', 'Walk round the mat; on the coach\'s word, step into one of the two shapes.', 'Easier: keep hands on hips. Harder: move from one to the other with a slow breath.'],
    ['Long rest', 'Child\'s pose (Balasana), then lie still for one to two minutes.']),
  lesson('yo-feelings', 'Move how I feel', 'Notice a feeling and choose a slow movement for it.', { ...BASE, ages: A, kit: [F, M], observe: ['calmness', 'focus'], spec: ['mindfulness', 'kids yoga'] },
    ['Shake and settle', 'Two minutes: shake hands, arms and legs, then stand quietly.'],
    ['Feelings as weather', 'Name a kind of weather: sunny, windy, cloudy. Show it with the arms and body for three breaths.', 'Try four kinds. Every feeling is welcome, and nobody has to explain theirs.'],
    ['My calm shape', 'Each child finds a shape that feels calm and stays for five easy breaths.', 'Easier: choose from three shapes. Harder: link two calm shapes slowly.'],
    ['Warm hands', 'Rub the palms, place them on the tummy, lie down and rest quietly.']),
  // For a class without mats: standing and sitting only, made of the games below.
  lesson('yo-tall-still', 'Tall and still', 'Stand tall, let go of tight shoulders and match a breath to a finger.', { ...BASE, ages: A, kit: [F], observe: ['breath awareness', 'focus', 'calmness'], spec: ['mindfulness', 'kids yoga'] },
    ['Shake and settle', 'Two minutes: shake hands, arms and legs, then stand quietly.'],
    ['Five standing shapes', 'No mat is needed: everyone stands or sits. Show each shape first, then do it together.',
      'Mountain (Tadasana): press both feet down, grow tall and relax the arms. Make finger rain from head to toes, then stand still for five easy breaths.',
      'Sunrise: raise the arms while breathing in, lower them while breathing out. Six times, each child at their own pace.',
      'Moon: one arm up, lean a little to the side for three easy breaths, then the other side. Three times each.',
      'Gentle giant: feet wide, bend the knees a little and open the arms for five breaths, then stand up slowly. Four times.',
      'Soft shoulders: lift the shoulders to the ears, then let them go with a sigh. Five times.',
      'Sit and rest for a minute. Then go round the five shapes again, more slowly; from the second round a child may lead one.',
      'In a longer class, link the shapes into one slow standing story. Ages 3 to 5: one round, the statue walk below, then the round once more with animal names.'],
    ['Statue walk and finger breaths', 'Shoes off, floor clear, no socks on a smooth floor. Walk slowly round the room. When the coach names a shape, everyone stops and shows it for three breaths. Eight times, with a new child choosing each time.',
      'In pairs, a step apart: one child shows a shape and the other copies it like a mirror. Change over after three shapes.',
      'Sit with one hand open like a star. Trace up a finger while breathing in and down it while breathing out, then swap hands. Twice on each hand.',
      'Easier: trace without thinking about breath. Harder: trace with the eyes closed.'],
    ['Kind thought', 'Sit in a circle and send someone a kind wish in your mind for three breaths.']),
];
const GAMES = [
  game('yo-a-seated-twist', 'Look behind you', 5, 'Turn the spine gently.', { ...BASE, ages: A, kit: [F, M], spec: ['hatha', 'kids yoga'] }, ['Sit cross-legged on the mat.'], ['Sit tall, put a hand on the opposite knee and turn to look behind.', 'Take two easy breaths, come back and change sides. Three times each.'], 'Sit on a folded blanket.', 'Say what you can see behind you.'),
  game('yo-a-shoulder-smile', 'Shoulders up, shoulders soft', 5, 'Feel the difference between tight and relaxed.', { ...BASE, ages: A, kit: [F], spec: ['mindfulness'] }, ['Sit or stand comfortably.'], ['Lift the shoulders to the ears, then let them go with a sigh.', 'Repeat five times. Do the same with fists and toes.'], 'The coach does it alongside.', 'Relax one side at a time.'),
  game('yo-a-hand-trace', 'Finger mountain breaths', 5, 'Match an easy breath to a finger.', { ...BASE, quiet: true, ages: A, kit: [F], spec: ['pranayama', 'mindfulness'] }, ['Sit with one hand open like a star.'], ['Trace up a finger while breathing in and down it while breathing out.', 'Go slowly over all five fingers, then swap hands.'], 'Trace without thinking about breath.', 'Trace with the eyes closed.'),
  game('yo-a-cat-stretch', 'Cat wakes up', 5, 'Round and lengthen the back.', { ...BASE, ages: A, kit: [F, M], spec: ['kids yoga', 'hatha'] }, ['Hands and knees on the mat.'], ['Breathe out and round the back like a cat. Breathe in and look forward.', 'Eight slow times, then sit back and rest.'], 'Do it sitting on a chair.', 'Reach one arm forward for two counts.'),
  game('yo-a-warrior-walk', 'Warrior footsteps', 5, 'Step wide with control.', { ...BASE, ages: ['9-12', '13+'], kit: [F, M], spec: ['hatha'] }, ['Stand at the back of the mat.'], ['Take a big step, bend the front knee and open the arms for three breaths.', 'Step the feet together and change sides. Four each.'], 'Take a smaller step.', 'Look along the front hand while staying still.'),
  game('yo-a-kind-thought', 'Kind thought circle', 5, 'End class with quiet attention.', { ...BASE, quiet: true, ages: A, kit: [F], spec: ['mindfulness'] }, ['Sit in a circle with hands in the lap.'], ['Think of someone and send them a kind wish in your mind for three breaths.', 'Children who like to can share one kind word.'], 'The coach says a wish aloud.', 'Send a kind wish to yourself too.'),
  game('yo-a-mountain-rain', 'Mountain in the rain', 5, 'Stand tall and still.', { ...BASE, ages: A, kit: [F], spec: ['kids yoga', 'hatha'] }, ['Stand with feet a little apart.'], ['Press both feet down, grow tall and relax the arms.', 'Make finger rain from head to toes, then stand still again for five breaths.'], 'Lean the back on a wall.', 'Keep the eyes on one spot while the rain falls.'),
  game('yo-a-hum-bee', 'Soft bee hum', 5, 'Lengthen an easy breath out with a hum.', { ...BASE, quiet: true, ages: OLDER, kit: [F, M], spec: ['pranayama'] }, ['Sit tall with a relaxed face.'], ['Breathe in through the nose and hum softly all the way out (Bhramari).', 'Six easy hums with a normal breath between. Stop if it feels uncomfortable.'], 'Hum a short tune.', 'Feel where the hum tickles: lips, nose or chest.'),
];

export const yoga: AnyPack = {
  ...PACK_MANIFESTS.yoga, version: 9,
  theme: { accent: 'mint', mood: ['Calm', 'Mint', 'Mindful'] },
  avatarProps: ['yoga-mat', 'leaf', 'singing-bowl', 'cushion'],
  copy: {
    headlines: [['Slow breath.', 'Calm mind.'], ['Stretch gently.', 'Stand tall.'], ['One pose at a time.', 'Move with care.']],
    roadmapTitle: 'A month of mindful movement awaits.', monthTheme: 'mindful movement',
  },
  sessionTemplates: [...[
    template({ id: 'yo-breathing', title: 'Breathing and awareness', objective: 'Notice the breath and move gently with it.', ageBands: A, equipment: [...MAT, 'a soft toy for each child'],
      stages: [stage('warmup', 'Wake up the body', 1, 'March on the spot, roll the shoulders and circle the wrists and ankles.'),
        stage('main', 'Balloon breathing', 3, 'Sit tall, hands on the tummy; breathe in through the nose and feel the balloon grow, breathe out slowly. Five times.', 'Then lie down with the soft toy on the tummy and watch it rise and settle.', 'Coach keeps the breathing natural and relaxed, never held.'),
        stage('explore', 'Breath and movement', 2, 'Raise the arms while breathing in, lower them while breathing out, at each child\'s own pace.'),
        stage('close', 'Rest and relax', 1, 'Lie down quietly for one minute; each child shares one word for how they feel.')],
      materials: ['yoga mat', 'a soft toy for each child'], observe: ['breath awareness', 'focus', 'calmness'] }),
    template({ id: 'yo-animal-poses', title: 'Animal poses', objective: 'Try simple animal-shaped poses and hold them briefly.', ageBands: ['3-5', '6-8', '9-12'], equipment: [...MAT, 'animal picture cards'],
      stages: [stage('warmup', 'Animal walk warm-up', 1, 'Walk like a cat, make slow frog squats and stretch like a tall giraffe.'),
        stage('main', 'Pose and hold', 3, 'Cat (Marjaryasana): on hands and knees, round the back. Cow (Bitilasana): let the tummy sink, look ahead.', 'Low cobra (Bhujangasana): lie on the tummy, elbows bent and close, lift only the chest a little, hips on the mat, look ahead, not up. Butterfly (Baddha Konasana): sit, soles together.', 'Three easy breaths each; one or two for ages 3 to 5.', 'Coach shows each pose first and checks every child is comfortable.'),
        stage('explore', 'Guess the animal', 2, 'A child makes an animal pose; the group guesses it.'),
        stage('close', 'Sleepy animal rest', 1, 'Curl up in child\'s pose, then lie still and breathe gently.')],
      materials: ['yoga mat', 'animal picture cards'], observe: ['body control', 'listening to instructions', 'enjoyment'] }),
    template({ id: 'yo-balance', title: 'Tree and mountain', objective: 'Stand steady in simple standing poses.', ageBands: OLDER, equipment: [...MAT, 'a wall or sturdy chair for support'],
      stages: [stage('warmup', 'Gentle warm-up', 1, 'Light marching, arm swings and side bends.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Standing poses', 3, 'Mountain (Tadasana), then tree (Vrikshasana) with the foot on the ankle or calf, never on the knee.', 'Children may hold a wall or chair for support.'),
        stage('explore', 'Forest of trees', 2, 'Children stand in a circle as a forest and sway gently like trees in the wind.'),
        stage('close', 'Quiet rest', 1, 'Lie down, close the eyes if comfortable, and listen to calm breathing.')],
      materials: ['yoga mat', 'a wall or sturdy chair for support'], observe: ['balance', 'focus', 'body control'] }),
    template({ id: 'yo-sun-flow', title: 'Gentle sun flow', objective: 'Link a few simple poses into a slow, easy sequence.', ageBands: ['9-12', '13+'], equipment: MAT,
      stages: [stage('warmup', 'Joint warm-up', 1, 'Slow looks left and right, shoulder circles, wrist and ankle circles.'),
        stage('main', 'Learn the flow', 3, 'Stand tall. Arms up, breathing in. Fold with bent knees, breathing out. Hands down, step back to hands and knees.', 'Lie down; low cobra with bent elbows, looking ahead. Sit back into child\'s pose. Breathe as you need to at any time.', 'Coach counts slowly and reminds children to move only as far as is comfortable.'),
        stage('explore', 'Flow together', 2, 'From child\'s pose come to hands and knees, step the feet in, and roll up slowly to standing with knees bent. Then start again. Twice in all, following the coach.'),
        stage('close', 'Relaxation', 1, 'Lie still for one to two minutes with soft music or silence.')],
      materials: ['yoga mat'], observe: ['coordination', 'breath awareness', 'body control'] }),
    template({ id: 'yo-calm-focus', title: 'Calm and focus', objective: 'Practise short, quiet attention games.', ageBands: A, equipment: [...MAT, 'a small bell'],
      stages: [stage('warmup', 'Shake it out', 1, 'Shake the hands, then the arms, then the legs, then stand very still.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Listening game', 3, 'Ring a bell; children listen until the sound fades and raise a hand.', 'Short, gentle attention practice with eyes open or closed.'),
        stage('explore', 'Five senses', 2, 'Name one thing they can see, hear and feel right now.'),
        stage('close', 'Thank-you rest', 1, 'Lie down; think of one thing that made them smile today.')],
      materials: ['yoga mat', 'a small bell'], observe: ['focus', 'calmness', 'listening to instructions'] }),
    template({ id: 'yo-partner', title: 'Partner poses', objective: 'Move kindly with a partner in simple shared poses.', ageBands: OLDER, equipment: MAT,
      stages: [stage('warmup', 'Mirror warm-up', 1, 'Partners copy each other\'s slow stretches.'),
        stage('main', 'Shared poses', 3, 'Seated back-to-back breathing, then each child turns slowly to the same side with hands on their own knees. Three breaths, then the other side.', 'Coach reminds partners never to pull or push each other.'),
        stage('explore', 'Make a shape together', 2, 'Pairs choose from three shapes: back-to-back sitting, two mountains side by side with palms touching, or two seated butterflies.', 'Both keep their feet or seat on the floor. Nobody lifts, leans on or climbs on a friend.'),
        stage('close', 'Rest and share', 1, 'Lie down and relax; each pair says one kind thing about working together.')],
      materials: ['yoga mat'], observe: ['cooperation', 'body control', 'enjoyment'] }),
    template({ id: 'yo-bring-together', title: 'My calm routine', objective: 'Put favourite poses and breathing into a short personal routine.', ageBands: A, equipment: [...MAT, 'pose picture cards'],
      stages: [stage('warmup', 'Recap warm-up', 1, 'Animal walks and joint circles.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Choose and practise', 3, 'Ages 6 and up pick one breathing game and three poses and link them. Ages 3 to 5 pick two picture cards and the group does them one after the other.'),
        stage('explore', 'Show the routine', 2, 'Children show their routine to the group if they wish.'),
        stage('close', 'Long relaxation', 1, 'Two minutes of quiet rest, then a slow stretch to wake up.')],
      materials: ['yoga mat', 'pose picture cards'], observe: ['confidence', 'breath awareness', 'focus'] }),
  ].map(t => careLesson(t, { ...BASE, ...CARE[t.id] })), ...LESSONS].map(askMeal),
  activities: [...[
    activity('yo-a-mindful', 'Mindful movement', 5, 'Move slowly while noticing the breath.', ['A mat for each child with space around it.'], ['Coach calls a slow movement (reach up, bend down, turn).', 'Children move while breathing in and out gently.'], 'Do the movements sitting down.', 'Add a short balance in mountain pose between movements.', A, MAT, true),
    activity('yo-a-balloon', 'Balloon breath', 5, 'Gentle tummy breathing.', ['Children sit or lie on mats.'], ['Hands on tummy; breathe in to fill the balloon, breathe out to let it float down.', 'Repeat five times; breathing stays natural, never held.'], 'Lie down with a soft toy on the tummy to watch it rise.', 'Breathe out a little longer than breathing in.', A, [...MAT, 'a soft toy for each child'], true),
    activity('yo-a-flower', 'Flower and candle breath', 3, 'Calm breathing with a simple picture.', ['Children sit comfortably.'], ['Breathe in through the nose as if smelling a flower.', 'Breathe out through the mouth as if gently blowing a pretend candle.'], 'Use a real flower or picture.', 'Breathe out so slowly that the pretend flame would only flicker.', A, MAT, true),
    activity('yo-a-animal-cards', 'Animal pose cards', 10, 'Try and hold simple poses.', ['Picture cards of easy animal poses.'], ['A child picks a card; everyone makes the pose for three easy breaths, one or two for ages 3 to 5.'], 'Coach shows the pose with each card.', 'Hold the pose for five breaths.', A, ['yoga mat', 'animal picture cards'], true),
    activity('yo-a-tree', 'Tree in the wind', 5, 'Standing balance.', ['Mats near a wall for support.'], ['Stand in tree pose with the foot on the ankle.', 'Sway the arms like branches, then stand still.'], 'Keep the toes on the floor and a hand on the wall.', 'Lift the foot to the calf, never the knee, and hold for five breaths.', OLDER, ['yoga mat', 'a wall for support'], true),
    activity('yo-a-statue', 'Yoga statues', 5, 'Listen and freeze in a pose.', ['Clear floor space.'], ['Children walk slowly around the room.', 'On the bell, they freeze in a pose the coach names.'], 'Freeze in any shape they like.', 'Hold the frozen pose for five slow counts.', A, ['open floor space', 'a small bell'], true),
    activity('yo-a-bell', 'Listen to the bell', 3, 'Short attention practice.', ['Children sit on mats.'], ['Ring a bell once; children listen until they can no longer hear it, then raise a hand.'], 'Keep the eyes open and watch the bell.', 'Name one other sound they heard while listening.', A, ['yoga mat', 'a small bell'], true),
    activity('yo-a-mirror', 'Mirror stretch', 5, 'Copy slow movements with care.', ['Children in pairs facing each other.'], ['The leader raises the arms while breathing in and lowers them while breathing out; the partner follows half a breath later.', 'Swap leaders.'], 'Coach leads for the whole group.', 'Add a gentle twist or side bend.', A, ['yoga mat', 'open floor space'], true),
    activity('yo-a-boat', 'Row the boat', 5, 'Gentle core work and teamwork.', ['Partners sit facing each other, legs out.'], ['Hands on their own knees, partners lean forward and back slowly in time, like rowing. Nobody pulls.'], 'Row on their own with arms only.', 'Sing a slow rowing rhythm while moving.', OLDER, MAT, true),
    activity('yo-a-story', 'Yoga story walk', 10, 'Link poses through a story.', ['Coach plans a short story using five poses.'], ['Tell the story; children make the pose for each animal or object in it.'], 'Use three poses only.', 'Children add the next part of the story and its pose.', A, MAT, true),
    activity('yo-a-body-scan', 'Body scan rest', 5, 'Relax each part of the body.', ['Children lie on mats.'], ['Coach names the toes, legs, tummy, arms and face; children relax each part in turn.'], 'Name only three body parts.', 'Children notice and share one part that felt the most relaxed.', A, MAT, true),
    activity('yo-a-sun-flow', 'Slow sun flow', 10, 'Move through a gentle sequence.', ['Mats in rows with space between.'], ['Stand tall, arms up, fold with bent knees, step back to hands and knees.', 'Lie down for a low cobra with bent elbows, then sit back into child\'s pose.', 'To repeat, come to hands and knees, step the feet in and roll up slowly with knees bent. Twice in all.'], 'Do only the first three poses.', 'Match each move to one breath.', ['9-12', '13+'], MAT, true),
  ].map(a => careActivity(a, { ...BASE, ...CARE[a.id] })), ...GAMES],
  roadmaps: [
    { id: 'yo-month-1', title: 'Mindful foundations', ageBands: OLDER, weeks: [
      { theme: 'Breath and body awareness', templateIds: ['yo-breathing', 'yo-calm-focus'] },
      { theme: 'Animal and seated poses', templateIds: ['yo-animal-poses', 'yo-seated-shapes'] },
      { theme: 'Balance and standing tall', templateIds: ['yo-balance', 'yo-breathing'] },
      { theme: 'My calm routine', templateIds: ['yo-bring-together'] }] },
    { id: 'yo-month-2', title: 'Movement and friendship', ageBands: OLDER, weeks: [
      { theme: 'Move in every direction', templateIds: ['yo-seated-shapes', 'yo-animal-poses'] },
      { theme: 'Moving with a partner', templateIds: ['yo-partner'] },
      { theme: 'Calm and focus', templateIds: ['yo-calm-focus'] },
      { theme: 'Bring it all together', templateIds: ['yo-bring-together'] }] },
    { id: 'yo-month-3-5', title: 'Little yogis month', ageBands: ['3-5'], weeks: [
      { theme: 'Animal play', templateIds: ['yo-animal-poses'] }, { theme: 'Easy breaths', templateIds: ['yo-breathing', 'yo-seated-shapes'] },
      { theme: 'Weather and feelings', templateIds: ['yo-feelings'] }, { theme: 'Calm games', templateIds: ['yo-calm-focus', 'yo-bring-together'] }] },
    { id: 'yo-month-9-12', title: 'Strong and calm month', ageBands: ['9-12', '13+'], weeks: [
      { theme: 'Tall and seated', templateIds: ['yo-seated-shapes', 'yo-balance'] }, { theme: 'Stand wide and strong', templateIds: ['yo-strong-steady'] },
      { theme: 'A gentle flow', templateIds: ['yo-sun-flow'] }, { theme: 'My own practice', templateIds: ['yo-bring-together', 'yo-feelings'] }] },
  ],
  observationDimensions: ['breath awareness', 'balance', 'body control', 'focus', 'calmness', 'listening to instructions'],
  faqDefaults: { learn: 'Simple poses, calm breathing and quiet attention games, at each child\'s own pace under supervision.', bring: 'Comfortable clothes, a water bottle and a yoga mat if they have one.' },
  opportunities: {
    weekend: ['Weekend family yoga session', 'Parent-child calm breathing session'], oneToOne: 'Individual gentle yoga session',
    short: ['Two-week holiday yoga camp', 'Four-week mindful movement programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer yoga camp' }, { months: [6], idea: 'Yoga day celebration session' }],
    advanced: 'Next-step flow and balance programme', onlineAllowed: false, complementary: ['Gymnastics', 'Dance and rhythm'],
  },
  // Mats are never taken for granted here: what a child's safety depends on waits until the coach has named it.
  basicKit: ['a small bell', 'animal picture cards', 'pose picture cards', 'a soft toy for each child'],
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'A yoga mat or a thick towel', 'Come with a light stomach'], howClassesRun: 'Every class starts with a gentle warm-up, practises simple poses and breathing under supervision, and ends with quiet relaxation.' },
  feedbackWords: feedback('yo', [
    ['breath awareness', 'Breathes easily while moving', 'Notices the tummy rise and settle', 'Slows the breath out', 'Next: match one movement to one breath'],
    ['balance', 'Presses the feet into the mat', 'Looks at one spot', 'Uses a wall wisely', 'Next: stay for one more breath'],
    ['body control', 'Moves slowly between shapes', 'Stops where it feels comfortable', 'Keeps a long back', 'Next: soften the shoulders'],
    ['focus', 'Listens until the bell fades', 'Returns to the breath', 'Watches before trying', 'Next: keep the eyes soft'],
    ['calmness', 'Rests quietly at the end', 'Chooses a calm shape', 'Uses gentle hands and voice', 'Next: try the same calm breath at home'],
    ['listening to instructions', 'Waits for the next shape', 'Follows two steps in order', 'Remembers to rest when needed', 'Next: lead one shape for the group'],
  ]),
  parentQuestions: lines('yo-q', [
    ['Is my child flexible enough?', 'Flexibility is not needed. Each child moves only as far as feels comfortable, and shapes can be done with a wall, a chair or a blanket.'],
    ['Do you teach headstands?', 'No. This course has no headstands, no shoulder stands and no strong back bends.'],
    ['Do children hold their breath?', 'No. Breathing stays easy and natural. We only notice it and sometimes breathe out slowly.'],
    ['Can they eat before class?', 'A light snack an hour before is fine. After a full meal, wait two to three hours.'],
    ['Can yoga treat a health problem?', 'Yoga class is not medical care. Follow your doctor\'s advice and tell the coach about any condition or recent injury.'],
    ['Is it religious?', 'The class uses movement, breathing and quiet attention. If a word or a song does not suit your family, please tell the coach.'],
  ]),
  tips: tipLines('yo-t', [
    ['Show, then join in', 'Demonstrate once, then do the pose with the children at their height.', 'first steady'],
    ['Never press a child deeper', 'Use words, a cushion or a folded blanket. Hands-on pushing can hurt.', 'new first steady'],
    ['Let rest be a choice', 'Eyes open, sitting or lying: all are fine. Quiet is enough.', 'first steady'],
    ['Choose a quiet hour', 'Two hours after a meal suits most bodies, and a room with little noise helps.', 'new'],
    ['Ask about sore knees or backs', 'Ask each parent privately before the first class. It tells you which poses to leave out.', 'new first'],
    ['Keep one calm ending', 'The same rest at the end of each class saves planning and suits all your groups.', 'growing'],
    ['Leave time to air the room', 'Ten minutes between groups for open windows and clean mats.', 'growing'],
  ]),
  homeTasks: homeLines('yo-home', [
    ['3-5 6-8 9-12 13+', 'breath awareness, calmness', 'Put a hand on your tummy and feel five easy breaths.'],
    ['3-5 6-8 9-12 13+', 'body control', 'Stand tall like a mountain while someone counts to ten.'],
    ['3-5 6-8 9-12 13+', 'balance, focus', 'Walk slowly along a floor line, arms out if you like.'],
    ['3-5 6-8', 'listening to instructions, focus', 'Sit still and name three sounds you hear.'],
    ['3-5 6-8', 'calmness', 'Lie down and rest with a soft toy on your tummy.'],
    ['3-5', 'body control', 'Stretch up like a giraffe, then curl up small like a mouse.'],
    ['6-8 9-12 13+', 'breath awareness, body control', 'Breathe in as your arms go up, out as they come down.'],
    ['6-8 9-12 13+', 'balance', 'Rise slowly onto tiptoe near a wall, five times.'],
    ['6-8 9-12 13+', 'listening to instructions', 'Ask someone to say three slow arm moves and follow them.'],
    ['9-12 13+', 'calmness, focus', 'Sit quietly for two minutes before homework.'],
  ]),
  growthIdeas: lines('yo-g', [
    ['Family calm evening', 'A forty-minute session of seated shapes, breathing and rest for parents and children.'],
    ['Exam-time stretch break', 'A short class for ages 9 and up with neck, shoulder and breathing breaks to use while studying.'],
    ['Little yogis story class', 'A thirty-minute animal story class for ages 3 to 5.'],
    ['School morning stretch', 'Offer a nearby school ten quiet minutes before lessons, once a week.'],
  ]),
  review: REVIEW,
};
