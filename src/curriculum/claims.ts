// Shared honest-copy claim list (PRD P3, P4; QA on #448 and #460). Owner: V4+ lane L6. Used by the Growth Engine
// (src/possibilities copyClaimError and its pack lint); exported from src/curriculum/index.ts so the pack copy guard
// (src/curriculum/guards.ts, L7) can adopt it; guards.ts does not import it yet. Text is folded first (src/coachpage
// foldText: invisible characters, odd spaces, accents, lookalike letters, other-script digits) and whitespace collapsed;
// Devanagari is matched on the unfolded text because folding strips its vowel signs.
import { foldText } from '../coachpage';
// Blocks: any count or quantity of people (digits, "500+", words, misspellings, Roman numerals, vague quantifiers) and
// demand, sales, urgency, rating or result claims. Allows honest wording such as "Children want to move", "Keen learners
// club", "Popular games like tag", "Ages 6-8", "Age 5+ children".

export const PEOPLE = '(?:parents?|famil(?:y|ies)|students?|learners?|child(?:ren)?|kids?|people|coaches|members|enquiries|requests)';
const NUMBER_WORDS = [
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve?', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy',
  'eighty', 'ninety', 'hundreds?', 'thousands?', 'dozens?', 'scores?', 'twelv\\w*', 'thirt\\w*', 'fourt\\w*', 'fift\\w*',
  'sixt\\w*', 'sevent\\w*', 'eight\\w*', 'ninet\\w*', 'twent\\w*', 'hundr\\w*', 'thous\\w*',
];
const QUANTIFIERS = [
  'a lot of', 'lots of', 'a few', 'few', 'several', 'many', 'most', 'numerous', 'countless', 'plenty of', 'tons of', 'a number of',
  'loads of', 'a handful of', 'handful of', 'every', 'all(?: the)?', 'half(?: of)?(?: the)?', 'some', '(?:the )?majority of',
  'a couple of', 'couple of', 'heaps of', 'hordes of', 'crowds of',
];
// "<quantity> [of] [the] [one adjective] <people>"
const QUANTITY = new RegExp(`\\b(?:${[...NUMBER_WORDS, ...QUANTIFIERS].join('|')})\\s+(?:of\\s+)?(?:the\\s+)?(?:\\w+\\s+)?${PEOPLE}\\b`, 'i');
// Digits before people ("500+ parents", "1,200 learners", "Class 30 students"), except an age ("Age 5+ children").
const DIGIT_COUNT = new RegExp(`(?<!\\bages?\\s{1,3}(?:\\d+\\s*[-–]\\s*)?)(?<![\\d,])\\d[\\d,]*\\s*\\+?\\s+(?:\\w+\\s+)?${PEOPLE}\\b`, 'i');
// Roman numerals before people, any case ("XII families", "xii families"); "mix" is a word, not 1009.
const ROMAN = /\b(?!mix\b)(?=[mdclxvi]{2,}\b)m{0,3}(?:cm|cd|d?c{0,3})(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})\b/i;
const ROMAN_COUNT = new RegExp(`${ROMAN.source}\\s+(?:\\w+\\s+)?${PEOPLE}\\b`, 'i');
const ANY_PEOPLE = '(?:parents|families|students|guardians|children|kids|learners)';
const BUYERS = '(?:parents|families|students|guardians)';
export const CLAIMS = new RegExp([
  // demand and waiting
  'wait(?:ing)?[- ]?list', 'sold[- ]?out', 'always (?:full|booked)', '(?:fully|already) ?booked', 'booked out', 'almost full', 'filling up', 'in[- ]demand', '\\bdemand\\b',
  'most popular', 'popular (?:with|among)', `${BUYERS}\\s+(?:want|wanted|are asking|asked|ask|request\\w*|are keen)`, 'asked for', 'enquir\\w*',
  // love, praise, trust, ratings, awards, results
  `${ANY_PEOPLE}\\s+(?:love|loves|adore|adores|rave|raves|recommend\\w*)`, 'loved by', 'trusted by', 'award[- ]winning', '\\bcertified\\b',
  'best[- ]?sell\\w*', '\\brated\\b' /* covers top-rated, highly rated */, 'five[- ]star', '\\b\\d[- ]star', '★', 'best (?:coach|tutor|teacher|class|classes|academy)\\b',
  '\\bbest in\\b', 'proven',
  // ranking and favourites (QA round 2 on #460): word-bounded so "top of the mat", "tabletop", "your favourite animal" stay honest
  '\\btop\\s+(?:\\d+\\s+)?(?:coach(?:es)?|tutors?|teachers?|class(?:es)?|academ(?:y|ies)|choice|pick|programmes?|programs?|courses?|schools?)\\b', '\\bin the top\\b',
  `(?:${ANY_PEOPLE}|everyone|local)['’]?s?\\s+favou?rite`, 'favou?rite (?:of|among|with)\\b', '\\bfavou?rite (?:coach|tutor|teacher|class|academy)\\b',
  'most[- ]loved', 'loved locally', 'locally loved', '\\bguaranteed\\b', '\\bguarantee(?:s)?\\b(?!\\s+(?:everyone|every|each)\\b)', 'trending', '\\bviral\\b', '#1', 'number one',
  // ranking, offers and fame (D-V4P-L5-06 gaps closed by L9, 15 Dec): "No.1 coach", "Best art teacher", "first choice of families", "20% off", "free trial", "India's leading tutor"
  '\\bno\\.?\\s?1\\b', '\\bbest (?:[a-z]+ ){0,2}(?:coach|tutor|teacher|class|classes|academy)\\b', '\\b(?:first|top|only|number one) choice (?:of|for|among)\\b', '\\d+\\s?(?:%|percent) off', '\\bfree (?:trial|demo)\\b',
  "\\b(?:renowned|famous|celebrated|reputed|well-known) (?:[a-z]+ ){0,2}(?:coach|tutor|teacher|academy|institute|school|trainer)\\b", "['’]s (?:leading|foremost|premier)\\b", '\\bleading (?:coach|tutor|teacher|academy|institute|school)\\b',
  // scarcity and urgency
  'limited (?:seats|spots|places|time|offer)', 'last (?:few )?(?:seats|spots|places)', 'only (?:\\w+ )?(?:seats|spots|places)', 'only a few', '\\bfew left\\b',
  'seats? (?:left|filling)', 'fill(?:s|ing)? (?:up )?fast', 'selling fast', 'book now', 'enrol+ now', 'sign up now', 'last chance', '\\bhurry\\b', 'act now',
].join('|'), 'i');

