// THE rule for a line to a parent, one for every script (P432, 29 Dec 2026): it goes on its own only when every word is accounted for, as this child or as a word known to be nobody's. Any other word is asked about, and the coach decides.
// No list can hold every name and no list can hold every ending, so neither is looked for. A word missing in the lists, or a script without one (Tamil, Telugu and others), costs a question; it lets no name through.
import { ENDINGS, EVERYDAY_ENGLISH, PLAIN_ENGLISH, SMALL_WORDS } from '../../shared/childNames';
import { alsoAName, calledToo, endingWritten, ofAClass, soundsLike } from '../../../supabase/functions/_shared/review/names';
import { ENGLISH, OF_A_CLASS } from './english';
import { BENGALI, BENGALI_THINGS, HINDI, plainly, type Everyday } from './everyday';
import { CALLED_IN_HINDI, CALLED_LIKE_A_WORD, ENGLISH_MORE, HINGLISH } from './more';
import { IN_INDIAN, IN_LATIN } from './withdrawn';

const set = (s: string): ReadonlySet<string> => new Set(s.split(' '));
const WORD = /[\p{L}\p{M}]+/gu, UNSEEN = /[\u00AD\u200B-\u200F\u2060-\u2064\uFEFF]/gu, DEVANAGARI = /[\u0900-\u097F]/, BENGALI_LETTERS = /[\u0980-\u09FF]/, GUJARATI = /[\u0A80-\u0AFF]/, LATIN = /^\p{Script=Latin}+$/u;
/** English and Hindi words that children are called too: with a capital inside a sentence they are asked about. Small, the place decides (maybeSomebody). */
const ALSO_NAMES = set('major harsh zara kamal sargam deep lay taal tal sur raag geet dhun ray dip chase cliff amber crystal noble storm star sterling rusty honey harmony charity trinity chip penny pearl gem jay daisy olive violet ginger hunter carter cooper mason taylor parker fisher roman lane brook river heath reed stone jasmine melody aria viola haven journey phoenix navy sari kit bunny teddy buddy junior cherry candy sugar guru man sage van zeal victor miles christian frank gene harry jack jean bill bob dick don drew terry wade warren dean earl duke baron bishop champion prince princess king queen angel dawn sunny lucky happy grace hope faith joy rose lily iris ruby jade ivy will mark art ash sky dream love sweety pinky golden goldie silky rocky max rob pat nick grant guy rich robin sandy patience constant destiny eve noel sangeet himmat vishwas dhyan utsah josh swar laya');
/** Hindi doings that are names as well (Mili, Sunny, Rakhi): somebody where only somebody stands. */
const DOING_OR_NAME = set('मिली मिले सुनी बनी रखी जीता हंसा गिनी खिली मानी सजा सजी जानी मीना जया मिला खिला खिल सजाई चली हंस फूल निखार रम जान गुण किया लिया रहा जीत'), CLOSES = /^\s*(?:$|[.,!?;:।\n]|(?:है|हैं|था|थी|थे|हो|हुआ|हुई|गया|गई|गए|रहा|रही|रहे|जाए|और|तो|कि|लेकिन|पर|फिर|जब|क्योंकि|इसलिए|नहीं|भी|ही|कर)(?![\p{L}\p{M}]))/u, LATIN_DOING = set('kiya liya diya raha mila'), LATIN_CLOSES = /^\s*(?:$|[.,!?;:\n]|(?:hai|hain|tha|thi|the|ho|hua|hui|gaya|gayi|raha|jaye|aur|to|toh|ki|lekin|par|phir|jab|kyunki|isliye|nahi|bhi|hi|kar)(?!\p{L}))/iu, ONE_BEFORE = /(?:^|[.,!?;:।]|(?<![\p{L}\p{M}])(?:और|जब|तो|कि|लेकिन|अगर|फिर))\s*$/u, ONE_BEHIND = /^\s*(?:ने|को|का|की|के|से|और|भी)(?![\p{L}\p{M}])/u;
/** Said like a Hindi word, and a name in Latin letters. */
const NOT_BY_SOUND = set('harsh zara kamal kamaal khushi mira meera sara tara mina mili milly mily rakhi sunny sunni bunny bani bunni jita jeeta geeta gita hansa gini jaya jia jiya kia kiya dia diya lia liya aya maya rohan ravi hari hari lal lali neela nila neeli hira heera sona mona soni rani raja anu manu tanu sonu monu golu chintu pinky lily ali aru ila isha');

