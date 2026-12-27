// General course: shown when a subject is not recognised or its own course is not ready. It names no subject, so it is right for every coach.
import type { ExpertisePack } from '../types';
import { activity, stage, template } from './build';
import { course, lesson, SCHOOL, withVersions, type CourseExtras } from './lesson';

const A = ['3-5', '6-8', '9-12', '13+'] as ('3-5' | '6-8' | '9-12' | '13+')[];
const t = (id: string, title: string, objective: string, warm: string, main: string[], practise: string, close: string) => template({ id, title, objective, ageBands: A,
  stages: [stage('warmup', 'Warm-up', 1, warm), stage('main', 'Main learning', 3, ...main),
    stage('explore', 'Practise', 2, practise), stage('close', 'Share and recall', 1, close)],
  materials: ['paper and pencil', 'one finished example to show', 'what each child needs for one try, laid out before class'], observe: ['participation', 'confidence', 'focus'] });

const base: ExpertisePack = {
  code: 'general', version: 5, label: 'Your classes',
  keywords: [], specialisations: {}, physical: false,
  theme: { accent: 'gold', mood: ['Warm', 'Gold', 'Encouraging'] },
  avatarProps: ['star', 'book'],
  copy: { headlines: [['Little steps.', 'Big progress.'], ['Every class.', 'A little step.']], roadmapTitle: 'A month of progress awaits.', monthTheme: 'progress' },
  sessionTemplates: [...withVersions([
    t('ge-explore', 'Explore and practise', 'Introduce one new idea and practise it.', 'Ask: what did you learn or try since we met? Each child answers in one sentence.', ['Choose one idea small enough to show in two minutes.', 'Show it once in silence, once with words, then do it together slowly.', 'Look at every child’s first step before you go on.'], 'Each child tries three times, with the coach watching. After the first try say one thing that works and one to change.', 'Each child shows the best of the three tries.'),
    t('ge-review', 'Look back, step forward', 'Review last class and build on it.', 'Books closed: each child names one thing from last class.', ['Do last class’s task again. The coach only watches and notes who needs help.', 'Add one new part and show it twice.', 'Ask what stayed the same and what changed.'], 'Two tries with the new part, then one from memory.', 'Finish the line: "Today I can …"'),
    t('ge-together', 'Bring it together', 'Combine what was learnt into one piece of work.', 'Write or draw the things learnt this month, one on each slip.', ['Each child picks two or three slips.', 'Plan one piece of work that uses them: what comes first, next and last.', 'The coach asks questions and leaves the choices to the child.'], 'Do it once slowly, change one thing and do it again.', 'Show it and say which slips are in it.'),
  ], {
    'ge-explore': ['Show it twice and let them copy one part.', 'Ask what would happen if one thing changed.'],
    'ge-review': ['Repeat last class with a small change.', 'Let a child lead the recap.'],
    'ge-together': ['Join two ideas only.', 'Let each child choose what to combine.'],
  }),
    lesson('ge-first-class', 'The first class', 'Get to know each child, agree on simple rules and find a starting point.', A, {
      warm: ['Names and one thing', 'Say your name and one thing you like. Everyone repeats the name.'],
      main: ['Three easy tries', 'Give three short tasks: very easy, easy and a little hard.', 'Watch quietly. Note what each child enjoys and where they stop.', 'Agree on three rules together: listen, try, be kind.'],
      practise: ['Child’s choice', 'Let each child choose one of the tasks to do again.'],
      close: ['One hope', 'Each child says one thing they hope to do here.'],
      easier: 'Do the tasks together with the child.', harder: 'Ask the child to set a small goal for the next class.',
    }, ['name slips', 'three short tasks laid out before class'], ['participation', 'confidence']),
    lesson('ge-small-steps', 'One skill in small steps', 'Break a skill into small parts and join them again.', A, {
      warm: ['Shake and settle', 'Move for a minute, then sit still for three slow breaths.'],
      main: ['Show, together, alone', 'Show the whole skill once without talking.', 'Show the first small part. Do it together three times.', 'Add the next part only when the first one is steady.'],
      practise: ['Join the parts', 'Do the whole skill slowly from start to finish.'],
      close: ['Hardest part', 'Point to the part that needs one more try next time.'],
      easier: 'Teach two parts today and leave the rest.', harder: 'Do it from memory, or a little faster.',
    }, ['paper and pencil', 'one finished example to show', 'what each child needs for one try, laid out before class'], ['focus', 'effort']),
    lesson('ge-stations', 'Three corners', 'Practise three things in turn, each at the right level.', SCHOOL, {
      warm: ['Corner tour', 'Walk to each corner and say what happens there.'],
      main: ['Turn by turn', 'Corner one: practise something known. Corner two: try something new with the coach. Corner three: a quiet task alone.', 'Change on a signal after equal time.'],
      practise: ['Back to one', 'Go back to the corner that felt hardest for a few minutes.'],
      close: ['Thumb check', 'Thumb up, sideways or down for each corner. No talking about others.'],
      easier: 'Use two corners.', harder: 'Children write or draw the task card for one corner.',
    }, ['three task cards', 'a bell or a clap signal'], ['focus', 'participation', 'effort']),
    lesson('ge-own-project', 'My own small project', 'Plan, do and show something of the child’s own choice.', SCHOOL, {
      warm: ['Idea list', 'List five things you could make, solve, play or show with what you know.'],
      main: ['Plan and begin', 'Choose one. Write or draw three steps and what you need.', 'Work on the first two steps. The coach asks questions and gives help only when asked.'],
      practise: ['Halfway look', 'Stop. What works? What needs to change? Then finish.'],
      close: ['Show and thank', 'Show it, say one thing you learnt and thank someone who helped.'],
      easier: 'Choose from three ready ideas.', harder: 'Plan it for a real audience.',
    }, ['paper and pencil', 'whatever the project needs'], ['effort', 'confidence', 'focus'], ['beginner', 'intermediate']),
    lesson('ge-open-class', 'Open class', 'Let families see an ordinary class and take part.', A, {
      warm: ['Welcome circle', 'Children greet the guests and show the usual warm-up.'],
      main: ['As we always do', 'Do a short, familiar lesson. Leave time for guests to try a part.', 'Children explain a step to their guest.'],
      practise: ['Do it together', 'Child and guest do one small task side by side.'],
      close: ['Three thanks', 'Thank the children, the guests and the helpers. Say what comes next month.'],
      easier: 'Show one thing the group knows very well.', harder: 'Children lead a part of the class.',
    }, ['space for guests', 'what each child and guest needs for one try'], ['confidence', 'participation']),
  ],
  activities: [
    activity('ge-a-warmup', 'One-minute warm-up', 5, 'Start the class with energy.', ['Choose a question: What is the loudest thing at home? What would you do with a day off? Which smell do you like?'], ['Ask the question and give everyone a moment to think.', 'Go round: each child answers in one word.', 'Pick up one answer and link it to today’s class.'], 'Coach answers first.', 'Answer in a sentence.', A),
    activity('ge-a-teach-back', 'Teach it back', 5, 'Check understanding.', ['Choose the one idea that matters most today.'], ['Ask a child to explain the idea as if you had missed the class.', 'Listen to the end without correcting.', 'Thank them, then add or mend one thing together.'], 'Explain to a partner.', 'Explain with an example.', A),
    activity('ge-a-question', 'Question jar', 5, 'Invite curiosity.', ['A jar and paper slips.'], ['Each child writes, draws or says one question.', 'Pull out two and let the children try to answer first.', 'Keep the rest for the next class.'], 'Coach reads the questions.', 'Children answer each other.', A),
    activity('ge-a-colour-cards', 'How sure am I?', 5, 'Let children show where they need help.', ['Three colours of paper for each child.'], ['Ask a question about today’s work.', 'Green means "I can do it", yellow "nearly", red "please show me again".', 'Go to the red cards first, quietly.'], 'Use thumbs.', 'Children say what would turn yellow into green.', A),
    activity('ge-a-two-minute', 'Two-minute start', 5, 'Begin work straight away.', ['A small task ready on the table before children come in.'], ['Children start as soon as they sit down.', 'After two minutes stop and look at one thing together.'], 'Make it a task they can surely do.', 'Leave a small mistake in the task to find.', A),
    activity('ge-a-watch-one', 'Watch one thing', 5, 'Watch with a purpose.', ['A short demonstration by the coach.'], ['Tell children what to watch: only the hands, or only the start.', 'Show it twice.', 'Ask what they saw before they try.'], 'Name the thing while showing it.', 'Give each child a different thing to watch.', A),
    activity('ge-a-stop-start', 'Freeze and listen', 5, 'Bring attention back kindly.', ['Agree on a signal, such as two claps.'], ['Practise it as a game: work, two claps, freeze, eyes up.', 'Say one short instruction and start again.'], 'Count down from five.', 'A child gives the signal.', A),
    activity('ge-a-goal', 'One small goal', 5, 'Choose what to work on.', ['A slip of paper for each child.'], ['Finish the line: "Today I want to …"', 'Keep it small enough for one class.', 'Look at it again at the end.'], 'The coach offers two goals to choose from.', 'Write how you would know that you got there.', SCHOOL),
    activity('ge-a-mistake', 'My useful mistake', 5, 'Talk about mistakes calmly.', ['No materials.'], ['The coach tells a mistake of their own and what it taught.', 'Whoever wants to shares one from today.', 'Say what to try next time.'], 'Draw it instead of telling it.', 'Find a mistake that led to a good idea.', SCHOOL),
    activity('ge-a-memory-line', 'Three from last time', 5, 'Bring back the last class.', ['Close all books and put things away.'], ['Name three things from the last class.', 'Do one of them for a minute.', 'Check it against notes or a sample.'], 'Give the first one as a hint.', 'Name three things from two weeks ago.', A),
    activity('ge-a-tidy', 'Tidy to a count', 5, 'End in good order.', ['A place for each thing.'], ['Count slowly from twenty.', 'Each child puts away five things.', 'Stand back and look at the room together.'], 'Give each child one job.', 'Do it in silence.', A),
    activity('ge-a-stretch', 'Stretch break', 3, 'Rest eyes, hands and back.', ['Stand with space around you.'], ['Reach up, roll the shoulders and shake the hands.', 'Look out of a window at something far away for ten seconds.', 'Sit down softly.'], 'Do it sitting.', 'A child leads it.', A),
  ],
  roadmaps: [
    { id: 'ge-month-2', title: 'A strong first month', ageBands: A, weeks: [
      { theme: 'Get to know each other', templateIds: ['ge-first-class'] }, { theme: 'Small steps', templateIds: ['ge-small-steps', 'ge-explore'] },
      { theme: 'Look back and practise', templateIds: ['ge-review', 'ge-stations'] }, { theme: 'Show our work', templateIds: ['ge-open-class', 'ge-own-project'] }] },
    { id: 'ge-month-1', title: 'Steady progress', ageBands: A, weeks: [
      { theme: 'Getting started', templateIds: ['ge-explore'] }, { theme: 'Building skills', templateIds: ['ge-small-steps', 'ge-review'] },
      { theme: 'Practise and grow', templateIds: ['ge-review'] }, { theme: 'Bring it all together', templateIds: ['ge-together'] }] }],
  observationDimensions: ['participation', 'confidence', 'focus', 'effort'],
  faqDefaults: { learn: 'One clear step at a time, with time to practise.', bring: 'Ask the coach what to bring.' },
  opportunities: { weekend: ['Weekend workshop'], oneToOne: 'One-to-one sessions', short: ['Two-week starter programme'], seasonal: [{ months: [4, 5], idea: 'Summer camp' }], advanced: 'Advanced batch', onlineAllowed: true, complementary: [] },
  welcomeKit: { bring: ['A water bottle'], howClassesRun: 'Each class has a warm-up, one main idea, practice and sharing.' },
  review: { reviewer: 'AI-drafted fallback', date: '2026-12-13', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    participation: ['Joins in from the start', 'Takes turns kindly', 'Next: share one idea aloud'],
    confidence: ['Tries something new', 'Asks when unsure', 'Next: show it to the group'],
    focus: ['Stays with one task', 'Listens to the full instruction', 'Next: work a little longer without a break'],
    effort: ['Tries again after a slip', 'Takes care over the work', 'Next: finish the last part too'],
  },
  parentQuestions: [
    { q: 'What happens in a class?', a: 'A short warm-up, one main idea, time to practise and a calm close where each child shares something.' },
    { q: 'What if my child does not want to join in?', a: 'They can watch first. The coach invites them again with a small, easy task.' },
    { q: 'How do I know what my child is learning?', a: 'The coach notes what they see in class and shares an update with you after checking it.' },
    { q: 'What can we do at home?', a: 'Ask your child to teach you one thing from class. Five minutes is plenty.' },
  ],
  tips: [
    ['Be ready ten minutes early', 'Lay out the first task before children arrive. A calm start sets the tone.', 'new first'],
    ['One instruction at a time', 'Say it, show it, let them do it. Then give the next one.', 'first steady'],
    ['Write one line after class', 'Note one thing for each child while you still remember it.', 'first steady'],
    ['Plan one small win', 'For the first class, choose something each child can finish and take home.', 'new first'],
    ['Practise your first two minutes', 'Say your welcome aloud once at home. The rest of the class follows more easily.', 'new first'],
    ['One notebook for each group', 'Write what each group did last. Then no lesson is missed or given twice.', 'growing'],
    ['Leave a gap between classes', 'Ten minutes is enough to tidy, sit down for a moment and look at the next plan.', 'growing'],
  ],
  homeTasks: [
    ['3-5 6-8 9-12 13+', 'confidence, participation', 'Teach someone at home one thing from class.'],
    ['3-5 6-8', 'participation, confidence', 'Show the part of class you liked and say why.'],
    ['3-5 6-8 9-12 13+', 'focus', 'Do one small thing from class for five quiet minutes.'],
    ['3-5 6-8 9-12 13+', 'effort', 'Try one small, easy part from class again, slowly.'],
    ['3-5 6-8', 'participation, effort', 'Put out your things for the next class by yourself.'],
    ['6-8 9-12 13+', 'confidence, effort', 'Say what went well today, then one thing to try again.'],
    ['9-12 13+', 'participation, focus', 'Write down one question to ask in the next class.'],
    ['9-12 13+', 'effort', 'Practise one small thing today and mark it on a calendar.'],
    ['6-8 9-12 13+', 'focus', 'Sit quietly and remember three things from class.'],
  ],
  growthIdeas: [
    ['Open class once a term', 'Invite families to sit in on an ordinary class.'],
    ['A short holiday course', 'Five mornings on one theme during school holidays.'],
    ['One-to-one time', 'Offer a single session for a child who wants extra help or a new challenge.'],
  ],
  care: {
    watches: 'The coach walks round and watches each child try.',
    kit: {
      'ge-a-warmup': 'nothing needed',
      'ge-a-teach-back': 'nothing needed',
      'ge-a-question': 'a jar, paper slips, pencils',
      'ge-a-colour-cards': 'three colours of paper',
      'ge-a-two-minute': 'a small task for each child',
      'ge-a-watch-one': 'what the coach shows',
      'ge-a-stop-start': 'the work of the day',
      'ge-a-goal': 'paper slips, pencils',
      'ge-a-mistake': 'nothing needed',
      'ge-a-memory-line': 'notes or a sample from the last class',
      'ge-a-tidy': 'a place for each thing',
      'ge-a-stretch': 'open floor space',
    },
  },
  specialisationsOf: {},
};
export const general = course('ge', base, extras);
