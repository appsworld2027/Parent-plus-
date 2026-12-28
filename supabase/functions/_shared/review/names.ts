// Children's names never go to an AI service: "Mira was brave" goes out as "Child A was brave", and what comes back gets the names again (10-V6.6-CHANGES 6.4).
// The default is to hide (P314, 28 Dec 2026): a word that equals or sounds like a listed name, in either script and with an ending, never goes out, also where it is an ordinary word. No guess about grammar lets it through.
// Everything hidden is put back as the coach said it, so hiding too much costs little.
// Two children it could be, or a name that is not on the list: a label too, and the app asks who is meant. Nobody is guessed.
// Not found, and said so: a nickname the app does not know in small letters or in an Indian script; a name the speech service wrote as another word.
import type { AiChild } from './contract.ts';
import { ENDINGS, EVERYDAY_ENGLISH, ORDINARY, PLAIN_ENGLISH, SMALL_WORDS, TAILS } from './words.ts';

const words = (s: string) => new Set(s.split(' '));
/** Names that are also words, in English, in Hindi written in Latin letters and in Hindi: the child only where they stand like a name. The English ones are those of voice-draft/splitByChild.ts. */
const EVERYDAY = words('an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter '
  + 'april august sunday monday friday star angel lucky happy honey sweety baby prince king queen dance ball run sun moon sea '
  + 'diya kiya liya jaya gaya aya mera meri mere tera asha sona man mann jeet khel khushi shanti raj dil jal nadi hawa chand tara din raat kal aaj ab sab hum tum aap main ye yeh vo woh wo jo ek do teen char suman kiran '
  + 'दिया किया लिया जया गया आया मेरा मेरी मेरे तेरा आशा सोना मन जीत खेल खुशी ख़ुशी शांति राज दिल जल नदी हवा चाँद चांद तारा दिन रात कल आज अब सब हम तुम आप मैं ये यह वो वह जो एक दो तीन चार सुमन किरण');
const PEOPLE_DO = words('was is did didn cried cries liked likes jumps runs hops hopped plays sang drew does doesn has had hasn needs need needed got seemed seems found loved loves enjoyed enjoys helped helps tried tries struggled struggles ran made makes kept felt looked looks became joined learned learnt worked played jumped landed walked balanced forgot asked told said came went sat stood listened lost stayed showed finished could couldn wasn isn wants wanted ne ko ka ki ke se ने को का की के से');
const AND = words('and aur bhi with और भी');
const BEFORE_PEOPLE = words('and with for to by from asked told gave helped help let paired like aur hit kicked pushed bit slapped touched grabbed smacked tripped kissed hurt');
const MONTHS = words('may june april august sunday monday friday'), BEFORE_TIME = words('in on by until till since this next last from of');
/** Written large at the start of a sentence, or anywhere, and nobody's name. */
const NOBODY = words('today tomorrow yesterday everyone everybody nobody someone somebody anyone children child kids kid girls boys class classes some most many few both they this that these those the there then here it we he she you i all one two three four five time energy warm parents parent overall pace attendance our my your his her their group team what next last first when while where who how why if but and so because also only just maybe nothing everything something each every another other others more less much half very not no yes okay ok well good great nice '
  + 'practice practise landing balance jumping running drawing colour color colouring painting singing reading reciting listening blending dribbling passing shooting stretching music game games activity activities lesson beam ball mat mats cone cones floor paper room noise phonics football gymnastics dance art skating karate chess yoga english hindi marathi tamil telugu diwali holi christmas eid lego youtube zoom google whatsapp india mumbai pune delhi monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december purple red blue green yellow orange pink black white brown grey reading writing cutting pasting clapping coach teacher sir madam mam maam didi bhaiya mummy papa mother father');

