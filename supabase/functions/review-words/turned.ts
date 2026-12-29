// A "not" that only one of two listeners heard turns the sentence round. Read by the comparison of the two (ears.ts) and by the phone, which then waits for the coach's tick (src/v6/review/prepare.ts).
/** A word that turns the sentence round. */
export const NOT = /(?<![\p{L}\p{M}])(?:not|never|no|cannot|nahi|nahin|nahee|nai|नहीं|नही|नहि|मत|न|नाही|नको|નથી|નહીં|નહિ|નહી|ના)(?![\p{L}\p{M}])|n['’]t(?!\p{L})/iu;
/** The place of each "not" among the words; "can't" is one word, as "cannot" is. */
const places = (t: string): number[] => (t.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+(?:['’]\p{L}+)?/gu) ?? []).flatMap((w, n) => (NOT.test(w) ? [n] : []));
/** `unsure`: the words of `text` that the other did not hear; "can't" is "can" and "t" there. One word more or less before it ("can not") is the same "not". */
export function turned(text: string, unsure: readonly string[], other: string): boolean {
  const mine = places(text), theirs = places(other); if (mine.length !== theirs.length) return true;
  return unsure.some(w => /^t$/i.test(w) || NOT.test(w)) && mine.some((n, i) => Math.abs(n - theirs[i]) > 1);
}
