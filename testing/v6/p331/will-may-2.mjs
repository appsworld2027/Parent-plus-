// P331, second list for QA-DEF-13540, written after reading 42016255e. The child is spoken to or of, and the sentence ends in a question or looks like a wish. [text, children]
export const SPOKEN = [
  // "read", "put", "set" are also the past.
  ['Will you read so beautifully today, can you do it again?', ['Will']], ['May you read so well today, shall we go on?', ['May']], ['Will you put your heart into it today, shall we go on?', ['Will']], ['Will I put your painting on the wall, okay?', ['Will']], ['Will you set the mats out so nicely, will you do it again?', ['Will']],
  // The present: said to the child, and then asked.
  ['May I like your painting, can I keep it?', ['May']], ['Will I like your painting, can I keep it?', ['Will']], ['Will we need your help, can you come?', ['Will']], ['Will I want to show your painting to all, okay?', ['Will']], ['Will you sing so nicely, can you teach us?', ['Will']], ['May you look happy today, what happened?', ['May']],
  ['Will you work so hard, shall we celebrate?', ['Will']], ['Will you make me proud, you know that?', ['Will']], ['Can you play so well, shall we go on?', ['Can']], ['Do you sing so nicely, can you teach us?', ['Do']], ['Will you help everyone, thank you for that, okay?', ['Will']],
  // Without the comma, as a voice note writes it.
  ['Will you sing so nicely can you teach us?', ['Will']], ['May I like your painting can I keep it?', ['May']], ['Will you read so well today shall we go on?', ['Will']],
  // Said of the child.
  ['Will our star sing first today, okay?', ['Will']], ['Will the painter come first, then Om, okay?', ['Will', 'Om']], ['Will his mother say comes late?', ['Will']], ['Will you teach sings well?', ['Will']], ['May you know sings well, right?', ['May']], ['Will you know when he sings, is happy?', ['Will']], ['Will you meet every day plays the drum?', ['Will']],
  // Wishes that are also told to May.
  ['May this week be kind to Om', ['May']], ['May this week be your turn to lead', ['May']], ['May our day be Friday, you sing first', ['May']], ['May this week bring your own brush', ['May']], ['May next week bring your brush', ['May']], ['May every day bring your brush', ['May']], ['May this week be on time please', ['May']], ['May this week bring your red brush, you forgot it', ['May']],
];
/** Ordinary ones with a comma: the price of a stricter rule. */
export const COMMA = [['Will you bring crayons, paper and glue?', ['Will']], ['Will you come on Friday, or on Monday?', ['Will']], ['May we start at 5, please?', ['May']], ['Will you help us, please?', ['Will']], ['May your week be bright, happy and full of colour!', ['May']]];