/** Found by reading the app's own lessons and notes with common Indian names as the list. */
const MORE_COMMON = ('make makes made say says away ready join need rope rise path goal sit sits suit which base deep rava tala late shaam mini sigh raga eight mate hint six dish shine bath sing sings advanced gone rest contact nail speed handwriting calligraphy roman different castling clay bat bunny whoever controlled layers acrylic whose funny sketching role tick explaining notebook flexibility quiet intermediate fee matches tabla wed fri sat tue thu read reads road roll mode main name team done saw seen move moves '
  + 'paint paints painted warm warmup threw throw maine mai humne tumne aapne sabne '
  + 'maara maari maare maaro khel khela khele khelo sang came calm she there drum red rassi maine jaldi chalo chala chali bola boli dekha dekho '
  + 'bachhon bachchon bachon khush naya naye nayi beat '
  + 'aaram karna karne karke samay dhyan sahi tarah kala sawa leta lete baat maza mazaa accha acha achha bahut thoda kaam saath sath baad pani haath hath pair phir fir abhi lekin wala wali agli agle '
  + 'वार्म हैं दस रहे रहा रही बात काला काली कला स्वर माला गीत पुल पल रोशनी मुस्कान दिशा निशान पीली लेता लेते मेंढक साथ बाद हाथ पैर काम पानी').split(' ');
