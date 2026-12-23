// Tuition pack v1 (non-physical). AI-drafted 14 Dec 2026, not separately approved. Subject-neutral school support
// (homework, revision, concepts); no exam-score or rank promises, no named textbooks or schemes.
import type { AnyPack } from './manifests';
import { PACK_MANIFESTS } from './manifests';
import { activity, stage, template } from './build';
import { course, lesson, withVersions, type CourseExtras, MIDDLE, OLDER as SENIOR, SCHOOL } from './lesson';

const A = ['6-8', '9-12', '13+'] as ('6-8' | '9-12' | '13+')[];
const OLDER = ['9-12', '13+'] as ('9-12' | '13+')[];

const base: AnyPack = {
  ...PACK_MANIFESTS.tuition, version: 2,
  theme: { accent: 'sky', mood: ['Focused', 'Sky', 'Supportive'] },
  avatarProps: ['notebook', 'pencil', 'desk-lamp', 'books'],
  copy: {
    headlines: [['Ask questions.', 'Understand deeply.'], ['One concept at a time.', 'Learning with confidence.'], ['Steady practice.', 'Clear thinking.']],
    roadmapTitle: 'A month of steady learning awaits.', monthTheme: 'learning',
  },
  sessionTemplates: [...withVersions([
    template({ id: 'tu-revision', title: 'Subject revision', objective: 'Revisit a recent topic and find what is clear and what needs another look.', ageBands: A,
      stages: [stage('warmup', 'Quick recall', 1, 'Children write three things they remember about the topic without looking.'),
        stage('main', 'Revisit the key ideas', 3, 'Coach goes over the main ideas with short examples.', 'Children explain each idea back in their own words.'),
        stage('explore', 'Practice questions', 2, 'Try a small set of mixed questions, easy to harder.'),
        stage('close', 'Clear and unclear', 1, 'Each child notes one thing now clear and one thing to look at again.')],
      materials: ['notebook', 'pencil', 'practice questions'], observe: ['understanding', 'recall', 'confidence'] }),
    template({ id: 'tu-homework', title: 'Homework support', objective: 'Work through school homework independently, with help only where stuck.', ageBands: A,
      stages: [stage('warmup', 'Plan the work', 1, 'List today\'s homework and decide the order, hardest first.'),
        stage('main', 'Try first, then ask', 3, 'Children attempt each task on their own first.', 'Coach gives a hint or a worked example, not the answer.'),
        stage('explore', 'Check together', 2, 'Children check one answer with the coach and explain how they got it.'),
        stage('close', 'Pack and note', 1, 'Tick finished tasks and note anything to ask the school teacher.')],
      materials: ['school notebooks', 'pencil', 'eraser'], observe: ['independence', 'organisation', 'effort'] }),
    template({ id: 'tu-concept', title: 'New concept, step by step', objective: 'Understand one new idea through examples before practice.', ageBands: A,
      stages: [stage('warmup', 'What do we know?', 1, 'Children share what they already know that links to the new idea.'),
        stage('main', 'Explain with examples', 3, 'Coach explains the idea with everyday examples, a drawing or objects.', 'Work one example together, step by step.'),
        stage('explore', 'Your turn', 2, 'Children try two similar examples on their own.'),
        stage('close', 'Teach it back', 1, 'One child explains the idea to the group in one or two sentences.')],
      materials: ['notebook', 'pencil', 'everyday objects for examples'], observe: ['understanding', 'curiosity', 'explaining'] }),
    template({ id: 'tu-reading-notes', title: 'Read and make notes', objective: 'Read a short passage from a school subject and pick out key points.', ageBands: OLDER,
      stages: [stage('warmup', 'Predict', 1, 'Look at the heading and pictures; guess what the passage is about.'),
        stage('main', 'Read and underline', 3, 'Read the passage in short parts and underline key words.', 'Coach models how to turn key words into short notes.'),
        stage('explore', 'Mind map', 2, 'Turn the notes into a simple mind map with branches.'),
        stage('close', 'Three-point summary', 1, 'Each child says the three main points in their own words.')],
      materials: ['school textbook passage', 'notebook', 'colour pens'], observe: ['reading for meaning', 'organisation', 'recall'] }),
    template({ id: 'tu-mistakes', title: 'Learning from mistakes', objective: 'Look at corrected work calmly and fix the thinking behind errors.', ageBands: A,
      stages: [stage('warmup', 'Mistakes help us', 1, 'Coach shares a mistake they once made and what it taught them.'),
        stage('main', 'Sort the mistakes', 3, 'Children sort errors from recent work into slips, gaps and misreads.', 'Coach re-explains the ideas behind the gaps.'),
        stage('explore', 'Fix and try again', 2, 'Redo two questions and try one similar new one.'),
        stage('close', 'My reminder', 1, 'Each child writes one reminder to check next time.')],
      materials: ['corrected school work', 'notebook', 'pencil'], observe: ['self-checking', 'resilience', 'understanding'] }),
    template({ id: 'tu-test-prep', title: 'Calm test preparation', objective: 'Plan revision and practise answering in a calm, steady way.', ageBands: OLDER,
      stages: [stage('warmup', 'Topic list', 1, 'List the topics to revise and mark each as clear, unsure or not yet.'),
        stage('main', 'Plan and practise', 3, 'Make a simple revision plan for the week.', 'Practise a few questions with a gentle time limit.'),
        stage('explore', 'Answer check', 2, 'Read the question again, check units and steps, and fix one answer.'),
        stage('close', 'Calm breathing', 1, 'Three slow breaths and one thing to revise tomorrow.')],
      materials: ['notebook', 'a simple timer', 'practice questions'], observe: ['organisation', 'confidence', 'self-checking'] }),
  ], {
    'tu-revision': ['Recall one idea with a drawing.', 'Write a question on each idea and answer it a day later.'],
    'tu-homework': ['Do the first task together, then the next alone.', 'Finish and check everything before asking.'],
    'tu-concept': ['Use objects and one example.', 'Find an example where the idea does not fit.'],
    'tu-reading-notes': ['Read one paragraph and pick two key words.', 'Make notes for a full page in ten lines.'],
    'tu-mistakes': ['Fix one mistake together.', 'Write a new question that tests the same idea.'],
    'tu-test-prep': ['Plan only for tomorrow.', 'Mix questions from three topics.'],
  }),
    lesson('tu-fair-test', 'Science: a fair test', 'Ask a question, change one thing, measure and explain.', SCHOOL, {
      warm: ['Predict', 'Hold a flat and a crumpled sheet of paper. Which lands first, and why do you think so?'],
      main: ['Change one thing', 'Question: does the shape of a paper change how fast it falls?', 'Change only the shape. Keep the paper, the height and the way you let go the same.', 'Drop each one three times and write what you see.'],
      practise: ['Say what it means', 'Write: "I changed … I kept … I saw … I think this is because …" Air pushes more on the wide, flat sheet.'],
      close: ['Next question', 'Say one thing you would test next.'],
      easier: 'The coach records while the child tests.', harder: 'Time the falls and work out the average.',
    }, ['two equal sheets of paper', 'notebook', 'a watch'], ['understanding', 'organisation']),
    lesson('tu-living-around', 'EVS: life around us', 'Look closely at living things nearby and sort what you find.', MIDDLE, {
      warm: ['Alive or not?', 'Name a stone, a seed, a cloud and a cat. Which are living? How can you tell?'],
      main: ['Ten-minute look', 'With the coach, look at one tree, pot or garden patch. Do not pull or touch insects.', 'Draw three living things and one sign of an animal, such as a web or a bitten leaf.', 'Ask what each one needs: food, water, air, a place to live.'],
      practise: ['Who needs whom?', 'Draw arrows from food to eater: leaf to caterpillar, caterpillar to bird.'],
      close: ['If one goes missing', 'Cover one picture. What could happen to the others?'],
      easier: 'Look at one plant and name its parts.', harder: 'Watch the same patch for a week and note what changes.',
    }, ['notebook', 'pencil and colours', 'a plant or a garden patch'], ['understanding', 'effort']),
    lesson('tu-maps-time', 'Social studies: places and times', 'Read a simple map and put events on a time line.', SCHOOL, {
      warm: ['Where is north?', 'Find where the sun rises from your window. Face east: north is on your left.'],
      main: ['Read the map', 'Find the title, the key, the scale and the north arrow on a map in the school atlas.', 'Give directions between two places using north, south, east and west.', 'Draw a time line of your own life with five marks, evenly spaced.'],
      practise: ['Place and time together', 'Take one event from the school chapter. Mark where it happened and when.'],
      close: ['Three questions', 'Answer: Where? When? What changed because of it?'],
      easier: 'Draw a map of the room with a key.', harder: 'Compare an old and a new map of the same place.',
    }, ['school atlas or textbook map', 'ruler', 'notebook'], ['understanding', 'organisation'], ['beginner', 'intermediate']),
    lesson('tu-long-answer', 'Write a full answer', 'Plan and write an answer that covers every part of the question.', SENIOR, {
      warm: ['Command words', 'What is the difference between list, describe, explain and compare?'],
      main: ['Take the question apart', 'Underline the command word and the topic. Count how many parts it asks for.', 'Write three key points in a small box before you begin.', 'One point, one reason, one example. Then start a new line.'],
      practise: ['Swap the pen', 'Use a pencil to tick each part of the question in your own answer. What is missing?'],
      close: ['Cut a line', 'Find one sentence that says nothing new and take it out.'],
      easier: 'Fill in a frame: "One reason is … because …"', harder: 'Plan three answers in ten minutes without writing them in full.',
    }, ['questions from the school book', 'notebook', 'pencil'], ['organisation', 'understanding', 'independence'], ['intermediate']),
  ],
  activities: [
    activity('tu-a-concept', 'Concept challenge', 10, 'Explain an idea in more than one way.', ['Pick one idea from the current school topic.'], ['Say the idea in one or two sentences without the book.', 'Draw it, with arrows or labels.', 'Find it in daily life: evaporation is the wet floor that dries.'], 'Explain it in words and one drawing only.', 'Make up a question about the idea for a partner to answer.', A),
    activity('tu-a-recall', 'Brain dump', 5, 'Recall what they remember about a topic.', ['A blank page each.'], ['Set a short time; children write everything they remember about the topic.', 'Compare with the notes and add what was missed.'], 'Draw and label instead of writing.', 'Group the points under headings.', A),
    activity('tu-a-teach-back', 'Be the teacher', 10, 'Explain a topic to someone else.', ['A small whiteboard or paper.'], ['A child teaches one small idea to the coach or a partner for two minutes.', 'The listener asks one question.'], 'Teach with a picture or objects.', 'Answer two follow-up questions.', A),
    activity('tu-a-question-dice', 'Question dice', 10, 'Ask different kinds of questions about a topic.', ['A dice and a list: what, why, how, where, when, what if.'], ['Roll the dice and ask that kind of question about the topic.', 'The group tries to answer it.'], 'Use only what, where and when.', 'Answer each question with a reason.', A, ['a dice']),
    activity('tu-a-flashcards', 'Flashcard round', 5, 'Practise key words and facts.', ['Cards with a term on one side and its meaning on the other.'], ['Read the term and say its meaning before you turn the card.', 'Make two piles: known and not yet.', 'Go through the "not yet" pile twice, then mix all the cards.'], 'Use five cards.', 'Make new cards for the next topic.', A, ['index cards']),
    activity('tu-a-mind-map', 'Mind map sprint', 10, 'Connect ideas within a topic.', ['Paper and colour pens.'], ['Write the topic in the middle and draw four thick branches.', 'Put one main idea on each branch, in one or two words.', 'Add thin branches for facts and examples. Cover it and say it from memory.'], 'Start with a mind map half filled in.', 'Link two branches with a reason why they connect.', OLDER, ['colour pens']),
    activity('tu-a-error-spot', 'Spot the error', 5, 'Find and fix a mistake in a worked answer.', ['A worked answer with one deliberate mistake.'], ['Work through the answer line by line and tick what is right.', 'Stop at the first line that does not follow. Say what went wrong.', 'Write that line correctly and finish the answer.'], 'Tell them which line has the mistake.', 'Hide two mistakes.', A),
    activity('tu-a-real-life', 'Where do we see it?', 5, 'Link a school topic to everyday life.', ['Choose a topic, for example plants, money or the water cycle.'], ['Name the topic and think of your home, the street and the kitchen.', 'List five places where you can see it.', 'Choose one and explain how it works there.'], 'Coach gives one example to start.', 'Explain one example in detail.', A),
    activity('tu-a-true-false', 'True or false', 5, 'Check understanding quickly.', ['A list of short statements about the topic.'], ['Listen to the statement and decide without looking at others.', 'Show it: raise a hand for true, keep it down for false.', 'One child gives the reason. Change your answer if the reason persuades you.'], 'Use very short statements.', 'Turn a false statement into a true one.', A),
    activity('tu-a-summary', 'One-line summary', 5, 'Find the main idea of a passage.', ['A short passage from the school subject.'], ['Read the passage once for the story and once for the point.', 'Cover it and say what it was about in ten seconds.', 'Write that as one sentence, then check that nothing important is missing.'], 'Choose the best summary from three options.', 'Write the summary in fewer than fifteen words.', OLDER),
    activity('tu-a-plan', 'Plan my week', 10, 'Organise homework and revision time.', ['A simple weekly grid.'], ['Fill in what is fixed: school, meals, play, sleep.', 'Find three free half hours and give each one subject.', 'Leave one empty for things that go wrong. Look at the plan on Sunday.'], 'Plan just two days.', 'Add a small check-in at the end of the week.', OLDER),
    activity('tu-a-word-wall', 'Word wall', 5, 'Build subject vocabulary.', ['Sticky notes or slips of paper.'], ['Pick three words from the topic that were new.', 'Write each with a short meaning in your own words and a tiny drawing.', 'Stick them up. Before the next class, cover the meanings and say them.'], 'Add a picture instead of a meaning.', 'Use each word in a sentence.', A, ['sticky notes']),
    activity('tu-a-kitchen-science', 'Float or sink', 10, 'Predict, test and explain.', ['A bowl of water, a spoon, a leaf, a coin, a lemon and a ball of clay. The coach stays beside the water.'], ['Guess first and make two groups.', 'Test one at a time.', 'Make the clay float by changing its shape. What did you change?'], 'Test three things.', 'Add salt to the water and test the lemon again.', MIDDLE, ['a bowl of water', 'small household things'], true),
    activity('tu-a-label', 'Label from memory', 10, 'Remember a diagram.', ['A diagram from the school book.'], ['Study it for two minutes. Shut the book and draw it.', 'Add every label you remember.', 'Open the book and add the rest in another colour.'], 'Label a drawing that is ready.', 'Explain what each part does.', SCHOOL),
    activity('tu-a-time-line', 'Human time line', 10, 'Put events in order.', ['Six event cards from the chapter.'], ['Lay the cards in order on the floor.', 'Say one link: "This happened, so that happened."', 'Turn two cards over and remember them.'], 'Use three cards.', 'Leave gaps that show how many years passed.', SCHOOL),
    activity('tu-a-five-why', 'Ask why again', 5, 'Go deeper than the first answer.', ['A fact from today’s topic.'], ['Say the fact: "Leaves are green."', 'Ask why. Answer. Ask why again, up to four times.', 'Look up the first answer nobody knew.'], 'Ask why twice.', 'Write the chain as a short paragraph.', SCHOOL),
    activity('tu-a-focus-block', 'Quiet block', 15, 'Work without breaks, then rest.', ['A clear table, one task and a watch.'], ['Write the task in one line.', 'Work quietly for ten minutes. Note any stray thought on a slip and go on.', 'Rest for three minutes: stand, stretch, drink water.', 'Say how far you got.'], 'Work for five minutes.', 'Do two blocks with a different subject in each.', SCHOOL),
    activity('tu-a-compare', 'Same and different', 10, 'Compare two ideas.', ['Two ideas from one chapter, such as root and stem.'], ['Draw two circles that overlap.', 'Write what is shared in the middle and what is different on the sides.', 'Turn it into two sentences with "both" and "but".'], 'Sort ready statements into the circles.', 'Compare three ideas in a table.', SCHOOL),
    activity('tu-a-units', 'Does it make sense?', 5, 'Check answers against real life.', ['Five answers, some of them impossible, such as "The door is 200 metres tall."'], ['Say which ones cannot be right, and why.', 'Mend each with a sensible number or unit.'], 'Use only lengths.', 'Make three tricky ones for someone else.', SCHOOL),
    activity('tu-a-pack', 'Ready bag', 5, 'Prepare for the next school day.', ['The school bag and the timetable.'], ['Read tomorrow’s timetable aloud.', 'Put in what is needed and take out what is not.', 'Write one reminder and put it on top.'], 'Match pictures to subjects.', 'Plan the bag for two days.', MIDDLE),
  ],
  roadmaps: [
    { id: 'tu-month-1', title: 'Progressive learning', ageBands: A, weeks: [
      { theme: 'Settling in and homework habits', templateIds: ['tu-homework', 'tu-concept'] },
      { theme: 'Understanding new concepts', templateIds: ['tu-concept', 'tu-revision'] },
      { theme: 'Learning from mistakes', templateIds: ['tu-mistakes', 'tu-homework'] },
      { theme: 'Review and reflect', templateIds: ['tu-revision'] }] },
    { id: 'tu-month-2', title: 'Revision with confidence', ageBands: OLDER, weeks: [
      { theme: 'Reading and note-making', templateIds: ['tu-reading-notes'] },
      { theme: 'Revisiting key topics', templateIds: ['tu-revision', 'tu-concept'] },
      { theme: 'Checking and fixing answers', templateIds: ['tu-mistakes'] },
      { theme: 'Calm test preparation', templateIds: ['tu-test-prep'] }] },
    { id: 'tu-month-3', title: 'Explore the subjects', ageBands: MIDDLE, weeks: [
      { theme: 'Life around us', templateIds: ['tu-living-around'] }, { theme: 'A fair test', templateIds: ['tu-fair-test'] },
      { theme: 'Places and times', templateIds: ['tu-maps-time'] }, { theme: 'Look back and link', templateIds: ['tu-revision', 'tu-concept'] }] },
    { id: 'tu-month-4', title: 'Answers and evidence', ageBands: SENIOR, levels: ['intermediate'], weeks: [
      { theme: 'Test an idea', templateIds: ['tu-fair-test'] }, { theme: 'Places, times and causes', templateIds: ['tu-maps-time'] },
      { theme: 'Write a full answer', templateIds: ['tu-long-answer'] }, { theme: 'Fix and prepare', templateIds: ['tu-mistakes', 'tu-test-prep'] }] },
  ],
  observationDimensions: ['understanding', 'independence', 'organisation', 'confidence', 'effort'],
  faqDefaults: { learn: 'Support with school subjects: homework, revising topics, understanding concepts and good study habits, at each child\'s own pace.', bring: 'School notebooks, textbooks for the current topic, a pencil and an eraser.' },
  opportunities: {
    weekend: ['Weekend revision session', 'Study skills workshop'], oneToOne: 'Individual subject support session',
    short: ['Two-week holiday revision programme', 'Four-week study habits programme'],
    seasonal: [{ months: [2, 3], idea: 'Exam-season revision support' }, { months: [5, 6], idea: 'Summer bridge programme for the next class' }],
    advanced: 'Deeper concept support for older students', onlineAllowed: true, complementary: ['Maths', 'Handwriting'],
  },
  welcomeKit: { bring: ['School notebooks', 'Current textbooks', 'Pencil, eraser and ruler'], howClassesRun: 'Each class starts with a quick recall, works through one topic or the day\'s homework, and ends with each child noting what is clear and what to revisit.' },
  review: { reviewer: 'AI-drafted; pending subject-expert review', date: '2026-12-14', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    understanding: ['Explains it in their own words', 'Links it to daily life', 'Next: give one more example'],
    independence: ['Starts without help', 'Tries two ways before asking', 'Next: use the notes first, then ask'],
    organisation: ['Notebook is easy to follow', 'Plans the order of work', 'Next: write down the homework at school'],
    confidence: ['Answers aloud', 'Asks when something is unclear', 'Next: answer before looking at the notes'],
    effort: ['Stays with a hard task', 'Corrects mistakes without fuss', 'Next: finish the last question too'],
  },
  parentQuestions: [
    { q: 'Do you finish the school homework in class?', a: 'We work on it, but the child does the thinking. Unfinished parts are noted so that you know what is left.' },
    { q: 'How do you work with the school?', a: 'We follow the chapters and notebooks your child brings. Please tell the coach about tests and projects early.' },
    { q: 'My child forgets what was learnt. What helps?', a: 'Short recall on different days. Ask "Tell me two things you remember" instead of reading the chapter again.' },
    { q: 'How much should my child study at home?', a: 'It depends on age and school work. Short, quiet blocks with breaks work better for most children than one long sitting.' },
  ],
  tips: [
    ['Begin with recall', 'Start each class with three questions from last time, books closed.'],
    ['Hints in steps', 'First a question, then a clue, then an example. Give the answer last.'],
    ['Keep a "to ask" page', 'One page at the back of the notebook for questions to take to school.'],
  ],
  growthIdeas: [
    ['Hands-on science Saturday', 'Simple tests with kitchen things for a small group.'],
    ['Study habits course', 'Four short classes on planning, notes and recall.'],
    ['Bridge weeks', 'A gentle start to the next class during the summer break.'],
  ],
  specialisationsOf: {
    science: ['tu-fair-test', 'tu-a-kitchen-science', 'tu-a-label'], 'homework help': ['tu-homework', 'tu-a-focus-block', 'tu-a-pack'],
    'social studies': ['tu-maps-time', 'tu-a-time-line'], evs: ['tu-living-around', 'tu-a-kitchen-science'],
  },
};
export const tuition = course('tu', base, extras);
