// Shared honest-copy claim list (PRD P3, P4; QA on #448). Owner: V4+ lane L6. Pure, no imports, so the pack copy guard
// (src/curriculum/guards.ts, L7) and the Growth Engine (src/possibilities) use the same words.
// Blocks: a count or vague quantity of people (words, misspellings, Roman numerals) and demand or sales claims. Allows
// honest wording such as "Children want to move", "Keen learners club", "Popular games like tag".

const PEOPLE = '(?:parents|families|students|learners|children|kids|people|coaches|members|enquiries|requests)';
const NUMBER_WORDS = [
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve?', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy',
  'eighty', 'ninety', 'hundreds?', 'thousands?', 'dozens?', 'scores?', 'twelv\\w*', 'thirt\\w*', 'fourt\\w*', 'fift\\w*',
  'sixt\\w*', 'sevent\\w*', 'eight\\w*', 'ninet\\w*', 'twent\\w*', 'hundr\\w*', 'thous\\w*',
];
const QUANTIFIERS = ['a lot of', 'lots of', 'a few', 'few', 'several', 'many', 'most', 'numerous', 'countless', 'plenty of', 'tons of', 'a number of', 'loads of'];
const QUANTITY = new RegExp(`\\b(?:${[...NUMBER_WORDS, ...QUANTIFIERS].join('|')})\\s+(?:of\\s+)?(?:the\\s+)?(?:\\w+\\s+)?${PEOPLE}\\b`, 'i');
const ROMAN_COUNT = new RegExp(`\\b[IVXLCDM]{2,}\\s+(?:\\w+\\s+)?${PEOPLE}\\b`); // case-sensitive: "XII families"
const BUYERS = '(?:parents|families|students|guardians)';
export const CLAIMS = new RegExp([
  'wait(?:ing)?[- ]?list', 'sold[- ]out', '(?:fully|already) booked', 'booked out', `${BUYERS}\\s+(?:love|adore)`, 'loved by',
  'best[- ]?sell\\w*', 'top[- ]rated', 'highly rated', '\\brated\\b', 'limited (?:seats|spots|places)', 'seats? (?:left|filling)',
  'fill(?:s|ing)? (?:up )?fast', 'in[- ]demand', 'high demand', 'most popular', 'popular (?:with|among)',
  `${BUYERS}\\s+(?:want|wanted|are asking|asked|ask|request\\w*|are keen)`, 'asked for', 'enquir\\w*', 'guarantee\\w*',
  '\\bhurry\\b', '#1', 'number one', 'students love', 'kids love',
].join('|'), 'i');

export function claimError(text: string): string | null {
  if (QUANTITY.test(text) || ROMAN_COUNT.test(text)) return 'states a count of people we cannot know';
  if (CLAIMS.test(text)) return 'claims interest or demand we cannot know';
  return null;
}
