// Yoga pack v1 (physical). AI-drafted 14 Dec 2026, not separately approved. Child-safe: warm-up first, simple poses held
// briefly, natural breathing only (no breath-holding), no inversions or forced stretching, relaxation at the end, every
// activity coach-supervised with an age band and equipment. No medical or therapy claims; children are never compared.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const OLDER = ['6-8', '9-12'] as ('6-8' | '9-12')[];
const MAT = ['yoga mat', 'open floor space'];

export const yoga: AnyPack = {
  ...PACK_MANIFESTS.yoga, version: 2,
  theme: { accent: 'mint', mood: ['Calm', 'Mint', 'Mindful'] },
  avatarProps: ['yoga-mat', 'leaf', 'singing-bowl', 'cushion'],
  copy: {
    headlines: [['Slow breath.', 'Calm mind.'], ['Stretch gently.', 'Stand tall.'], ['One pose at a time.', 'Move with care.']],
    roadmapTitle: 'A month of mindful movement awaits.', monthTheme: 'mindful movement',
  },
  sessionTemplates: [
    template({ id: 'yo-breathing', title: 'Breathing and awareness', objective: 'Notice the breath and move gently with it.', ageBands: A, equipment: [...MAT, 'a soft toy for each child'],
      stages: [stage('warmup', 'Wake up the body', 1, 'March on the spot, roll the shoulders and circle the wrists and ankles.'),
        stage('main', 'Balloon breathing', 3, 'Sit tall; hands on the tummy; breathe in through the nose and feel the balloon grow, breathe out slowly.', 'Coach keeps the breathing natural and relaxed, never held.'),
        stage('explore', 'Breath and movement', 2, 'Raise the arms while breathing in, lower them while breathing out, at each child\'s own pace.'),
        stage('close', 'Rest and relax', 1, 'Lie down quietly for one minute; each child shares one word for how they feel.')],
      materials: ['yoga mat', 'a soft toy for each child'], observe: ['breath awareness', 'focus', 'calmness'] }),
    template({ id: 'yo-animal-poses', title: 'Animal poses', objective: 'Try simple animal-shaped poses and hold them briefly.', ageBands: A, equipment: [...MAT, 'animal picture cards'],
      stages: [stage('warmup', 'Animal walk warm-up', 1, 'Walk like a cat, hop like a frog and stretch like a tall giraffe.'),
        stage('main', 'Pose and hold', 3, 'Cat, cow, cobra and butterfly poses, each held for three slow breaths.', 'Coach shows each pose first and checks every child is comfortable.'),
        stage('explore', 'Guess the animal', 2, 'A child makes an animal pose; the group guesses it.'),
        stage('close', 'Sleepy animal rest', 1, 'Curl up in child\'s pose, then lie still and breathe gently.')],
      materials: ['yoga mat', 'animal picture cards'], observe: ['body control', 'listening to instructions', 'enjoyment'] }),
    template({ id: 'yo-balance', title: 'Tree and mountain', objective: 'Stand steady in simple standing poses.', ageBands: OLDER, equipment: [...MAT, 'a wall or sturdy chair for support'],
      stages: [stage('warmup', 'Gentle warm-up', 1, 'Light marching, arm swings and side bends.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Standing poses', 3, 'Mountain pose, then tree pose with the foot on the ankle or calf, never on the knee.', 'Children may hold a wall or chair for support.'),
        stage('explore', 'Forest of trees', 2, 'Children stand in a circle as a forest and sway gently like trees in the wind.'),
        stage('close', 'Quiet rest', 1, 'Lie down, close the eyes if comfortable, and listen to calm breathing.')],
      materials: ['yoga mat', 'a wall or sturdy chair for support'], observe: ['balance', 'focus', 'body control'] }),
    template({ id: 'yo-sun-flow', title: 'Gentle sun flow', objective: 'Link a few simple poses into a slow, easy sequence.', ageBands: ['9-12'], equipment: MAT,
      stages: [stage('warmup', 'Joint warm-up', 1, 'Neck turns, shoulder rolls, wrist and ankle circles.'),
        stage('main', 'Learn the flow', 3, 'Mountain, arms up, forward fold with bent knees, table-top, cobra, child\'s pose.', 'Coach counts slowly and reminds children to move only as far as is comfortable.'),
        stage('explore', 'Flow together', 2, 'The group moves through the flow twice, slowly, following the coach.'),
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
        stage('main', 'Shared poses', 3, 'Seated back-to-back breathing, then a gentle seated twist holding hands.', 'Coach reminds partners never to pull or push each other.'),
        stage('explore', 'Make a shape together', 2, 'Pairs invent a shape like a bridge or a boat and show the group.'),
        stage('close', 'Rest and share', 1, 'Lie down and relax; each pair says one kind thing about working together.')],
      materials: ['yoga mat'], observe: ['cooperation', 'body control', 'enjoyment'] }),
    template({ id: 'yo-bring-together', title: 'My calm routine', objective: 'Put favourite poses and breathing into a short personal routine.', ageBands: A, equipment: [...MAT, 'pose picture cards'],
      stages: [stage('warmup', 'Recap warm-up', 1, 'Animal walks and joint circles.', 'Coach stays close and watches every child throughout.'),
        stage('main', 'Choose and practise', 3, 'Each child picks one breathing game and three poses to link together.'),
        stage('explore', 'Show the routine', 2, 'Children show their routine to the group if they wish.'),
        stage('close', 'Long relaxation', 1, 'Two minutes of quiet rest, then a slow stretch to wake up.')],
      materials: ['yoga mat', 'pose picture cards'], observe: ['confidence', 'breath awareness', 'focus'] }),
  ],
  activities: [
    activity('yo-a-mindful', 'Mindful movement', 5, 'Move slowly while noticing the breath.', ['A mat for each child with space around it.'], ['Coach calls a slow movement (reach up, bend down, turn).', 'Children move while breathing in and out gently.'], 'Do the movements sitting down.', 'Add a short balance in mountain pose between movements.', A, MAT, true),
    activity('yo-a-balloon', 'Balloon breath', 5, 'Gentle tummy breathing.', ['Children sit or lie on mats.'], ['Hands on tummy; breathe in to fill the balloon, breathe out to let it float down.', 'Repeat five times; breathing stays natural, never held.'], 'Lie down with a soft toy on the tummy to watch it rise.', 'Breathe out a little longer than breathing in.', A, MAT, true),
    activity('yo-a-flower', 'Smell the flower, blow the candle', 3, 'Calm breathing with a simple picture.', ['Children sit comfortably.'], ['Breathe in through the nose as if smelling a flower.', 'Breathe out through the mouth as if gently blowing a candle.'], 'Use a real flower or picture.', 'Blow the candle so slowly it only flickers.', A, MAT, true),
    activity('yo-a-animal-cards', 'Animal pose cards', 10, 'Try and hold simple poses.', ['Picture cards of easy animal poses.'], ['A child picks a card; everyone makes the pose for three breaths.'], 'Coach shows the pose with each card.', 'Hold the pose for five breaths.', A, ['yoga mat', 'animal picture cards'], true),
    activity('yo-a-tree', 'Tree in the wind', 5, 'Standing balance.', ['Mats near a wall for support.'], ['Stand in tree pose with the foot on the ankle.', 'Sway the arms like branches, then stand still.'], 'Keep the toes on the floor and a hand on the wall.', 'Lift the foot to the calf, never the knee, and hold for five breaths.', OLDER, ['yoga mat', 'a wall for support'], true),
    activity('yo-a-statue', 'Yoga statues', 5, 'Listen and freeze in a pose.', ['Clear floor space.'], ['Children walk slowly around the room.', 'On the bell, they freeze in a pose the coach names.'], 'Freeze in any shape they like.', 'Hold the frozen pose for five slow counts.', A, ['open floor space', 'a small bell'], true),
    activity('yo-a-bell', 'Listen to the bell', 3, 'Short attention practice.', ['Children sit on mats.'], ['Ring a bell once; children listen until they can no longer hear it, then raise a hand.'], 'Keep the eyes open and watch the bell.', 'Name one other sound they heard while listening.', A, ['yoga mat', 'a small bell'], true),
    activity('yo-a-mirror', 'Mirror stretch', 5, 'Copy slow movements with care.', ['Children in pairs facing each other.'], ['One partner leads slow stretches; the other mirrors them.', 'Swap leaders.'], 'Coach leads for the whole group.', 'Add a gentle twist or side bend.', A, ['yoga mat', 'open floor space'], true),
    activity('yo-a-boat', 'Row the boat', 5, 'Gentle core work and teamwork.', ['Partners sit facing each other, legs out.'], ['Holding hands, partners lean forward and back slowly, like rowing.'], 'Row on their own with arms only.', 'Sing a slow rowing rhythm while moving.', OLDER, MAT, true),
    activity('yo-a-story', 'Yoga story walk', 10, 'Link poses through a story.', ['Coach plans a short story using five poses.'], ['Tell the story; children make the pose for each animal or object in it.'], 'Use three poses only.', 'Children add the next part of the story and its pose.', A, MAT, true),
    activity('yo-a-body-scan', 'Body scan rest', 5, 'Relax each part of the body.', ['Children lie on mats.'], ['Coach names the toes, legs, tummy, arms and face; children relax each part in turn.'], 'Name only three body parts.', 'Children notice and share one part that felt the most relaxed.', A, MAT, true),
    activity('yo-a-sun-flow', 'Slow sun flow', 10, 'Move through a gentle sequence.', ['Mats in rows with space between.'], ['Mountain, arms up, forward fold with soft knees, table-top, cobra, child\'s pose.', 'Repeat twice, slowly.'], 'Do only the first three poses.', 'Match each move to one breath.', ['9-12'], MAT, true),
  ],
  roadmaps: [
    { id: 'yo-month-1', title: 'Mindful foundations', ageBands: A, weeks: [
      { theme: 'Breath and body awareness', templateIds: ['yo-breathing', 'yo-calm-focus'] },
      { theme: 'Animal poses and play', templateIds: ['yo-animal-poses'] },
      { theme: 'Balance and standing tall', templateIds: ['yo-balance', 'yo-breathing'] },
      { theme: 'My calm routine', templateIds: ['yo-bring-together'] }] },
    { id: 'yo-month-2', title: 'Flow and friendship', ageBands: OLDER, weeks: [
      { theme: 'Learning a gentle flow', templateIds: ['yo-sun-flow', 'yo-animal-poses'] },
      { theme: 'Moving with a partner', templateIds: ['yo-partner'] },
      { theme: 'Calm and focus', templateIds: ['yo-calm-focus', 'yo-sun-flow'] },
      { theme: 'Bring it all together', templateIds: ['yo-bring-together'] }] },
  ],
  observationDimensions: ['breath awareness', 'balance', 'body control', 'focus', 'calmness', 'listening to instructions'],
  faqDefaults: { learn: 'Simple poses, calm breathing and quiet attention games, at each child\'s own pace under supervision.', bring: 'Comfortable clothes, a water bottle and a yoga mat if they have one.' },
  opportunities: {
    weekend: ['Weekend family yoga session', 'Parent-child calm breathing session'], oneToOne: 'Individual gentle yoga session',
    short: ['Two-week holiday yoga camp', 'Four-week mindful movement programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer yoga camp' }, { months: [6], idea: 'Yoga day celebration session' }],
    advanced: 'Next-step flow and balance programme', onlineAllowed: false, complementary: ['Gymnastics', 'Dance and rhythm'],
  },
  welcomeKit: { bring: ['Comfortable clothes', 'Water bottle', 'A yoga mat or a thick towel', 'Come with a light stomach'], howClassesRun: 'Every class starts with a gentle warm-up, practises simple poses and breathing under supervision, and ends with quiet relaxation.' },
  review: { reviewer: 'AI-drafted, safety rules applied; pending qualified-coach review', date: '2026-12-14', safetyChecked: true },
};
