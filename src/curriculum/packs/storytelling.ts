// Storytelling pack v1 (not physical). AI-drafted 14 Dec 2026, not separately approved. Original prompts only: folk-tale
// types in our own words, no known characters, books or films; no outcome promises.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';

const A = ['3-5', '6-8', '9-12'] as ('3-5' | '6-8' | '9-12')[];
const OLDER = ['6-8', '9-12', '13+'] as ('6-8' | '9-12' | '13+')[];

export const storytelling: AnyPack = {
  ...PACK_MANIFESTS.storytelling, version: 1,
  theme: { accent: 'lavender', mood: ['Imaginative', 'Lavender', 'Expressive'] },
  avatarProps: ['open-book', 'puppet', 'lantern', 'quill'],
  copy: {
    headlines: [['Once upon a time.', 'Your story begins.'], ['Small voices.', 'Big stories.'], ['Imagine it.', 'Tell it your way.']],
    roadmapTitle: 'A month of stories awaits.', monthTheme: 'stories',
  },
  sessionTemplates: [
    template({ id: 'st-character-expression', title: 'Character and expression', objective: 'Bring a character to life with voice, face and gesture.', ageBands: A,
      stages: [stage('warmup', 'Face warm-up', 1, 'Make a happy, a surprised and a grumpy face; stretch the mouth with silly sounds.'),
        stage('main', 'Meet a character', 3, 'Coach describes a clever crow who is very proud of a shiny button.', 'Children try the crow\'s voice, walk and face.'),
        stage('explore', 'Hot seat', 2, 'One child sits as the character; the group asks gentle questions and the child answers in character.'),
        stage('close', 'Share a moment', 1, 'Each child says one thing their character felt today.')],
      materials: ['character picture cards', 'a simple prop such as a scarf'], observe: ['expression', 'voice', 'confidence'] }),
    template({ id: 'st-story-shape', title: 'Beginning, middle and end', objective: 'Tell a short story with a clear beginning, middle and end.', ageBands: A,
      stages: [stage('warmup', 'Story words', 1, 'Children say "Once upon a time" in different voices.'),
        stage('main', 'Three boxes', 3, 'Draw three boxes on a sheet: who, what went wrong, how it ended.', 'Children fill each box with a picture or a few words.'),
        stage('explore', 'Tell it', 2, 'Children tell their story to a partner using the three boxes.'),
        stage('close', 'Listening circle', 1, 'Two or three children share; the group says one thing they liked.')],
      materials: ['story map sheets', 'crayons or pencils'], observe: ['story structure', 'imagination', 'listening'] }),
    template({ id: 'st-picture-prompts', title: 'Stories from pictures', objective: 'Build a story from a picture using who, where and what happens.', ageBands: A,
      stages: [stage('warmup', 'I spy', 1, 'Children spot five things in a picture card.'),
        stage('main', 'Picture to story', 3, 'Coach asks who is in the picture, where they are and what might happen next.', 'Children build a story together, one idea each.'),
        stage('explore', 'Swap pictures', 2, 'Small groups pick a new picture and tell their own story.'),
        stage('close', 'Story title', 1, 'Each group gives their story a title.')],
      materials: ['picture prompt cards'], observe: ['imagination', 'vocabulary', 'teamwork'] }),
    template({ id: 'st-puppet-theatre', title: 'Puppet theatre', objective: 'Retell a short story with simple home-made puppets.', ageBands: A,
      stages: [stage('warmup', 'Puppet hello', 1, 'Each child makes a sock or paper puppet say hello in a new voice.'),
        stage('main', 'Make and rehearse', 3, 'Make a simple paper puppet for one character.', 'Rehearse a short scene in pairs.'),
        stage('explore', 'Show time', 2, 'Pairs perform their scene behind a table.'),
        stage('close', 'Kind feedback', 1, 'Audience shares one thing they enjoyed.')],
      materials: ['paper', 'ice-cream sticks', 'glue', 'crayons'], observe: ['expression', 'teamwork', 'confidence'] }),
    template({ id: 'st-voice-pace', title: 'Voice, pace and pause', objective: 'Use loud, soft, fast, slow and a pause to make a story exciting.', ageBands: OLDER, levels: ['beginner', 'intermediate'],
      stages: [stage('warmup', 'Voice ladder', 1, 'Count from soft to loud and back; say one line fast, then slow.'),
        stage('main', 'Mark the story', 3, 'Children mark a short story paragraph the coach wrote: where to pause, where to go soft.'),
        stage('explore', 'Read it two ways', 2, 'Read the paragraph flat, then with the marks, and notice the difference.'),
        stage('close', 'One tip', 1, 'Each child shares one voice trick they want to use again.')],
      materials: ['printed short story paragraphs', 'pencils'], observe: ['voice', 'fluency', 'confidence'] }),
    template({ id: 'st-write-own', title: 'Write my own story', objective: 'Plan and write a short original story of a few sentences.', ageBands: OLDER, levels: ['beginner', 'intermediate'],
      stages: [stage('warmup', 'Idea jar', 1, 'Pull a character, a place and a problem from three jars.'),
        stage('main', 'Plan and write', 3, 'Plan with the three-box map, then write four to six sentences.', 'Coach helps with words when asked.'),
        stage('explore', 'Read aloud', 2, 'Read the story to a partner and add one detail the partner asks about.'),
        stage('close', 'Story shelf', 1, 'Stories go into a class folder; each child names their favourite line.')],
      materials: ['idea slips in three jars', 'notebooks', 'pencils'], observe: ['story structure', 'vocabulary', 'imagination'] }),
  ],
  activities: [
    activity('st-a-finish-story', 'Finish the story', 10, 'Invent an ending that fits the start of a story.', ['Prepare a story start, for example a clever crow finds a shiny key by a well.'], ['Coach tells the start and stops at the exciting part.', 'Each child suggests an ending and says why it fits.'], 'Offer two endings to choose from.', 'Add a twist before the ending.', A),
    activity('st-a-story-chain', 'Story chain', 10, 'Build a story together, one sentence each.', ['Children sit in a circle.'], ['Coach says the first sentence.', 'Each child adds one sentence that follows on.'], 'Children may add a single word.', 'Each sentence must use a word the coach gives.', A),
    activity('st-a-character-walk', 'Character walk', 5, 'Show a character through movement.', ['Character cards (a tired farmer, a curious monkey, a busy ant).'], ['Coach shows a card; children walk and talk like that character.'], 'Show the character with the face only.', 'Switch characters when the coach claps.', A),
    activity('st-a-sound-story', 'Sound effects story', 10, 'Add sounds to bring a story to life.', ['Plan a short story with rain, wind and footsteps.'], ['Coach tells the story; children make the sound at each cue.'], 'Coach points when to make a sound.', 'Children suggest new sounds for the story.', A),
    activity('st-a-feelings-voice', 'Same line, new feeling', 5, 'Change meaning through voice.', ['Pick one simple line, such as "Look what I found".'], ['Children say the line happy, scared, surprised and sleepy.'], 'Try only two feelings.', 'Partner guesses the feeling.', A),
    activity('st-a-story-bag', 'Story bag', 10, 'Use objects to spark a story.', ['Put three everyday objects in a bag.'], ['Children pull out the objects one by one and weave them into a story.'], 'Use one object.', 'Use the objects in a surprising way.', A, ['a cloth bag', 'three everyday objects']),
    activity('st-a-what-next', 'What happens next', 5, 'Predict events from clues.', ['Prepare a picture card that shows a moment in action.'], ['Children say what happened before and what happens next.'], 'Coach asks one question at a time.', 'Give two different possible next events.', A, ['picture prompt cards']),
    activity('st-a-hot-seat', 'Hot seat', 10, 'Answer questions in character.', ['One chair in front of the group.'], ['A child sits as a character from the class story; others ask gentle questions.'], 'Coach sits in the hot seat first.', 'Answer as two different characters.', OLDER),
    activity('st-a-six-word', 'Tiny stories', 10, 'Tell a whole story in very few words.', ['Show an example the coach wrote, such as "Lost kite. Found friend. Flew together."'], ['Children write or say a story in six words or fewer.'], 'Draw it, then say three words.', 'Write three tiny stories on one theme.', OLDER, ['paper', 'pencils']),
    activity('st-a-story-map', 'Story map', 15, 'Plan a story with pictures.', ['Story map sheets with three boxes.'], ['Children draw who, the problem and the ending in the three boxes.', 'They tell the story from their map.'], 'Fill one box together with the coach.', 'Add a fourth box for a surprise.', A, ['story map sheets', 'crayons']),
    activity('st-a-puppet-talk', 'Puppet chat', 10, 'Practise dialogue with a partner.', ['Two simple puppets per pair.'], ['Pairs make their puppets meet and have a short conversation about a problem.'], 'Coach gives the first line.', 'The puppets must solve the problem by the end.', A, ['paper puppets']),
    activity('st-a-folk-retell', 'Folk tale retell', 15, 'Retell a short folk-tale-style story in their own words.', ['Coach tells a short original story about a clever crow and a thirsty day.'], ['Children retell it in order, using their own words.', 'Group checks if any part was missed.'], 'Retell with picture cards in order.', 'Retell it from the crow\'s point of view.', A, ['picture cards']),
  ],
  roadmaps: [
    { id: 'st-month-1', title: 'Story adventures', ageBands: A, weeks: [
      { theme: 'Stories from pictures', templateIds: ['st-picture-prompts', 'st-story-shape'] },
      { theme: 'Characters come alive', templateIds: ['st-character-expression', 'st-voice-pace'] },
      { theme: 'Puppets and performance', templateIds: ['st-puppet-theatre', 'st-character-expression'] },
      { theme: 'My own story', templateIds: ['st-write-own', 'st-story-shape'] }] },
  ],
  observationDimensions: ['imagination', 'expression', 'story structure', 'vocabulary', 'listening', 'confidence'],
  faqDefaults: { learn: 'Telling stories with a beginning, middle and end, using voice and expression, and inventing characters, at each child\'s own pace.', bring: 'A notebook and pencil; story cards and puppet materials are provided in class.' },
  opportunities: {
    weekend: ['Story and puppet workshop', 'Parent-child story afternoon'], oneToOne: 'Individual storytelling and speaking session',
    short: ['Two-week holiday story camp', 'Four-week creative writing programme'],
    seasonal: [{ months: [4, 5], idea: 'Summer story and drama camp' }, { months: [10, 11], idea: 'Festival stories workshop' }],
    advanced: 'Intermediate drama and writing programme', onlineAllowed: true, complementary: ['Phonics and reading', 'Drawing and illustration'],
  },
  welcomeKit: { bring: ['Notebook', 'Pencil', 'Water bottle'], howClassesRun: 'Every class starts with a voice or story warm-up, explores one story idea together, gives each child a turn to tell, and ends with kind sharing.' },
  review: { reviewer: 'AI-drafted; pending subject-expert review', date: '2026-12-14', safetyChecked: true },
};
