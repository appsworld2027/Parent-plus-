// The longest message to families that the server surely checks for other children's names within its 8 seconds, also beside 400 children (202612251400_v6_names_spelt.sql: 3 to 4 seconds).
// A longer one ran into that limit and was not saved. The number lives here only; it can go up when the check on the server becomes faster (agreed with the owner of that check, P300).
export const NOTE_LETTERS = 4000;
/** What the boxes take, so that nothing is cut while the coach is told: the most the database takes. */
export const NOTE_BOX = 10_000;
/** For `review.too-long`. */
export const tooLongBy = (count: number) => ({ count: count.toLocaleString('en-IN'), limit: NOTE_LETTERS.toLocaleString('en-IN') });
/** Letters over the limit, counted as the database does; 0 when it may go. */
export const tooManyLetters = (text: string) => Math.max(0, [...text.trim()].length - NOTE_LETTERS);
