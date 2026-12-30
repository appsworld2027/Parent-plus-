// Hindi letters shown as English letters, and back to the first text. Only the look changes: the words that are kept stay as the engine or the founder wrote them.
import { places } from '../../../supabase/functions/review-words/ears.ts';

const CONSONANTS: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ॹ: 'zh', ॺ: 'y', ॻ: 'g', ॼ: 'j', ॾ: 'd', ॿ: 'b' };
/** With a dot below. */
const DOTTED: Record<string, string> = { क: 'q', ज: 'z', फ: 'f', ग: 'g' };
const VOWELS: Record<string, string> = { अ: 'a', ऄ: 'a', ॲ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri', ॠ: 'ri', ऌ: 'li', ॡ: 'li', ऍ: 'e', ऎ: 'e', ए: 'e', ऐ: 'ai', ऑ: 'o', ऒ: 'o', ओ: 'o', औ: 'au', ॐ: 'om', ॳ: 'o', ॴ: 'o', ॵ: 'au', ॶ: 'u', ॷ: 'u' };
const SIGNS: Record<string, string> = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'ॄ': 'ri', 'ॢ': 'li', 'ॣ': 'li', 'ॅ': 'e', 'ॆ': 'e', 'े': 'e', 'ै': 'ai', 'ॉ': 'o', 'ॊ': 'o', 'ो': 'o', 'ौ': 'au', 'ॎ': 'e', 'ॏ': 'au', 'ऺ': 'o', 'ऻ': 'o', 'ॕ': 'e', 'ॖ': 'u', 'ॗ': 'u' };
/** Small words that everybody writes in another way than their letters say. */
const USUAL: Record<string, string> = { में: 'mein', मैंने: 'maine', यह: 'yeh', वह: 'woh' };
/** `open`: the short a that Hindi does not write; it may be silent. */
type Syllable = { on: string; vowel: string; open: boolean; nasal: boolean; breath: string };

function hindiWord(raw: string): string {
  const word = raw.normalize('NFC'); if (USUAL[word]) return USUAL[word];
  const all: Syllable[] = [], letters = [...word];
  letters.forEach((c, i) => {
    const last = all[all.length - 1], digit = '०१२३४५६७८९'.indexOf(c);
    if (digit >= 0) all.push({ on: String(digit), vowel: '', open: false, nasal: false, breath: '' });
    else if (CONSONANTS[c]) all.push({ on: (letters[i + 1] === '\u093C' && DOTTED[c]) || CONSONANTS[c], vowel: 'a', open: true, nasal: false, breath: '' });
    else if (VOWELS[c]) all.push({ on: '', vowel: VOWELS[c], open: false, nasal: false, breath: '' });
    else if (c === '\u094D') { if (last) { last.vowel = ''; last.open = false; } }
    else if (SIGNS[c]) { if (last?.open) { last.vowel = SIGNS[c]; last.open = false; } else all.push({ on: '', vowel: SIGNS[c], open: false, nasal: false, breath: '' }); }
    else if ('ंँऀ'.includes(c)) { if (last) { last.nasal = true; last.open = false; } } else if (c === 'ः') { if (last) { last.breath = 'h'; last.open = false; } }
  });
  // The short a is silent at the end of a word ("dost"), but not behind two consonants that need it ("mitra"); and between two spoken syllables ("kamra").
  const end = all[all.length - 1], prior = all[all.length - 2];
  if (end?.open && prior && !((prior.vowel === '' && prior.on !== '' && /^[yrlv]$/.test(end.on)) || (end.on === 'y' && prior.vowel === 'i'))) { end.vowel = ''; end.open = false; }
  for (let i = all.length - 2; i > 0; i--) if (all[i].open && all[i - 1].vowel && all[i + 1].on && all[i + 1].vowel) { all[i].vowel = ''; all[i].open = false; }
  return all.map((s, i) => {
    const next = all[i + 1], before = all[i - 1]; let on = s.on, vowel = s.vowel;
    if (on === 'j' && !vowel && next?.on === 'n' && letters.includes('ञ')) on = 'g'; else if (on === 'n' && before?.on === 'j' && !before.vowel && letters.includes('ञ')) on = 'y';
    if (vowel === 'aa' && ((!next && !s.nasal) || (next && !next.on))) vowel = 'a'; if (vowel === 'ee' && (!next || !on)) vowel = 'i'; if (vowel === 'oo' && !next && !s.nasal) vowel = 'u';
    return on + vowel + (s.nasal ? (/^[pbm]/.test(next?.on ?? '') ? 'm' : 'n') : '') + s.breath;
  }).join('');
}
/** Hindi letters and numerals as English ones; everything else, stops too, stays letter for letter. */
export const asEnglish = (text: string): string => text.replace(/[\u0900-\u0963\u0966-\u096F\u0971-\u097F]+/g, hindiWord);

/** What was typed while English letters were shown: each word that still reads as it was shown gets its first letters back. */
export function keepLetters(first: string, typed: string): string {
  const own = first.split(/\s+/).filter(Boolean), now = typed.split(/\s+/).filter(Boolean), at = places(now, own.map(asEnglish)); return now.map((w, i) => (at[i] >= 0 ? own[at[i]] : w)).join(' ');
}