/** Said like a name of another language, and in Indian letters only ever the word (खेल, मिट्टी). As `plainly` writes them. */
const ONLY_WORDS = set('इंसान उम्मीद किनारा डरा माह लड्डू हवा खाली मां खेल मिट्टी काला पाठ कहानी तरह स्तर मोटी गेम'), nameToo = (w: string): boolean => calledToo(w) && !ONLY_WORDS.has(plainly(w));
const CALLED = new Set([...CALLED_IN_HINDI.trim().split(/\s+/), ...IN_INDIAN.trim().split(/\s+/).map(plainly)]), WITHDRAWN = new Set(IN_LATIN.trim().split(/\s+/));
const fits = (w: string, s: Everyday): boolean => { if (CALLED.has(w)) return false; if (s.words.has(w)) return true; for (let n = w.length; n > 0; n--) { const b = w.slice(0, n), e = w.slice(n); if ((s.stems.has(b) && s.tails.test(e)) || (s === HINDI && n > 2 && s.onThing!.test(e) && [b, `${b}ा`, `${b}ी`].some(x => s.words.has(x)))) return true; } return false; };
const aThing = (w: string): boolean => { if (CALLED.has(w)) return false; for (let n = w.length; n > 1; n--) if (BENGALI_THINGS.has(w.slice(0, n)) && (n === w.length || BENGALI.onThing!.test(w.slice(n)))) return true; return false; };
/** How a Hindi word is said when it is written in Latin letters: "usko" and उसको, "rehta" and रहता are one. */
const said = (w: string): string => soundsLike(w).replace(/ei/gu, 'e').replace(/aye/gu, 'ae').replace(/eh/gu, 'ah').replace(/(?<=[aeiou][^aeiou])a(?=[^aeiou]+[aeiou])/gu, '');
let hindi: { words: ReadonlySet<string>; doings: ReadonlySet<string>; tails: ReadonlySet<string>; called: ReadonlySet<string>; /** The longer ones however they are written. */ calledLong: ReadonlySet<string> } | null = null;
/** Made at the first line in Latin letters, not when the app opens. */
const inLatin = () => (hindi ??= { words: new Set([...[...HINDI.words, ...HINDI.both.keys()].map(said), ...HINGLISH.trim().split(/\s+/).map(said), ...['मेरी', 'रोज'].map(said) /* in Hindi letters also Mary and Rose, so asked about there */]), doings: new Set([...HINDI.stems].map(said)), tails: new Set('ा ी े ो ता ती ते ना ने नी कर के या यी ये ई ए ें एं ेगा ेगी ेंगे एगा एगी एंगे'.split(' ').map(t => (/^\p{M}/u.test(t) ? said(`क${t}`).slice(1) : said(`का${t}`).slice(2)))), called: new Set([...NOT_BY_SOUND, ...CALLED_LIKE_A_WORD.trim().split(/\s+/)]), calledLong: new Set([...NOT_BY_SOUND, ...CALLED_LIKE_A_WORD.trim().split(/\s+/)].filter(w => w.length > 5).map(said)) });
/** "Bahut", "khela": a Hindi word in small Latin letters, as it is said, and nobody is called so. */
export const saidInHindi = (k: string): boolean => {
  if (!/^\p{Ll}/u.test(k) || !LATIN.test(k)) return false; const h = inLatin(), s = said(k); if (h.called.has(k) || h.calledLong.has(s) || calledToo(k) || alsoAName(k)) return false; if (h.words.has(s)) return true;
  for (let n = s.length; n > 1; n--) if (h.doings.has(s.slice(0, n)) && (n === s.length || h.tails.has(s.slice(n)))) return true; return false;
};
const MORE = new Set(ENGLISH_MORE.trim().split(/\s+/)), english = (k: string): boolean => ENGLISH.has(k) || OF_A_CLASS.has(k) || MORE.has(k);
/** "Drums", "stories", "politely", "stopped": the word without its ending is known. */
const TAILS: [RegExp, string[]][] = [[/s$/, ['']], [/es$/, ['']], [/ed$/, ['', 'e']], [/ing$/, ['', 'e']], [/ly$/, ['', 'le']], [/er$/, ['', 'e']], [/est$/, ['', 'e']], [/ie[sdr]$/, ['y']], [/iest$/, ['y']], [/ily$/, ['y']], [/ness$/, ['']], [/(.)\1(?:ed|ing|er|est)$/, ['$1']]];
const formed = (k: string, known: (w: string) => boolean): boolean => TAILS.some(([re, to]) => re.test(k) && to.some(t => { const b = k.replace(re, t); return b.length > 2 && b !== k && known(b); }));

