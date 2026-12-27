// QA-DEF-13540: "Will", "May", "Can" and "Do" that open a question or a wish are ordinary words, not a child called so. Read by tests/names-question.test.ts and tests/names-question-db.test.ts. Fictional names only.
export const OPENERS = ['Will', 'May', 'Can', 'Do'];
/** Goes through, though children called Will, May, Can and Do are, or were, in the academy. */
export const ORDINARY_OPENINGS: readonly string[] = [
  'Will you bring crayons? May we start at 5?', 'Will you bring crayons?', 'May we start at 5?', 'Will you please bring crayons, paper and glue tomorrow?', 'Will you all come on Friday at 5.30 pm?', 'May I call you after class?', 'May I know if you will come?',
  'Will it rain tomorrow?\nMay we meet inside?', 'Will there be class on Monday?', 'Will your child come tomorrow?', 'Will the class start at 5:30?', 'Will everyone need a mat?', 'Will he need new shoes?', 'Will they get a certificate?', 'Will any of you bring a camera?',
  'Class update: Will you bring crayons?', 'Reminder: May we start at 5?', 'Thank you for today. Will you bring crayons?', 'Thank you! 🙏 Will you bring crayons?', 'Hello parents\n- Will you bring crayons?\n2. May we start at 5?', 'We finish at 5. Will you wait outside?',
  'Can you send the form?', 'Will you let us know if your child is coming?', 'Can you check whether the hall is open?', 'Can we meet at 6?', 'Do you have a mat?', 'Do we need shoes?', 'WILL YOU BRING CRAYONS?', '“Will you join us?”', '"Will you join us?" May we start?', 'She asked: "Shall we go?" Will you come?', 'We will draw. Will you bring paper?', 'You may bring a friend on Wed 5 May. Will you come?',
  'May your week be bright', 'May the new year bring joy!', 'May this Diwali be a happy one.', 'May your weekend be restful.',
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
];
