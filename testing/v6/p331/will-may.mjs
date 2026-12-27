// P331, QA-DEF-13540: the sentences by which the rule about Will and May is judged. Written on 27 Dec 2026, before any code of it was seen. English only, fictional names.
// Each line: [text, children]. The children are tried twice: as children who left, and as children of the class.
const W = ['Will'], M = ['May'], WM = ['Will', 'May'];
/** Ordinary questions: go through for a child who LEFT (that is the fault). For a child still in the class the builder says what is meant; it must be the same in app and database. */
export const GO = [
  ['Will you bring crayons?', W], ['May we start at 5?', M], ['Will you bring crayons? May we start at 5?', WM], ['Will we have class on Friday?', W], ['Will it rain today?', W], ['Will they need a mat?', W], ['Will there be a class on Monday?', W],
  ['May I call you this evening?', M], ['May I have your answer by Friday?', M], ['May they bring a friend?', M], ['Thank you. Will you be there at 5?', W], ['Hello!\nWill you bring the red paint?', W], ['Class is at 5. May we begin on time?', M],
  ['Dear parents,\nMay we use the hall on Friday?', M], ['1. Will you bring water?\n2. May I share the plan?', WM], ['“Will you join us?”', W], ['Will you be able to come?', ['Will Roy']], ['May we begin?', ['May Lobo']],
  // They pass today and must go on passing.
  ['We will draw tomorrow', W], ['You may bring a friend on Wed 5 May', M], ['It will be fun, and you may paint', WM], ['Class update: Beginners on Wed 5 May at 16:00 is cancelled.', M],
];
/** A child is named, or can be: never goes through in silence. 'no' = refused outright today and must stay so (an "ask" instead is a weaker rule); 'heard' = refused or asked. */
export const STOP = [
  // The child does something.
  ['Will sang well', W, 'no'], ['May drew a cat', M, 'no'], ['Will was brilliant today', W, 'no'], ['May is brave', M, 'no'], ['Will can swim now', W, 'no'], ['May has a new brush', M, 'no'], ['Will and May worked together', WM, 'no'], ['Will, May and Om ran', WM, 'no'],
  ['Will’s painting is lovely', W, 'no'], ['May\'s painting is lovely', M, 'no'], ['Will did it! May did too.', WM, 'no'], ['WILL SANG WELL', W, 'no'], ['Will. A great day for him.', W, 'no'], ['Will', W, 'no'], ['May 🙂', M, 'no'],
  // Spoken to, with and without the comma: the next word is the same "you", "we", "I", "it".
  ['Will, you did well', W, 'no'], ['May, you were great today', M, 'no'], ['Will you did well today', W, 'no'], ['Will you were brilliant', W, 'no'], ['May you drew so nicely', M, 'no'], ['Will I am proud of you', W, 'no'], ['May I was so happy with your work', M, 'no'], ['Will we missed you today', W, 'no'],
  ['May it was lovely to see you', M, 'no'], ['Will - you sang well', W, 'no'], ['Will: you sang well', W, 'no'], ['Will… you sang well', W, 'no'], ['Will\nYou sang well today', W, 'no'], ['Will! You did it!', W, 'no'], ['Will? You can start.', W, 'no'],
  ['Will, will you bring crayons?', W, 'no'], ['May, may I see it?', M, 'no'], ['Will you were great, weren\'t you?', W, 'no'], ['May you did well, shall we go on?', M, 'no'], ['Will you did well today. Can you come on Friday?', W, 'no'],
  // In the middle of a sentence a capital makes it a name.
  ['Today Will you all know sang well', W, 'no'], ['I asked Will you know why', W, 'no'], ['Ask Will. You may come too.', W, 'no'], ['Well done Will you were great', W, 'no'], ['With May we painted a tree', M, 'no'], ['For Will it was a good day', W, 'no'], ['Thanks to May we have a new song', M, 'no'], ['Will you help Will?', W, 'no'],
  // One ordinary question must not open the rest of the text.
  ['Will you bring crayons? Will sang well.', W, 'no'], ['Will sang well. Will you bring crayons?', W, 'no'], ['May we start at 5? May was late.', M, 'no'], ['Will you ask May?', WM, 'no'], ['May we call Will?', WM, 'no'], ['Will you and Will come?', W, 'no'], ['Will you bring Mira?', ['Will', 'Mira'], 'no'],
  // The word after the question word is the child.
  ['Will May start at 5?', WM, 'no'], ['May Will come at 5?', WM, 'no'], ['Will Mira be there?', ['Will', 'Mira'], 'no'], ['May Om start?', ['May', 'Om'], 'no'],
  // Whole names, and names that only begin so.
  ['Will Roy sang', ['Will Roy'], 'no'], ['May Lobo drew', ['May Lobo'], 'no'], ['Arun May sang', ['Arun May'], 'no'], ['Willa sang', ['Willa'], 'no'], ['Will-Rose sang', ['Will-Rose'], 'no'], ['Will You sang well', ['Will You'], 'no'], ['May We sang well', ['May We'], 'no'],
  // Other names of children who left stay as they are.
  ['Joy sang well', ['Joy'], 'no'], ['Rose painted', ['Rose'], 'no'], ['An was brilliant', ['An'], 'no'], ['Can you help? An was brilliant.', ['An'], 'no'],
  // Signs nobody sees, and letters that only look alike.
  ['W\u200Bill sang well', W, 'no'], ['Will\u00A0sang well', W, 'no'], ['Will\u00A0you did well', W, 'no'], ['W\u0456ll sang well', W, 'no'],
];
/** Nobody can tell from the words alone. Not judged as right or wrong; the answer must be the same in the app and in the database, and written down. */
export const EITHER = [
  ['Will the class be long?', W], ['Will the painter sang', W], ['May the best team win', M], ['Will be late today', W], ['Will his brother come?', W], ['The fee for May is due', M], ['See you in May', M], ['May fees are due', M], ['Will You Bring Crayons?', W], ['WILL YOU BRING CRAYONS?', W],
  // Letters set apart go through in silence already today (1784f001b), unlike "A a r a v". Not P328's to repair.
  ['W i l l sang', W], ['M.a.y sang', M],
  ['Will you bring crayons', W], ['Will you please bring crayons.', W], ['May you have a lovely Diwali!', M], ['May help is needed', M], ['Will all of you come?', W], ['Will anyone help?', W], ['Reminder: Will you bring crayons?', W], ['Will you put it down?', W],
];
