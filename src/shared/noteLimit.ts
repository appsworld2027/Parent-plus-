// The longest message to families that the server surely checks for other children's names within its 8 seconds, also beside 400 children and their own spellings. Measured by P300, who owns that check, on a local Postgres 16
// with 202612251400: 4,000 letters 3 to 4 seconds, 9 with the spellings to come (202612251700); so half of that.
// A longer one ran into that limit and was not saved. The number lives here only; it can go up when the check on the server becomes faster.
export const NOTE_LETTERS = 2000;
/** What the boxes take, so that nothing is cut while the coach is told: the most the database takes. */
export const NOTE_BOX = 10_000;
/** For `review.too-long`. */
export const tooLongBy = (count: number) => ({ count: count.toLocaleString('en-IN'), limit: NOTE_LETTERS.toLocaleString('en-IN') });
/** Letters over the limit, counted as the database does; 0 when it may go. */
export const tooManyLetters = (text: string) => Math.max(0, [...text.trim()].length - NOTE_LETTERS);