/** Everyday English, small and exactly so. */
const SMALL = new Set([...SMALL_WORDS, ...PLAIN_ENGLISH, ...EVERYDAY_ENGLISH]), GAVE = set('diya diye liya liye kiya gaya'), GLADLY = /^(?:khushi|shanti)$/u, GLADLY_DONE = /^\s+se\s+(?:khel|gaa|naach|nach|kood|daud|bol|has|kiya|kar)/iu;
/** "Asha", "kiran", "tara": children are called so, and it is no everyday word of the line's language. Such a word excuses itself nowhere (P444, 29 Dec 2026): the place is too weak a proof ("aur asha dono", "the same as khushi"). */
const calledSo = (k: string, after: string, plain: (w: string) => boolean): boolean => (calledToo(k) || alsoAName(k)) && !english(k) && !SMALL.has(k) && !ALSO_NAMES.has(k.replace(/^dhyaa/u, 'dhya')) && !ofAClass(k) && !plain(k) && !GAVE.has(k) && !(GLADLY.test(k) && GLADLY_DONE.test(after));

/** Hindi doings that are names as well: somebody only where somebody stands ("ध्यान से सुनी" is heard, "सुनी ने" is Suni). */
export const justDone = (raw: string, before: string, after: string): boolean => DOING_OR_NAME.has(plainly(raw)) && !ONE_BEFORE.test(before) && !ONE_BEHIND.test(after);

/** A word of these lists: nobody is called so. For the older rules about the place of a word, too. */
export const everyday = (raw: string): boolean => { const w = raw.normalize('NFC'); return LATIN.test(w) ? english(w.toLocaleLowerCase()) : DEVANAGARI.test(w) ? !DOING_OR_NAME.has(plainly(w)) && !nameToo(w) && fits(plainly(w), HINDI) : BENGALI_LETTERS.test(w) && (fits(plainly(w), BENGALI) || aThing(plainly(w))); };
/** A word that is a name too, where the rest of the line says it is the word: "ध्यान दिया". Undefined: no such word. */
export function theWord(raw: string, after: string): boolean | undefined { const w = plainly(raw), rest = (DEVANAGARI.test(w) ? HINDI : BENGALI).both.get(w); return rest?.test(plainly(after).trimStart()) ?? undefined; }

/** "रेहान ने मेरी मदद की", "रेहान ने ध्यान दिया": right behind "ने" and with its doing at the end of the clause, "my" and "gave", also when a Mary or a Diya is on the list. Anywhere else they are asked about (P445). */
const MY_HELP = /^\s+मदद\s+की(?=\s*(?:$|[.,!?;:।\n]|(?:है|थी)(?![\p{L}\p{M}])))/u, NE = /(?<![\p{L}\p{M}])ने\s+$/u, GAVE_HEED = /(?<![\p{L}\p{M}])ने\s+(?:(?:बहुत|अच्छा|पूरा|खूब)\s+)?ध्यान\s+$/u, GAVE_ENDS = /^\s*(?:$|[.,!?;:।\n]|(?:है|था|और)(?![\p{L}\p{M}]))/u;
export const onlyTheWord = (raw: string, before: string, after: string): boolean => { const w = plainly(raw); return (w === 'मेरी' && NE.test(before) && MY_HELP.test(after)) || (w === 'दिया' && GAVE_HEED.test(before) && GAVE_ENDS.test(after)); };

