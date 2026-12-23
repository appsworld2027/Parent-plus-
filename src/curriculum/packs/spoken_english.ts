// Spoken English course v1. AI-drafted 23 Dec 2026, content review pending with a spoken-English teacher (not separately approved).
// Speaking first, in situations from daily life in India. Home language is respected; accents are never corrected as faults.
import type { ExpertisePack } from '../types';
import { activity } from './build';
import { ALL, CHILD, course, lesson, MIDDLE, OLDER, SCHOOL, YOUNG, type CourseExtras } from './lesson';
import { PACK_MANIFESTS } from './manifests';

const base: ExpertisePack = {
  ...PACK_MANIFESTS.spoken_english, version: 1,
  theme: { accent: 'lavender', mood: ['Friendly', 'Lavender', 'Lively'] },
  avatarProps: ['book', 'letter-card', 'star'],
  copy: {
    headlines: [['Say hello.', 'Say it your way.'], ['Small sentences.', 'Big conversations.'], ['Speak a little.', 'Every day.']],
    roadmapTitle: 'A month of talking awaits.', monthTheme: 'talking',
  },
  sessionTemplates: [
    lesson('se-hello', 'Hello, I am…', 'Greet someone, say your name and ask theirs.', YOUNG, {
      warm: ['Wave and say', 'Walk around. When the clapping stops, wave to someone and say "Hello!"'],
      main: ['Three little lines', 'Teach with actions: "Hello, I am Mina." "What is your name?" "Nice to meet you."', 'Say each line together, then half the group, then one voice.', 'A toy goes round and meets everyone.'],
      practise: ['Doorbell game', 'One learner rings a pretend bell. Another opens the door and greets them.'],
      close: ['Goodbye chain', 'Say "Goodbye, …" to the next person by name.'],
      easier: 'Say only "Hello, I am …".', harder: 'Add "How are you?" and answer "I am fine, thank you" or "I am sleepy". Then ask back: "And you?"',
    }, ['a soft toy', 'a bell or a tin to tap'], ['speaking up', 'listening', 'joining in']),
    lesson('se-meet-new', 'Meet someone new', 'Start a friendly talk with someone your age and keep it going.', OLDER, {
      warm: ['Corridor nod', 'Walk past each other. Practise a nod, a smile and "Hi, how is it going?"'],
      main: ['Open the talk', 'Learn the lines: "Hi, I’m Asha. I don’t think we have met." "Nice to meet you. Which school do you go to?"', 'Listen for a hook in the answer and ask about it: "You play the drums? How long have you been learning?"', 'Close it kindly: "I have to go now. See you on Monday."'],
      practise: ['First day', 'Play the first day at a new class. Talk for two minutes, then introduce the other person to the coach.'],
      close: ['What I found out', 'Say one thing you now know about the other person.'],
      easier: 'Keep three questions on a card.', harder: 'Join two people who are already talking.',
    }, ['a card with three questions', 'space to walk'], ['speaking up', 'listening', 'joining in']),
    lesson('se-picture-talk', 'Talk about a picture', 'Name things and say what people are doing in a picture.', CHILD, {
      warm: ['Point and name', 'Hold up a busy picture. Learners point and name five things as fast as they can.'],
      main: ['There is, there are', 'Model: "There is a dog." "There are two boys." "The girl is running."', 'Each learner adds one sentence about the picture.', 'If a word comes in the home language, give the English word and go on.'],
      practise: ['Hidden picture', 'One learner describes a second picture. The others draw what they hear.'],
      close: ['One best sentence', 'Say your favourite sentence again, loud and clear.'],
      easier: 'Ask choice questions: "Is it a cat or a dog?"', harder: 'Say what may have happened just before.',
    }, ['two busy pictures from an old calendar or magazine', 'paper and crayons'], ['sentence making', 'vocabulary', 'listening']),
    lesson('se-want-like', 'I like, I want', 'Say likes, wants and polite requests.', CHILD, {
      warm: ['Yum or yuck', 'Name a food. Learners show a thumb up or down and say "I like it" or "I don’t like it".'],
      main: ['Fruit stall', 'Lay out fruits or pictures. Model: "I want two bananas, please." "Here you are." "Thank you."', 'Take turns to sell and to buy.', 'Change "I want" to "Can I have …, please?"'],
      practise: ['Find someone who', 'Ask others "Do you like …?" until you find someone who likes the same three things, or ask the coach three questions.'],
      close: ['Please and thank you', 'Everyone asks for a pencil politely before packing.'],
      easier: 'Use one sentence and point to the fruit.', harder: 'Ask the price and say if it is too much.',
    }, ['fruits or picture cards', 'paper money'], ['sentence making', 'speaking up', 'listening']),
    lesson('se-daily-routine', 'My day', 'Tell someone about your day using time words in order.', SCHOOL, {
      warm: ['Mime my morning', 'Mime one morning action. Others say "You are brushing your teeth."'],
      main: ['First, then, after that', 'Draw a clock line with four times. Model: "I get up at six. Then I have milk. After that I go to school."', 'Learners draw their own line and say four sentences.', 'Show how "I go" becomes "She goes" when we talk about someone else.'],
      practise: ['Report a day', 'Listen to someone’s day, then tell it to the group with "he" or "she".'],
      close: ['One surprise', 'Say one thing you do that others may not guess.'],
      easier: 'Use picture cards for the four actions.', harder: 'Tell what you did yesterday: got, had, went.',
    }, ['paper for clock lines', 'crayons', 'picture cards'], ['sentence making', 'speaking up', 'listening']),
    lesson('se-questions', 'Ask good questions', 'Use who, what, where, when, why and how to keep a talk going.', SCHOOL, {
      warm: ['Answer first', 'Say an answer, such as "At seven o’clock." Learners find a question that fits.'],
      main: ['Question hand', 'Give each finger a question word and the palm to "how".', 'Practise the order: "Where do you live?" not "Where you live?"', 'Interview the coach and note three answers.'],
      practise: ['Class reporter', 'Interview a classmate or a family member about a hobby. Ask one more question about each answer.'],
      close: ['Headline', 'Say one interesting thing you found out.'],
      easier: 'Use three question words on cards.', harder: 'Keep the talk going for two minutes with "Why?", "How did that feel?" and "What happened next?", using something the person just said.',
    }, ['question word cards', 'notebook and pencil'], ['listening', 'sentence making', 'speaking up'], ['beginner', 'intermediate']),
    lesson('se-role-play', 'Out and about', 'Handle real situations: a shop, a doctor, a bus and a phone call.', SCHOOL, {
      warm: ['Where am I?', 'Say one line, such as "Two tickets, please." Learners guess the place.'],
      main: ['Listen, then act', 'Doctor: "I have a headache." "How long have you had it?" "Since yesterday." "Rest and drink water."', 'Shop: "Do you have this in a bigger size?" "How much is it?" Bus: "Does this bus go to the station?" "One ticket, please."', 'Phone: "Hello, may I speak to Asha?" "Please ask her to call me back."', 'Practise the lines, then change parts.', 'Close the notebook and act it again in your own words.'],
      practise: ['Problem card', 'Draw a card: the shirt is too small, the bus is late, the call is not clear. Solve it politely.'],
      close: ['Line to keep', 'Write one line you may really use this week.'],
      easier: 'Keep the useful lines on the board.', harder: 'The other person has no time or does not agree.',
    }, ['simple props', 'situation cards', 'notebook'], ['speaking up', 'listening', 'vocabulary'], ['beginner', 'intermediate']),
    lesson('se-clear-speech', 'Clear and easy to follow', 'Say words clearly, stress the important word and pause in the right place.', SCHOOL, {
      warm: ['Mouth stretch', 'Say "ee, oo, ah" with big lips, then hum.'],
      main: ['Sound pairs', 'Say and feel the difference: vet and wet, ship and sip, pen and pain.', 'Clap the strong part of a word: say ba-NA-na, then BA-na-na. Which one is easy to understand?', 'Read one line three ways and stress a different word each time.'],
      practise: ['Pause marks', 'Draw a line where you would breathe in a short paragraph. Read it to a listener at the far end of the room.'],
      close: ['Kind ear', 'The listener says one word that was very clear.'],
      easier: 'Practise one sound pair with pictures.', harder: 'Record yourself in class, listen once and change one thing.',
    }, ['word pairs on cards', 'a short paragraph'], ['clear speech', 'listening', 'joining in'], ['beginner', 'intermediate']),
    lesson('se-tell-story', 'Tell what happened', 'Tell a short true story with a beginning, a problem and an ending.', SCHOOL, {
      warm: ['Yesterday ball', 'Pass a ball. Whoever holds it says one thing they did yesterday.'],
      main: ['Story bones', 'Tell a small true story in five lines. Learners name the who, where, problem and ending.', 'Plan your own with four small drawings.', 'Collect past words you need: saw, fell, ran, felt.'],
      practise: ['Tell it twice', 'Tell it once with the drawings, then again without them.'],
      close: ['Question time', 'The listeners ask one question each, and the teller answers.'],
      easier: 'Finish the line "One day I lost my …".', harder: 'Start in the middle of the action.',
    }, ['paper and pencil', 'a soft ball'], ['sentence making', 'speaking up', 'vocabulary'], ['beginner', 'intermediate']),
    lesson('se-opinions', 'I think so because…', 'Give an opinion with a reason, and agree or disagree politely.', OLDER, {
      warm: ['Pick a side', 'One wall is "tea", the other is "juice". Stand by one and say why in a sentence.'],
      main: ['Opinion, reason, example', 'Model it: "I think school should start later because we need sleep. For example …"', 'Practise soft ways to disagree: "I see your point, but …" "I am not sure about that."', 'Each learner speaks for thirty seconds on a small topic.'],
      practise: ['Friendly debate', 'Speak for one side, then change sides and argue the other.'],
      close: ['Changed my mind', 'Share one point from someone else that made you think.'],
      easier: 'Fill in "I like … because …".', harder: 'Repeat the other person’s point fairly before you answer it.',
    }, ['topic slips', 'a watch'], ['speaking up', 'listening', 'sentence making'], ['intermediate']),
    lesson('se-short-talk', 'My one-minute talk', 'Plan and give a short talk with a clear start and end.', OLDER, {
      warm: ['Stand and breathe', 'Feet steady, shoulders low, one slow breath. Say your name to the back wall.'],
      main: ['Three cards only', 'Card one: a question or a surprise to begin. Card two: two points. Card three: a last line.', 'Write only key words, not full sentences.', 'Practise with the cards on the table, looking up.'],
      practise: ['Try it out', 'Give the talk. The coach shows a hand at forty-five seconds.'],
      close: ['One plus, one next', 'The speaker says first what went well. The listeners add one thing they remember.'],
      easier: 'Show and describe one object from home.', harder: 'Take two questions at the end.',
    }, ['three small cards each', 'a watch'], ['speaking up', 'clear speech', 'sentence making'], ['intermediate']),
    lesson('se-interview', 'Interviews and introductions', 'Introduce yourself formally and answer common interview questions truthfully.', ['13+'], {
      warm: ['Two versions', 'Introduce yourself to a friend, then to a principal. What changes?'],
      main: ['Build your answer', 'Plan "Tell me about yourself": now, before, next. Keep it under a minute.', 'Practise "What do you enjoy?" and "Tell me about a time you solved a problem."', 'Learn what to say when you do not know: "May I think for a moment?"'],
      practise: ['Mock interview', 'Sit across a table for five minutes. Greet, answer, ask one question, and thank them.'],
      close: ['Note to self', 'Write one answer you want to prepare again.'],
      easier: 'Read from notes the first time.', harder: 'Answer a question you did not expect.',
    }, ['a table and two chairs', 'question list', 'notebook'], ['speaking up', 'clear speech', 'listening'], ['intermediate', 'advanced']),
    lesson('se-action-songs', 'Move and say', 'Learn action words by doing them.', ['3-5'], {
      warm: ['Shake and stop', 'Shake your hands, your feet, your head. "Stop!"'],
      main: ['Do what I say', 'Say and do: jump, sit, turn, clap, touch your nose.', 'Now say it without showing it.', 'A learner becomes the caller.'],
      practise: ['Sleeping animals', '"Sleep, little cats … wake up and jump like frogs!" Change the animal each time.'],
      close: ['Soft voices', 'Whisper "sit down, hands down, quiet now".'],
      easier: 'Use three actions and always show them.', harder: 'Give two actions together: "Clap and turn around."',
    }, ['open floor space'], ['listening', 'joining in', 'vocabulary']),
  ],
  activities: [
    activity('se-a-magic-bag', 'What is in my bag?', 5, 'Ask and answer yes-or-no questions.', ['Put one common object in a cloth bag.'], ['Learners ask: "Is it big?" "Is it soft?" "Can we eat it?"', 'Match the answer to the question. "Is it …?" gets "Yes, it is" or "No, it isn’t". "Can we …?" gets "Yes, we can" or "No, we can’t".', 'The one who finds it hides the next object.'], 'Let them feel the bag first.', 'Allow only ten questions.', CHILD),
    activity('se-a-word-basket', 'Word basket', 5, 'Recall words by topic.', ['A small basket or box.'], ['Name a topic such as "kitchen".', 'Pass the basket. Each person says a word and passes it on.', 'Say a word already used? Think of a colour for it: "a red cup".'], 'Show pictures.', 'Each word must begin with the last letter of the word before.', CHILD),
    activity('se-a-puppet-shy', 'The shy puppet', 5, 'Speak for or to a puppet.', ['Any soft toy or sock puppet.'], ['The puppet whispers to the learner, who says it aloud for the puppet.', 'Ask the puppet about food, friends and sleep.'], 'The puppet asks only yes-or-no questions.', 'Two puppets argue about whose turn it is.', YOUNG),
    activity('se-a-colour-find', 'Go and touch', 5, 'Understand quick instructions.', ['A safe room with clear floor space.'], ['Call: "Touch something blue." "Touch something soft."', 'Learners walk, touch and say "This is a blue book."'], 'Say only the colour.', 'Give two clues: "something small and round".', YOUNG),
    activity('se-a-feelings', 'How are you, really?', 5, 'Use more feeling words than "fine".', ['Draw six faces on a sheet: happy, tired, excited, worried, bored, proud.'], ['Point to a face and say "I feel … because …"', 'Others respond with "That’s great!" or "I’m sorry to hear that. What happened?"'], 'Use three faces.', 'Say how you felt at two different times today.', ALL),
    activity('se-a-chain', 'I went to the market', 5, 'Build a long sentence from memory.', ['Sit in a circle or face to face.'], ['Begin: "I went to the market and bought onions."', 'The next person repeats it and adds one thing.', 'Go on until someone needs a hint, then start again.'], 'Use real objects as clues.', 'Give each thing a describing word.', SCHOOL),
    activity('se-a-two-truths', 'Two true, one not', 10, 'Tell short facts and ask for details.', ['Two minutes to think.'], ['Say three things about yourself: two true and one made up.', 'Listeners ask one question each, then guess.'], 'Say one true and one made-up thing.', 'Answer the questions without giving it away.', SCHOOL),
    activity('se-a-describe-draw', 'Say it, draw it', 10, 'Give clear directions.', ['Paper, pencil and a simple shape picture.'], ['Describe the picture without showing it: "Draw a circle in the middle."', 'The other person may ask questions.', 'Compare the two and find which words helped.'], 'Use three shapes.', 'The person who draws cannot ask anything.', SCHOOL),
    activity('se-a-taboo', 'Do not say it', 10, 'Explain a word in other words.', ['Cards with a word and two words you must not use.'], ['Describe "umbrella" without saying "rain" or "wet".', 'Others guess. Change after each card.'], 'Allow actions.', 'Get through five cards in a minute.', SCHOOL),
    activity('se-a-phone', 'Take a message', 10, 'Speak and listen on the phone.', ['Two toy phones or hands. A sheet with "who, what, when".'], ['Sit back to back. One calls, the other takes the message.', 'Use "Who is calling, please?" and "Could you say that again?"', 'Read the message back and check it.'], 'Use only a name and a time.', 'Add a spelling to check, letter by letter.', SCHOOL),
    activity('se-a-just-talk', 'Keep talking', 5, 'Speak without stopping to correct yourself.', ['Easy topics on slips and a watch.'], ['Pick a topic and talk for thirty seconds. Mistakes are fine.', 'If you get stuck, say "What I mean is …" and go on.', 'Do the same topic again for forty-five seconds.'], 'The coach asks a question when you stop.', 'Talk for a minute without "um".', SCHOOL),
    activity('se-a-tone', 'One word, five ways', 5, 'Hear how the voice changes meaning.', ['No materials.'], ['Say "Really?" surprised, bored, happy, angry and unsure.', 'Others name the feeling.', 'Do the same with "Okay".'], 'Use two feelings.', 'Say a full line, such as "You are here".', ALL),
    activity('se-a-rhyme-beat', 'Beat and rhyme', 5, 'Feel the rhythm of English.', ['A short rhyme made up by the coach.'], ['Tap the strong words: "RED bus, BIG bus, STOP for US."', 'Say it slowly, then faster, keeping the taps even.'], 'Only tap while the coach speaks.', 'Make a new line with the same beat.', CHILD),
    activity('se-a-swap-words', 'Say it better', 10, 'Replace tired words with exact ones.', ['Write five plain sentences with "very" and "nice".'], ['Change "very cold" to "freezing" and "very big" to "huge".', 'Use each new word in a line about your day.'], 'Match pairs on cards.', 'Tell a short story using four of the new words.', SCHOOL),
    activity('se-a-news', 'Good news, please', 10, 'Report news in your own words.', ['One short, child-friendly news item read by the coach.'], ['Listen twice. Note who, what and where.', 'Tell it in three sentences without reading.', 'Add what you think about it.'], 'Tell it in one sentence.', 'Present it as a news reader, with an opening and a closing line.', OLDER),
    activity('se-a-dub', 'Give them voices', 10, 'Match words to a scene.', ['A picture of two people talking.'], ['Decide who they are and what they want.', 'Make four lines and say them with feeling.', 'Try again: now they are whispering.'], 'Give the first line.', 'The talk must end in a surprise.', SCHOOL),
    activity('se-a-polite-swap', 'Make it polite', 5, 'Turn orders into requests.', ['Six blunt lines, such as "Give me water."'], ['Change "Give me water" to "Could I have some water, please?" Reply: "Of course. Here you are."', 'Or: "Would you mind giving me some water?" Reply: "Not at all. Here you are."', 'Act one with a friendly voice and one with a flat voice. Which is more polite?'], 'Add only "please".', 'Refuse a request politely and offer something else.', SCHOOL),
    activity('se-a-how-to', 'How do you make it?', 10, 'Explain steps in order.', ['Think of a simple thing: lemon water, a paper boat.'], ['Explain with first, next, then, finally.', 'Someone acts it out exactly as you say.', 'Mend any step that went wrong.'], 'Use picture steps.', 'Explain it over a pretend phone, with no gestures.', SCHOOL),
    activity('se-a-mirror-line', 'Echo with feeling', 5, 'Listen and repeat whole phrases.', ['Six useful phrases on a card.'], ['The coach says a phrase with a feeling and learners echo it in the same way.', 'Change the last word: "Can I have a pencil?" "Can I have a minute?"'], 'Use phrases of three words.', 'Answer the phrase instead of repeating it.', CHILD),
    activity('se-a-debate-line', 'Agree line', 10, 'Show and explain how far you agree.', ['Imagine a line from "agree" to "disagree" on the floor.'], ['Read a statement, such as "Homework is useful."', 'Stand on the line and explain your place.', 'Let two people from opposite ends, or you and the coach, find one thing you both agree on.'], 'Use only two places.', 'Speak for the opposite place from yours.', OLDER),
    activity('se-a-word-diary', 'Three-word diary', 5, 'Keep words you want to use.', ['A small notebook.'], ['Write three words from today that you like.', 'Say one true sentence with each.', 'Next class, use them again before opening the book.'], 'Draw the word.', 'Write its opposite, or one sentence that uses two of the words.', SCHOOL),
  ],
  roadmaps: [
    { id: 'se-month-1', title: 'My first conversations', ageBands: YOUNG, weeks: [
      { theme: 'Hello and goodbye', templateIds: ['se-hello'] }, { theme: 'I like, I want', templateIds: ['se-want-like'] },
      { theme: 'Talk about pictures', templateIds: ['se-picture-talk'] }, { theme: 'Move, play and say', templateIds: ['se-action-songs', 'se-hello', 'se-picture-talk', 'se-daily-routine'] }] },
    { id: 'se-month-2', title: 'Talk about my world', ageBands: MIDDLE, weeks: [
      { theme: 'Meet and tell', templateIds: ['se-meet-new', 'se-daily-routine', 'se-want-like'] }, { theme: 'Ask good questions', templateIds: ['se-questions'] },
      { theme: 'Out and about', templateIds: ['se-role-play', 'se-clear-speech'] }, { theme: 'Tell what happened', templateIds: ['se-tell-story'] }] },
    { id: 'se-month-4', title: 'Start speaking', ageBands: ['13+'], levels: ['beginner'], weeks: [
      { theme: 'Meet someone new', templateIds: ['se-meet-new'] }, { theme: 'My day', templateIds: ['se-daily-routine'] },
      { theme: 'Ask good questions', templateIds: ['se-questions'] }, { theme: 'Out and about', templateIds: ['se-role-play'] }] },
    { id: 'se-month-3', title: 'Speak with purpose', ageBands: OLDER, weeks: [
      { theme: 'Clear and easy to follow', templateIds: ['se-clear-speech', 'se-questions'] }, { theme: 'Opinions and reasons', templateIds: ['se-opinions'] },
      { theme: 'Real situations', templateIds: ['se-role-play', 'se-interview'] }, { theme: 'My one-minute talk', templateIds: ['se-short-talk'] }] },
  ],
  observationDimensions: ['speaking up', 'sentence making', 'vocabulary', 'clear speech', 'listening', 'joining in'],
  faqDefaults: { learn: 'Greeting, asking, describing, telling stories and giving opinions in everyday English, by speaking in every class.', bring: 'A small notebook and a pencil.' },
  opportunities: {
    weekend: ['Conversation club', 'Story and role-play morning'], oneToOne: 'One-to-one speaking practice',
    short: ['Two-week conversation starter course', 'Four-week short talks course'],
    seasonal: [{ months: [4, 5], idea: 'Summer speaking camp' }, { months: [2, 3], idea: 'Interview and introduction practice' }],
    advanced: 'Public speaking for older learners', onlineAllowed: true, complementary: ['Storytelling', 'Phonetics'],
  },
  welcomeKit: { bring: ['A small notebook', 'A pencil'], howClassesRun: 'Each class starts with a quick speaking game, teaches useful lines, uses them in a real situation, and ends with everyone saying something new.' },
  review: { reviewer: 'AI-drafted; pending spoken-English teacher review', date: '2026-12-23', safetyChecked: true },
};
const extras: CourseExtras = {
  feedbackWords: {
    'speaking up': ['Speaks without waiting to be asked', 'Keeps going after a mistake', 'Next: a little louder, to the back wall'],
    'sentence making': ['Uses full sentences', 'Joins ideas with "and" or "because"', 'Next: add when or where'],
    vocabulary: ['Uses new words from class', 'Finds another way to say it', 'Next: use this week’s three words at home'],
    'clear speech': ['Easy to understand', 'Pauses in the right places', 'Next: slow down on long words'],
    listening: ['Answers what was asked', 'Asks when something is not clear', 'Next: listen to the end before answering'],
    'joining in': ['Takes turns kindly', 'Helps others to speak', 'Next: start one conversation'],
  },
  parentQuestions: [
    { q: 'We do not speak English at home. Is that all right?', a: 'Yes. Your home language is a strength. A few minutes of English a day, such as naming things while cooking, is enough support.' },
    { q: 'Do you correct every mistake?', a: 'No. While a child is speaking we listen. Afterwards we practise one or two useful corrections together.' },
    { q: 'Is grammar taught?', a: 'Yes, through sentences the child needs to say, not through long rules.' },
    { q: 'My child understands but does not speak. What should I do?', a: 'That is a common stage. Give time, ask easy choice questions and let them answer in a word at first.' },
    { q: 'Do you teach a particular accent?', a: 'No. The aim is to be clear and easy to follow. Every accent is welcome.' },
  ],
  tips: [
    ['Count who has spoken', 'Keep a small list so that quiet learners also get a turn.'],
    ['Correct later', 'Note one useful correction while they speak, and practise it at the end.'],
    ['Real things beat worksheets', 'A bus ticket, a menu or a parcel starts more talk than a printed page.'],
  ],
  growthIdeas: [
    ['Saturday conversation club', 'One hour, one topic, tea and talk.'],
    ['Speaking for interviews', 'A short course for older learners before school or college interviews.'],
    ['Talk evening for families', 'Learners give one-minute talks to a small, kind audience.'],
  ],
  specialisationsOf: {
    conversation: ['se-role-play', 'se-questions', 'se-want-like', 'se-a-phone', 'se-a-two-truths'],
    'public speaking': ['se-short-talk', 'se-opinions', 'se-a-just-talk', 'se-a-debate-line'],
    pronunciation: ['se-clear-speech', 'se-a-tone', 'se-a-rhyme-beat'],
    'interview practice': ['se-interview', 'se-a-polite-swap'],
  },
};
export const spokenEnglish = course('se', base, extras);
