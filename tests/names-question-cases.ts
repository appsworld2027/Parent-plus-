// QA-DEF-13540: "Will" and "May" that open a plain question to the reader are ordinary words, not a child called so. Read by tests/names-question.test.ts and tests/names-question-db.test.ts. Fictional names only.
export const OPENERS = ['Will', 'May'];
/** Goes through, though children called Will and May are, or were, in the academy. */
export const ORDINARY_OPENINGS: readonly string[] = [
  'Will you bring crayons? May we start at 5?', 'Will you bring crayons?', 'May we start at 5?', 'Will you please bring crayons, paper and glue tomorrow?', 'Will you all come on Friday at 5.30 pm?', 'May I call you after class?', 'May I know if you will come?',
  'Will it rain tomorrow?\nMay we meet inside?', 'Will there be class on Monday?', 'Will your child come tomorrow?', 'Will the class start at 5:30?', 'Will everyone need a mat?', 'Will they get a certificate?', 'Will any of you bring a camera?',
  'Class update: Will you bring crayons?', 'Reminder: May we start at 5?', 'Thank you for today. Will you bring crayons?', 'Thank you! 🙏 Will you bring crayons?', 'Hello parents\n- Will you bring crayons?\n2. May we start at 5?', 'We finish at 5. Will you wait outside?',
  'Will you let us know if your child is coming?', 'WILL YOU BRING CRAYONS?', '“Will you join us?”', '"Will you join us?" May we start?', 'She asked: "Shall we go?" Will you come?', 'We will draw. Will you bring paper?', 'You may bring a friend on Wed 5 May. Will you come?',
  'Will you come on Friday, or on Monday?', 'May we start at 5, please?', 'Will you help us, please?', 'Will you bring paper, glue, and crayons?', 'Will you pay 1,500 today?', 'May I know when we start?', 'Will we need 2–3 crayons?', 'Will you come at 5, at the hall?',
];
/** Names the child, or can be read both ways: stays refused. */
export const STILL_A_CHILD: readonly string[] = [
  'Will was sad today', 'Will sang well', 'Will ran', 'May drew a cat', 'May is brilliant', 'Will!', 'Will?', 'May', 'Will, you bring crayons?', 'Will - you were great', 'Will. You bring crayons?', 'Will\nyou bring crayons?', 'Will? You bring crayons?', 'Was that you, Will?',
  // no question mark: said to Will, or a question
  'Will you bring crayons', 'Will you bring crayons.', 'May we start at 5', 'Will you did well', 'Will you were great today', 'Will you sang well?', 'Will you played well?', 'May you were great?', 'May you have a great year', 'May you be good',
  // words put in between, about Will
  'Will you know was sad?', 'Will we think cried?', 'Will I think is unwell?', 'Will they say fell today?', 'Will you teach was sad?', 'Will you help was sad if it rained?', 'Will we help cried?', 'Will you meet has a cold?', 'Will he hit me?', 'May she hurt her knee?', 'Will the boy fell?', 'Will your friend was sad?',
  // the name again, in the same text
  'Will you bring Will?', 'Will you help? Will cried', 'How is Will? Will you tell him?', 'May we clap for May?', 'Who won? May!', 'Will you sit with May?', 'Will you bring crayons? May sang well.',
  // not the start of a sentence
  'Hello Will you bring crayons?', 'Hi, Will you bring crayons?', 'I asked “Will you know why?”', '“Will” you bring crayons?', '“Will was sad?”', 'Dear Mr. Will you bring crayons?', 'S. Will you bring crayons?', 'Thanks to Will you bring crayons?', 'Star of the day 🌟 Will you clap?', 'Rohan and Will you bring crayons?',
  // another word follows
  'Will parents come?', 'May classes start on Monday', 'May fees are due', 'May is a busy month', 'Will send photos tonight', 'Will do.', 'Will’s you bring crayons?', 'Will Roy you bring crayons?', 'May God bless you', 'May the star of the class be well', 'May your son be well',
  // said to the child, with a question behind it, and words to May about her week (P331)
  "Will you read so beautifully today, can you do it again?",
  "May you read so well today, shall we go on?",
  "Will you put your heart into it today, shall we go on?",
  "Will I put your painting on the wall, okay?",
  "Will you set the mats out so nicely, will you do it again?",
  "May I like your painting, can I keep it?",
  "Will I like your painting, can I keep it?",
  "Will we need your help, can you come?",
  "Will I want to show your painting to all, okay?",
  "Will you sing so nicely, can you teach us?",
  "May you look happy today, what happened?",
  "Will you work so hard, shall we celebrate?",
  "Will you make me proud, you know that?",
  "Will you help everyone, thank you for that, okay?",
  "Will you sing so nicely can you teach us?",
  "May I like your painting can I keep it?",
  "Will you read so well today shall we go on?",
  "Will our star sing first today, okay?",
  "Will the painter come first, then Om, okay?",
  "Will his mother say comes late?",
  "May you know sings well, right?",
  "Will you know when he sings, is happy?",
  "May this week be kind to Om",
  "May this week be your turn to lead",
  "May our day be Friday, you sing first",
  "May this week bring your own brush",
  "May next week bring your brush",
  "May every day bring your brush",
  "May this week be on time please",
  "May this week bring your red brush, you forgot it",
  'Will you sing nicely I love it?', 'Will you sing nicely and we love it?', 'Will you sing nicely, wow?', 'Will you sing nicely - wow?', 'Will you sing nicely… again?', 'Will you sing nicely, well done?', 'Will you sing nicely, you and Om?', 'Will you sing nicely right?', 'Will you sing nicely don’t stop?', 'May your week be bright', 'May the new year bring joy!',
  // the round after P331: not a question to the reader, a remark in the form of one, or more than one question mark
  'May you sing first today?', 'May it be your turn?', 'Will he come today?', 'Will his brother come?', 'Will the painter come first?', 'Will our star sing first today?', 'Will you read well today?', 'Will you read so?', 'Will you put it down?', 'Will you sing well today?', 'Will you play beautifully?', 'Will you work hard?', 'Will you always help Om?',
  'Will I like your painting?', 'Will you sing you know how?', 'Will you help you star?', 'Will you help me, you are the best?', 'Will you bring crayons??', 'Will you bring crayons?!', 'Will you bring crayons? ?', 'May I show your painting to all it is lovely?', 'Will I show your painting because it shines?',
];
/** Children called Can and Do: as before this rule. */
export const CAN_AND_DO: readonly string[] = ['Can you send the form?', 'Can we meet at 6?', 'Do you have a mat?', 'Do we need shoes?', "Can you play so well, shall we go on?", "Do you sing so nicely, can you teach us?"];