/** Marks nobody sees. */
export const UNSEEN = /[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/gu;
/** Before "ने" (and "ne") stands whoever did something: mostly a name. These are the others. */
const DOERS = words('सब सबने बच्चों बच्चे बच्ची बच्चियों दोनों तीनों चारों लड़कों लड़कियों लड़के लड़की किसी हर एक सभी कुछ लोगों ग्रुप टीम क्लास टीचर कोच मैडम सर मम्मी पापा माँ पिता पेरेंट्स दूसरे दूसरों बाकी जिस उस इस उन इन मैं हम आप तुम खुद भी ही sab sabhi bachchon bachon bachche bachhe bache dono teeno kisi har ek kuch logon group team class teacher coach madam sir mummy papa dusre dusron baaki jis us is un in main hum aap tum khud bhi hi ladkon ladkiyon ladke ladki unho inho'), DOER = new Set([...DOERS].map(w => w.normalize('NFC')));
const TITLES = words('mr mrs ms miss dr sir madam shri smt');

/* ---------- how a word sounds, in Latin or an Indian script ---------- */
// The Indian blocks of Unicode run side by side: a letter is moved to its place in Devanagari first.
const SIGNS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ऎ: 'e', ऍ: 'e', ओ: 'o', औ: 'au', ऒ: 'o', ऑ: 'o', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ॆ': 'e', 'ॅ': 'e', 'ो': 'o', 'ौ': 'au', 'ॊ': 'o', 'ॉ': 'o', 'ं': 'n', 'ँ': 'n', 'ः': '', '्': '' };
const LETTERS: Record<string, string> = { क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'ch', छ: 'ch', ज: 'j', झ: 'j', ञ: 'n', ट: 't', ठ: 't', ड: 'd', ढ: 'd', ण: 'n', त: 't', थ: 't', द: 'd', ध: 'd', न: 'n', ऩ: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'b', म: 'm', य: 'y', र: 'r', ऱ: 'r', ल: 'l', ळ: 'l', ऴ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const INDIAN = /[\u0900-\u0D7F]/, BENGALI = /[\u0980-\u09FF]/;
const devanagari = (w: string) => [...w.normalize('NFD').replace(/[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC\u200C\u200D]/g, '').normalize('NFC')].map(c => { const n = c.charCodeAt(0); return n >= 0x0980 && n < 0x0D80 ? String.fromCharCode(0x0900 + ((n - 0x0900) % 0x80)) : c; }).join('').normalize('NFC');
function spelled(w: string): string {
  const all = [...devanagari(w)]; let out = '';
  all.forEach((c, i) => { const l = LETTERS[c]; if (!l) { out += SIGNS[c] ?? c; return; } const next = all[i + 1]; const joined = all[i - 1] === '\u094D'; out += l + ((next === undefined && c === 'य' && joined) || next !== undefined && (LETTERS[next] || 'ंँः'.includes(next)) ? 'a' : ''); });
  return out;
}
const norm = (s: string) => s.replace(UNSEEN, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLocaleLowerCase();
const FOLD: [RegExp, string][] = [[/^(?:ayy|aiy|iyy|iy)[ae]r$/, 'iyer'], [/ee|ie(?=.)/g, 'i'], [/oo/g, 'u'], [/ph/g, 'f'], [/ck/g, 'k'], [/chh/g, 'ch'], [/x/g, 'ks'], [/ch/g, '1'], [/sh/g, '2'], [/c(?=[eiy])/g, 's'], [/[cq]/g, 'k'], [/w/g, 'v'], [/z/g, 'j'], [/([tdbgkj])h/g, '$1'], [/m(?=[pb])/g, 'n'], [/(?<=[aeiou])y(?=[aeiou])/g, ''], [/(?<=[aeiou])h$/, ''], [/y$/, 'i'], [/(.)\1+/g, '$1']];
const sound = (w: string) => FOLD.reduce((s, [re, to]) => s.replace(re, to), INDIAN.test(w) ? spelled(w) : norm(w));
/** How a word sounds, in one way of writing for all scripts: "Meera", "Mira" and "मीरा" are one. */
export const soundsLike = sound;
/** Hindi does not write which short a is spoken ("सलमान" is Salman), and Latin often writes e for it ("वर्मा" is Verma): between the scripts long words are compared without any a. */
const bones = (s: string) => s.replace(/a/g, '');
/** Other usual ways to write what is heard: Laxmi and Lakshmi, Myra and मायरा, Aditya and आदित्य, Gyan and ज्ञान, Rose and रोज़. */
const OTHERWISE: [RegExp, string][] = [[/k[s2]+(?=[aeimv]|$)/g, 'X'], [/^(?:dny|jny?|gy|gn)/, 'G'], [/^h(?=ri)/, ''], [/(?<=[^aeiou])y(?=[^aeiouy])/g, 'ai'], [/a(?:ya|y|i)(?=[^aeiouy])/g, 'e'], [/ae(?=[^aeiou])/g, 'e'], [/a[uv](?=[^aeiou])|ou/g, 'o'], [/n(?=k)/g, 'm']];
const usual = (s: string) => OTHERWISE.reduce((t, [re, to]) => t.replace(re, to), s);
/** Names whose other usual form no rule gives: English ones in Hindi letters, and second spellings. */
const OTHER_FORM = new Map('john जॉन|michael माइकल|mary मैरी|sunny सनी|honey हनी|lucky लकी|eva ईवा|rose रोज़|bobby बॉबी|david डेविड|daniel डेनियल|joseph जोसेफ|sara सारा|angel एंजल|faith फेथ|jhanvi जान्हवी|janhvi जान्हवी|ahmed अहमद|rhea riya|anoushka anushka|gowri gauri|muhammad mohammed|zane zain|sye sai|joe jo|kyara kiara|jon john|katherine kathryn|eshan ishan|joy जॉय|jo जो|will विल|hope होप|grace ग्रेस|harry हैरी|jack जैक|tom टॉम|anna एना|maria मारिया|simon साइमन|peter पीटर|ruby रूबी|lily लिली|chris क्रिस'.split('|').flatMap(p => { const [l, h] = p.split(' '); return [[l, h.normalize('NFC')], [norm(h), l]] as [string, string][]; }));
const TAMIL = /[\u0B80-\u0BFF]/;
/** Tamil has one letter for several sounds, and adds vowels: only the consonants are compared, k with g and h, t with d, p with b and f, ch with j, s and sh. Whether a word begins with a vowel counts too. */
const forTamil = (s: string) => s.replace(/[gh]/g, 'k').replace(/d/g, 't').replace(/[bf]/g, 'p').replace(/[12j]/g, 's').replace(/(.)\1+/g, '$1').replace(/^[aeiou]/, '_').replace(/[aeiouy]/g, '');
const folded = (t: string) => FOLD.reduce((s, [re, to]) => s.replace(re, to), t);
/** "~": another usual spelling. "^": only between the scripts. */
const sounds = (w: string): string[] => {
  const s = sound(w), indian = INDIAN.test(w), all = [s, ...(BENGALI.test(w) ? [s.replace(/b/g, 'v')] : []), ...(indian ? [folded(spelled(w).replace(/aya(?=[^aeiouy])/g, 'ai'))] : [])];
  return [...new Set([...all, ...all.map(k => `~${usual(k)}`), ...all.map(k => `^${usual(indian ? k : k.replace(/e/g, 'a')).replace(/e/g, 'a')}`)])].filter(k => k.length > 2 || /^[^~^]/.test(k));
};
/** Written onto a name: in Indian scripts the app's own list, longest first; in Latin letters what coaches type. */
const JOINED = [...new Set([...ENDINGS, ...TAILS].map(e => e.normalize('NFC')))].sort((a, b) => b.length - a.length), JOINED_LATIN = ['bhaiya', 'beta', 'mein', 'bhai', 'aur', 'koo', 'kee', 'didi', 'jee', 'ben', 'ji', 'ne', 'ko', 'ka', 'ki', 'ke', 'se'];
/** Verbs that are also a name: "कर दिया" is no child. */
const GAVE = words('diya kiya liya gaya aya दिया किया लिया गया आया दी की ली');
/** Common words that sound like a name, or are one letter away from one. */
const COMMON = new Set([...SMALL_WORDS, ...PLAIN_ENGLISH, ...EVERYDAY_ENGLISH, ...ORDINARY, ...MORE_COMMON].map(w => w.normalize('NFC')));
/** Hindi words that no child is called, though they sound like a name. */
const NOT_A_NAME = words('में मे खेल खेला खेली खेले रस्सी आकार समय जी हैं दस रहे रहा रही बात काला काली पुल पल पीली लेता लेते साथ बाद हाथ पैर काम पानी वार्म मेरा मेरी करना करने करनी मीठा मीठी नीला नीली नीले नया नयी नई नए मन दिन रात कल आज सब हम तुम आप मैं');
/** An ordinary word and no name in itself: "more", "make"; "will" and "joy" only in small letters. */
const isVerb = (raw: string): boolean => GAVE.has(raw.normalize('NFC'));
const isWord = (raw: string): boolean => { const k = norm(raw); return isVerb(raw) || (INDIAN.test(raw) && NOT_A_NAME.has(raw.normalize('NFC'))) || !INDIAN.test(raw) && (COMMON.has(k) || NOBODY.has(k)) && (!EVERYDAY.has(k) || raw[0] === raw[0].toLocaleLowerCase()); };
/** Letters this rule cannot read (Urdu, Cyrillic and others): a name in them would not be found, so the sentence is not sent. */
export const unreadable = (text: string): boolean => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}\u0900-\u0D7F]/u.test(text.replace(UNSEEN, ''));
const apartByOne = (a: string, b: string) => { if (a === b || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1); };

type Word = { raw: string; from: number; to: number };
const WORD = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]*/gu;
/** "R.e.h.a.n": single letters with a stop, a space or a line between them. */
const SPACED = /(?<![\p{L}\p{M}\p{N}])\p{L}(?:[.\-_*\u00B7 ]{1,2}\p{L}){2,}(?![\p{L}\p{M}\p{N}])/gu;
const large = (w: string) => w[0] !== w[0].toLocaleLowerCase();
/** English words an answer may use though a child is called so; written small they are the word. */
const AS_WORD = words('joy hope grace will may faith rose star sunny happy can rich mark dawn summer winter spring autumn');
/** What a line may begin with. */
const DID = words('held kept sang drew read ran made took gave stood sat built found felt put hit let lost threw caught swung hung fell got went came did had was used hold keep try give take make put stand sit run sing draw say said swam rode wrote drank ate spoke heard knew thought brought bought taught led met won began broke chose spun slid');
/** Links, with http or without, and mail addresses. */
const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\w@.])(?:[\w-]{2,}(?:\.[\w-]+)*\.(?:com|in|org|net|ly|io|co|me|app|link|gl|be|info|xyz|ai|shop|site|online)(?:\/\S*)?|t\.me\/\S*)(?![\w.])/g;
const cut = (s: string): Word[] => [...s.matchAll(WORD)].filter(m => !(/^s$/i.test(m[0]) && /['\u2019]/.test(s[m.index - 1] ?? ''))).map(m => ({ raw: m[0], from: m.index, to: m.index + m[0].length }));
const letter = (i: number): string => (i < 26 ? '' : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));
/** The label of the child at this place in the list. */
export const labelOf = (i: number) => `Child ${letter(i)}`;
const LABEL = /\bChild ([A-Z]{1,2})(?![A-Za-z])/g;

export type Who = { /** Children it may be. */ ids: string[]; /** The word as said, when nobody on the list is spelled like it; `ids` then holds whom it sounds like. */ unknown: string | null; /** Exactly one child, without doubt. */ sure: boolean; /** As the coach said it. */ said: string; /** Somebody of the academy, by the name itself and not by a word that may be one. */ listed: boolean; /** A Hindi verb ("कर दिया"). */ verb: boolean; /** Hidden only because it sounds like a listed name; here it is most likely the ordinary word ("more"). */ word: boolean };
export type Hidden = { text: string; /** Every label in the text once, in order. */ labels: string[]; /** From a place in the hidden text to the same place in the coach's words. */ back(from: number, to: number): [number, number] };
export type Disguise = { hide(text: string): Hidden; who(label: string): Who | null; /** What stands on the screen for a label. */ name(label: string): string | null; labelsIn(text: string): string[]; /** An answer of the service holds a real name: one of the academy, or (`also`: what the coach said) one nobody gave it. */ strays(text: string, also?: string): boolean; show(text: string, as: (label: string) => string | null): string };

/** `plain`: words of the class that are nobody's name, such as its activities. */
export function disguise(children: readonly AiChild[], others: readonly string[] = [], plain: readonly string[] = []): Disguise {
  const spelling = new Map<string, Set<number>>(), heardLatin = new Map<string, Set<number>>(), heardIndian = new Map<string, Set<number>>(), bareLatin = new Map<string, Set<number>>(), bareIndian = new Map<string, Set<number>>(), tamil = new Map<string, Set<number>>(), near = new Map<number, string[]>();
  const add = (m: Map<string, Set<number>>, key: string, who: number) => { if (!key) return; const l = m.get(key); if (l) l.add(who); else m.set(key, new Set([who])); };
  const learn = (name: string, who: number) => {
    const own = cut(name).map(w => w.raw).filter(w => [...w].length > 1);
    for (const w of [...own, ...(own.length > 1 ? [own.join('')] : []), ...own.flatMap(w => OTHER_FORM.get(norm(w)) ?? [])]) { add(spelling, norm(w), who); if (who < children.length) { const k = sound(w); if (k.length > 2) near.set(k.length, [...(near.get(k.length) ?? []), k]); } for (const s of sounds(w)) if (s.length > 1) { add(INDIAN.test(w) ? heardIndian : heardLatin, s, who); if (/^[^~^]/.test(s) && forTamil(s).length > 1) add(tamil, forTamil(s), who); if (/^[^~^]/.test(s) && bones(s).length > 2) add(INDIAN.test(w) ? bareIndian : bareLatin, bones(s), who); } }
  };
  children.forEach((c, i) => c.names.forEach(n => learn(n, i))); others.forEach((n, i) => learn(n, children.length + i));
  const almost = (raw: string) => { const k = sound(raw); return k.length > 3 && [-1, 0, 1].some(d => near.get(k.length + d)?.some(p => p.length > 3 && p[0] === k[0] && apartByOne(p, k))); };
  const nobody = new Set(plain.flatMap(p => cut(p).map(w => norm(w.raw)))), isKid = (n: number) => n < children.length;
  const known = new Map<string, { label: string; who: Who }>(), byLabel = new Map<string, Who>(); let next = children.length;
  children.forEach((c, i) => byLabel.set(labelOf(i), { ids: [c.id], unknown: null, sure: true, said: c.names[0] ?? '', listed: true, word: false, verb: false }));
  /** `kids`: whom it may be. Exactly one, spelled as on the list, is that child; everything else is asked. */
  const labelFor = (kids: number[], sure: boolean, said: string, spelled = false, listed = false, word = false): string => {
    if (sure && kids.length === 1) return labelOf(kids[0]); const key = `${kids.join()} ${norm(said)} ${listed} ${word}`, had = known.get(key); if (had) return had.label;
    const label = labelOf(next++), who: Who = { ids: kids.map(k => children[k].id), unknown: kids.length && spelled ? null : said, sure: false, said, listed, word, verb: word && isVerb(said) }; known.set(key, { label, who }); byLabel.set(label, who); return label;
  };
  const firsts = children.map(c => norm(cut(c.names[0] ?? '')[0]?.raw ?? ''));

  function hide(text: string): Hidden {
    const swaps: { from: number; to: number; put: string }[] = [];
    for (const [re, put] of [[LINK, 'an address'], [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 'an address'], [/\+?\d[\d \-()]{6,}\d/g, 'a number'], [/\b[Cc]hild(?= [A-Z]{1,2}\b)/g, 'kid']] as const)
      for (const m of text.matchAll(re)) if (!swaps.some(s => m.index < s.to && s.from < m.index + m[0].length)) swaps.push({ from: m.index, to: m.index + m[0].length, put });
    let all = cut(text).filter(w => !swaps.some(s => w.from < s.to && s.from < w.to)), beside = (i: number) => i > 0 && i < all.length && /^[\s.'\u2019-]*$/.test(text.slice(all[i - 1].to, all[i].from)) && !/\.\s+$/.test(all[i - 1].raw.length > 1 ? text.slice(all[i - 1].to, all[i].from) : '');
    const starts = (i: number) => i === 0 || /[.!?।\n:"“]/.test(text.slice(all[i - 1].to, all[i].from));
    const follows = (i: number, set: Set<string>) => i + 1 < all.length && !starts(i + 1) && set.has(norm(all[i + 1].raw)), after = (i: number, set: Set<string>) => i > 0 && !starts(i) && set.has(norm(all[i - 1].raw));
    /** Who a word may be: `exact` as spelled on the list, `all` also by its sound; and how much of it is the name. `inName`: it stands right behind the first name. */
    type Found = { exact: Set<number>; all: Set<number>; to: number; /** It may be the word. */ doubt?: boolean };
    const look = (said: string): Omit<Found, 'to'> | null => {
      const raw = /\p{L}/u.test(said) ? said.replace(/\p{N}+/gu, '') : said, exact = new Set(spelling.get(norm(raw))), all = new Set(exact), indian = INDIAN.test(raw), own = indian ? heardIndian : heardLatin, other = indian ? heardLatin : heardIndian;
      // The children of this class by their sound. Everybody else of the academy as spelled, in both scripts: with hundreds of names nearly every word would sound like one (P314).
      for (const s of sounds(raw)) { if (raw.length > 2 && s[0] !== '^') own.get(s)?.forEach(n => isKid(n) && all.add(n)); other.get(s)?.forEach(n => all.add(n)); if (!all.size && /^[^~^]/.test(s) && bones(s).length > 2) (indian ? bareLatin : bareIndian).get(bones(s))?.forEach(n => all.add(n)); }
      // An ending may stand behind the name: "கபீருக்கு", for Kabir.
      if (TAMIL.test(raw)) { const t = forTamil(sound(raw)); for (let n = t.length; n > 1 && !all.size; n--) if (n === t.length || n > 2) tamil.get(t.slice(0, n))?.forEach(k => all.add(k)); }
      return all.size ? { exact, all } : null;
    };
    const ownersOf = (i: number, inName = false): Found | null => {
      const w = all[i], key = norm(w.raw), indian = INDIAN.test(w.raw), big = large(w.raw), common = EVERYDAY.has(key) || COMMON.has(key) || NOBODY.has(key);
      let found = look(w.raw), to = w.to;
      // Up to three endings, one behind the other: "ashajiko", "आशाजीको".
      const cutOff = (raw: string, times: number): void => { for (const e of indian ? JOINED : ['s', ...JOINED_LATIN]) if (!found && (indian ? raw : norm(raw)).endsWith(e) && [...raw].length - [...e].length > 1) { const stem = raw.slice(0, -e.length); found = look(stem); if (found) to = w.from + stem.length; else if (times) cutOff(stem, times - 1); } };
      if (!found) cutOff(w.raw, 2);
      if (!found) return null; const hit = { ...found, to }; if (!common || (inName && (big || indian))) return hit;
      if ((big && MONTHS.has(key) && after(i, BEFORE_TIME)) || !(follows(i, PEOPLE_DO) || (big && !starts(i)) || (big && follows(i, AND)))) return { ...hit, doubt: true }; return hit;
    };
    const labels: string[] = [];
    const swap = (from: number, to: number, kids: number[], sure: boolean, rest = '', spelled = false, listed = false, word = false) => { const label = labelFor(kids, sure, text.slice(from, to), spelled, listed, word); if (!labels.includes(label)) labels.push(label); swaps.push({ from, to: to + rest.length, put: label + (/^s$/i.test(rest) ? "'s" : rest ? ` ${rest}` : '') }); };
    const settle = (exact: Set<number>, who: Set<number>): [number[], boolean] => { const kids = [...who].filter(isKid).sort((a, b) => a - b); return [kids, kids.length === 1 && exact.has(kids[0])]; };
    for (const m of text.matchAll(SPACED)) { const raw = m[0].replace(/[^\p{L}\p{M}]/gu, ''), f = raw.length > 2 && !swaps.some(s => m.index < s.to && s.from < m.index + m[0].length) ? look(raw) : null; if (f) swap(m.index, m.index + m[0].length, ...settle(f.exact, f.all), '', false, true); }
    all = all.filter(w => !swaps.some(s => w.from < s.to && s.from < w.to));
    for (let i = 0; i < all.length; i++) {
      const w = all[i], found = ownersOf(i);
      if (!found) {
        const key = norm(w.raw); if ([...w.raw].length < 3 || NOBODY.has(key) || nobody.has(key) || EVERYDAY.has(key) || COMMON.has(key)) continue;
        if (/^(?:ने|ne)$/i.test(all[i + 1]?.raw ?? '') && beside(i + 1) && !DOER.has(w.raw.normalize('NFC').toLowerCase())) { swap(w.from, w.to, [], false); continue; }
        const near = almost(w.raw); if ((INDIAN.test(w.raw) || !large(w.raw)) && !near) continue;
        // Reads like a name that is not on the list.
        const mid = !starts(i), pair = i + 2 < all.length && follows(i, AND) && large(all[i + 2].raw), row = mid && /^,\s*$/.test(text.slice(all[i - 1].to, w.from)) && (follows(i, AND) || text[w.to] === ',');
        if (near || follows(i, PEOPLE_DO) || pair || row || (mid && after(i, BEFORE_PEOPLE))) swap(w.from, w.to, [], false);
        continue;
      }
      let { exact, all: who, to, doubt = false } = found, stranger = i > 0 && TITLES.has(norm(all[i - 1].raw)) && /^\.? $/.test(text.slice(all[i - 1].to, w.from)); const from = w.from;
      while (to === all[i].to && beside(i + 1)) {
        const more = ownersOf(i + 1, true); if (!more) break; const both = new Set([...who].filter(n => more.all.has(n)));
        if (!both.size) { // "Rehan Shah", where Rehan is a Khan: somebody else.
          if (text.slice(all[i].to, all[i + 1].from) === ' ' && large(all[i].raw) && large(all[i + 1].raw) && !INDIAN.test(all[i].raw)) { stranger = true; to = more.to; i++; } break; }
        who = both; doubt = false; exact = new Set([...exact].filter(n => more.exact.has(n))); to = more.to; i++;
      }
      const [kids, sure] = settle(exact, who); swap(from, to, stranger ? [] : kids, sure && !stranger && !doubt, !INDIAN.test(all[i].raw) ? text.slice(to, all[i].to) : '', !doubt && kids.some(k => exact.has(k)), true, doubt && !stranger && isWord(w.raw));
    }
    swaps.sort((a, b) => a.from - b.from); let out = '', at = 0; const places: { from: number; to: number; a: number; b: number }[] = [];
    for (const s of swaps) { out += text.slice(at, s.from); places.push({ from: out.length, to: out.length + s.put.length, a: s.from, b: s.to }); out += s.put; at = s.to; }
    out += text.slice(at);
    const point = (n: number, end: boolean) => { let shift = 0; for (const p of places) { if (n >= p.to) shift = p.b - p.to; else { if (n > p.from) return end ? p.b : p.a; break; } } return n + shift; };
    return { text: out, labels, back: (from, to) => [point(from, false), point(to, true)] };
  }
  const labelsIn = (t: string) => [...new Set([...t.matchAll(LABEL)].map(m => m[0]))];
  /** The labels are taken out first; what is then still a name was not given to the service: read from a shirt, or invented. */
  const strays = (t: string, also?: string): boolean => {
    const bare = t.replace(LABEL, '-'), h = hide(bare); if (h.labels.some(l => { const w = byLabel.get(l)!; return w.listed && !w.word && !(AS_WORD.has(w.said)); })) return true; if (also === undefined) return false;
    const given = new Set(cut(also).map(w => norm(w.raw))), all = cut(bare), first = all[0], then = all[1]?.raw ?? '';
    // "Zubin waits": a first word nobody said, in front of what somebody does.
    if (first && large(first.raw) && [...first.raw].length > 2 && !given.has(norm(first.raw)) && !NOBODY.has(norm(first.raw)) && !COMMON.has(norm(first.raw)) && !/(?:ed|ing|s|ly)$/.test(first.raw) && !DID.has(norm(first.raw)) && (PEOPLE_DO.has(then) || /^[a-z]{3,}[^s\W]s$/.test(then)) && /^\s$/.test(bare.slice(first.to, all[1].from))) return true;
    return all.some((w, i) => i > 0 && !/[.!?:\n]/.test(bare.slice(all[i - 1].to, w.from)) && [...w.raw].length > 2 && w.raw[0] !== w.raw[0].toLocaleLowerCase() && !given.has(norm(w.raw)) && !NOBODY.has(norm(w.raw)));
  };
  return { hide, strays, labelsIn, who: l => byLabel.get(l) ?? null, show: (t, as) => t.replace(LABEL, l => as(l) ?? 'a child'), name(l) {
    const i = children.findIndex((_c, n) => l === labelOf(n)), who = byLabel.get(l); if (!who) return null; if (i < 0) return who.said;
    const full = children[i].names[0] ?? '', first = cut(full)[0]; return first && firsts.filter(f => f === firsts[i]).length === 1 ? full.slice(0, first.to).trim() : full;
  } };
}