/** The line for the older rules about places: what is proved to be a word there stands as a ball, which nobody is called. */
export const settled = (text: string): string => text.replace(WORD, (w, at: number) => (theWord(w, text.slice(at + w.length)) || onlyTheWord(w, text.slice(0, at), text.slice(at + w.length)) ? 'गेंद' : w)).replace(/(?<!\p{L})(dhy|p?y|ar?)aa(?=[a-z])/giu, '$1a').replace(/(?<!\p{L})aaraam(?!\p{L})/giu, 'aaram');

/** The first word of the line nobody accounts for, or null. `other`: what the rest of the app knows to be nobody's. Gujarati has its own rule of the same kind (gujarati.ts). */
export function unaccounted(line: string, own: string, other: (word: string) => boolean, /** Everyday words of a class that stay the word, though children are called so too. */ plain: (word: string) => boolean = () => false): string | null {
  const text = line.replace(UNSEEN, '').normalize('NFC'); if (GUJARATI.test(text)) return null;
  const mine = new Set(own.split(/[^\p{L}\p{M}]+/u).filter(p => [...p].length > 1).map(soundsLike)), me = (w: string) => mine.has(soundsLike(w)) || ENDINGS.some(e => { const at = endingWritten(w, e); return at > 0 && mine.has(soundsLike(w.slice(0, at))); });
  for (const m of text.matchAll(WORD)) {
    const w = m[0], before = text.slice(0, m.index), after = text.slice(m.index + w.length), starts = !before.trim() || /[.!?।\n]\s*$/.test(before); if ([...w].length < 2 || me(w)) continue;
    if (LATIN.test(w)) {
      if ((/^surya$/iu.test(w) && /^\s+namaskar/iu.test(after)) || /(?<!\p{L})raaga?\s+$/iu.test(before) || (/^raaga?$/iu.test(w) && /^\s+\p{Lu}/u.test(after))) continue; // "Raag Yaman"
      const k = w.toLocaleLowerCase(), known = (x: string) => english(x) || other(x); if (/['’]$/.test(before) && k.length < 3) continue;
      if (/^\p{Lu}/u.test(w) && w !== w.toLocaleUpperCase() && !starts && ALSO_NAMES.has(k)) return w;
      if (WITHDRAWN.has(k) || (LATIN_DOING.has(k) && !(/^\p{Ll}/u.test(w) && before.trim() && LATIN_CLOSES.test(after))) || calledSo(k, after, plain)) return w;
      if (known(k) || ALSO_NAMES.has(k) || alsoAName(k) || formed(k, known) || (!(/^\p{Lu}/u.test(w) && !starts) && saidInHindi(k))) continue; return w;
    }
    const p = plainly(w), is = DEVANAGARI.test(w) ? HINDI : BENGALI_LETTERS.test(w) ? BENGALI : null; if (!is) return w; if (onlyTheWord(w, before, after)) continue;
    if (is.both.has(p)) { if (theWord(w, after)) continue; return w; }
    if (DOING_OR_NAME.has(p) || (nameToo(w) && fits(p, is))) { if (ONE_BEFORE.test(before) || ONE_BEHIND.test(after) || (DOING_OR_NAME.has(p) && !CLOSES.test(after))) return w; continue; }
    if (fits(p, is) || (is === BENGALI && aThing(p)) || (is === HINDI && !CALLED.has(p) && other(w) && !calledToo(w) && !alsoAName(w))) continue;
    return w;
  }
  return null;
}