// Hindi and Hinglish (P137 on #475): Devanagari number or quantity words before people, demand and waiting words.
// No \b around Devanagari (JS word boundaries are ASCII-only); Latin Hinglish words are word-bounded.
const HI_QUANTITY = '(?:एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस|ग्यारह|बारह|पंद्रह|बीस|तीस|चालीस|पचास|सौ|हज़ार|हजार|कई|बहुत|सभी|ज़्यादातर|ज्यादातर)';
const HI_PEOPLE = '(?:लोग|माता-पिता|अभिभावक|बच्चे|बच्चों|परिवार|छात्र)';
const HI_COUNT = new RegExp(`${HI_QUANTITY}\\s+(?:\\S+\\s+)?(?:${HI_PEOPLE}|${PEOPLE}\\b)`, 'i');
const HI_CLAIMS = /माँग|मांग|डिमांड|इंतज़ार|इंतजार|कमाई|गारंटी|आमदनी|मुनाफ़ा|मुनाफा|(?:पक्की|पक्का)\s*(?:आमदनी|कमाई|मुनाफ़ा|मुनाफा|पैसा|पैसे)|\b(?:maang|mang rahe|demand hai|kamai|kamao|intezaar|intezar|pakka paisa|pakki (?:aamdani|kamai)|paise hi paise|munafa|aamdani)\b|\b(?:bahut|kai|sab|saare) (?:log|parents|bachche|families)\b|\blog\b[^.]{0,20}\b(?:maang|dhoondh|pooch|intezaar)\w*/i;
// Income promises and demand near the coach (P137 on #475), word-bounded so "Earn a sticker" stays honest.
const INCOME_DEMAND = new RegExp([
  '\\bearn(?:s|ed|ing)? (?:more|money|extra|income|big|well|lakhs?|crores?|₹|rs\\.?\\s?\\d|\\d)', '\\b(?:extra|more|monthly|steady|guaranteed|passive) (?:income|earnings|money)\\b',
  '\\bincome\\b', '\\bprofit(?:s|able)?\\b', '\\bmake money\\b', '\\bsure to (?:fill|sell)\\b', '\\bsell(?:s|ing)? out\\b', '\\bfull house\\b',
  '\\b(?:near you|in your area|around you)\\b', `\\b${ANY_PEOPLE}\\s+nearby\\b`, `\\bnearby\\s+${ANY_PEOPLE}\\b`, '\\b(?:are )?(?:looking|searching) for (?:this|you|a coach|classes)\\b',
  `\\b${ANY_PEOPLE}\\s+(?:are\\s+)?waiting\\b`,
].join('|'), 'i');

const INVISIBLE = /[\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
// Latin rules see the folded text (hyphen-like characters made '-', whitespace runs one space), so "Guar\u200Banteed",
// "Top\u00A0rated", "Top\u2011rated", Cyrillic "Surе" and "Top ratéd" match like their plain forms.
const fold = (text: string) => foldText(text).replace(INVISIBLE, '').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, ' ').trim();
const raw = (text: string) => String(text ?? '').normalize('NFC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();

export function claimError(text: string): string | null {
  const hi = raw(text), t = fold(text);
  if (HI_COUNT.test(hi)) return 'states a count of people we cannot know';
  if (HI_CLAIMS.test(hi) || HI_CLAIMS.test(t) || INCOME_DEMAND.test(t)) return 'claims interest, demand, praise or urgency we cannot know';
  if (QUANTITY.test(t) || DIGIT_COUNT.test(t) || ROMAN_COUNT.test(t)) return 'states a count of people we cannot know';
  if (CLAIMS.test(t)) return 'claims interest, demand, praise or urgency we cannot know';
  return null;
}
