// When two words are one word: the page says "the same sound in another spelling or other letters counts as right". One rule for tab b (score.ts) and tab d (doubt/doubts.ts).
// How a word sounds comes from the app's own names.ts. That was made for names; everyday words need a little more, and really different short words (ne and na, hai and hain, काम and कम) must stay two.
import { soundsLike } from '../../../supabase/functions/_shared/review/names.ts';

const tidy = (w: string) => w.normalize('NFD').replace(/\u093C/g, '').replace(/ँ/g, 'ं').normalize('NFC').toLowerCase();
/** A word in English letters and the only words in Hindi letters it may be: where the sound alone says too much ("ka" is not "कह") or too little ("mein" is "में"). */
const ONLY = new Map(('a अ ए|aap आप|and एंड ऐंड एण्ड|an एन ऐन अन|are आर|as एज ऐज|at एट ऐट|ab अब|activity एक्टिविटी|all ऑल|balance बैलेंस|ball बॉल|be बी|but बट|by बाय बाई|colour कलर|color कलर|confident कॉन्फिडेंट|do दो डू|focus फोकस|for फॉर फोर|game गेम|go गो|group ग्रुप|hai है|hain हैं|he ही|her हर|hi ही हाय|his हिज|hu हूं'
  + '|hum हम|in इन|is इस इज|it इट|ka का|kaam काम|kal कल|kam कम काम|kyu क्यों|kyun क्यों|mai मैं|main मैं|me में मे मी|mein में|my माय माई|na ना न|no नो|of ऑफ ऑव|on ऑन|or और ऑर|practice प्रैक्टिस|practise प्रैक्टिस|she शी|so सो|sound साउंड|teacher टीचर|the थे द दी दि|they दे|time टाइम|to तो टू टु|tum तुम|up अप|us उस अस'
  + '|vah वह|vo वो वह|voh वो वह|was वाज वॉज|warm वार्म|we वी|were वर|with विद विथ|wo वो वह|woh वो वह|ya या|yah यह|ye ये यह|yeh ये यह|you यू').split('|').map(l => { const [w, ...forms] = l.split(' '); return [w, new Set(forms.map(tidy))] as const; }));
/** English words whose u Hindi writes as अ: "jump" is "जंप". */
const SHORT_U = new Set('bus club cup drum drums fun hug hugs jump jumped jumping jumps just lunch much must number rug run runner running runs stuck such under'.split(' '));
/** Two c are one, and the a that is spoken before a vowel standing alone ("गई" is "gayi"). */
const sound = (w: string) => soundsLike(w.replace(/c+h+/g, 'ch').replace(/(?<=[\u0915-\u0939])(?=[इईएउऊओ])/gu, 'अ')).replace(/^nahin$/, 'nahi');
/** Hindi does not write which short a inside a word is silent: "गिरने" is "girne", "चलकर" is "chalkar". Every way to read it; the last letter keeps what stands before it. */
function readings(hindi: string): string[] {
  let all = ['']; const c = [...hindi], letter = (x?: string) => !!x && /[\u0915-\u0939]/.test(x);
  c.forEach((x, i) => { const may = all.length < 16 && i > 0 && letter(x) && letter(c[i + 1]) && i + 2 < c.length; all = all.flatMap(r => (may ? [r + x, `${r}${x}\u094D`] : [r + x])); });
  return all.map(sound);
}
const lettersOf = (w: string) => (/\p{Script=Latin}/u.test(w) ? 'latin' : /\p{Script=Devanagari}/u.test(w) ? 'hindi' : 'other');
/** Written in the letters of two languages. */
export const otherLetters = (a: string, b: string): boolean => lettersOf(a) !== lettersOf(b);

function across(latin: string, hindi: string): boolean {
  const only = ONLY.get(latin); if (only) return only.has(hindi);
  // What the sound of names.ts lets fall: "naya" is not "ना", "ka" not "कह", "kaam" not "कम".
  if (/aya/.test(latin) !== /(?<=[अआा\u0915-\u0939])या/u.test(hindi) || (/ह$/.test(hindi) && !/h$/.test(latin)) || (hindi.length < 3 && /aa/.test(latin) && !/[आा]/.test(hindi))) return false;
  const said = readings(hindi).filter(Boolean), as = [latin, /* beam, team */ latin.replace('ea', 'ee'), ...(SHORT_U.has(latin) ? [latin.replace('u', 'a')] : [])]; return as.some(l => said.includes(sound(l)));
}
/** Asked for every word against every word, and again with each letter typed. */
const known = new Map<string, boolean>();
export function sameWord(x: string, y: string): boolean {
  if (x === y) return true; const key = `${x}\n${y}`; let is = known.get(key); if (is === undefined) { if (known.size > 200_000) known.clear(); known.set(key, (is = compared(x, y))); } return is;
}
function compared(x: string, y: string): boolean {
  const a = tidy(x), b = tidy(y); if (a === b) return true;
  if (!otherLetters(a, b)) return a.length > 2 && b.length > 2 && sound(a) === sound(b);
  const [l, h] = lettersOf(a) === 'latin' ? [a, b] : [b, a]; if (lettersOf(l) === 'latin' && lettersOf(h) === 'hindi') return across(l, h);
  const s = sound(a); return !!s && s === sound(b);
}
