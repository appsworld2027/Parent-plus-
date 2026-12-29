// Other children's names on a child's page: "a classmate" when it is shown, with the children the academy has today (V6-R-84, V6-GAP-22). The review itself keeps the words as said.
// Two readers, one after the other: the one that finds spellings and other scripts (P343's, used by the server too), then THE rule of the app (src/shared/childNames.ts). What still names a child is not shown.
import type { Words } from '../../library';
import { ENDINGS, PLAIN_ENGLISH, SMALL_WORDS, childNamesOf, namesIn } from '../../shared/childNames';
import { COURSE_WORDS } from './courseWords';
import { everyday, justDone, onlyTheWord, saidInHindi, settled, theWord, unaccounted } from '../names/accounted';
import { somebodyInGujarati } from '../names/gujarati';
import { HANDS, NEVER_CALLED, aThing, standsAsPerson } from '../names/place';
import { isThing, isWay } from '../../../supabase/functions/_shared/review/doer';
import { alsoAName, disguise, doesIt, endingWritten, isRole, nobodysName, soundsLike } from '../../../supabase/functions/_shared/review/names';

export type KnownChild = { id: string; name: string; /** Left the academy: their name still does not belong on another child's page. */ left?: boolean };
export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? '';
const others = (children: readonly KnownChild[], own: string) => childNamesOf(children.filter(c => c.id !== own)), nameOf = (children: readonly KnownChild[], own: string) => children.find(c => c.id === own)?.name ?? null;
export const namesAnother = (text: string, children: readonly KnownChild[], own: string): boolean => namesIn(text, others(children, own), nameOf(children, own)).certain;
/** Behind these a person stands, also one whose name is a word ("with joy", "pushed iris"). Hiding a word too much costs little on a child's page. */
const TO_A_PERSON = '(?:with|to|by|near|beside|behind|against|from|and|helped|helping|asked|told|pushed|pulled|hit|kicked|hugged|followed|chased|taught|joined|partnered|copied|watched|teased|bit)';
const PLAIN: ReadonlySet<string> = new Set([...PLAIN_ENGLISH, ...SMALL_WORDS, 'more', 'joy', 'hope', 'faith', 'grace', 'dawn', 'summer', 'winter', 'honey', 'pearl', 'ruby', 'lily', 'daisy', 'iris']);
const BEHIND_A_NAME = new RegExp(`(?<![\\p{L}])${TO_A_PERSON}\\s+$`, 'iu'), DOES = /^\s+(?:was|is|did|didn|does|has|had|needs|needed|got|seemed|found|loved|enjoyed|helped|tried|struggled|made|kept|felt|looked|became|played|jumped|ran|walked|worked|asked|came|sat|stood|could|wants)(?!\p{L})/iu;
/** "Had joy today, drew a rose", "ध्यान दिया": a word that is also a name, where no person stands. The reader hides these too, as it must for what goes out to a service; what the coach reads on the phone keeps its words. */
export function onlyAWord(text: string, from: number, to: number): boolean {
  const w = text.slice(from, to).normalize('NFC'), before = text.slice(0, from), after = text.slice(to); if (BEHIND_A_NAME.test(before)) return false;
  // "Khushi se khela": with joy. "Ne jawab diya", "ने फूल दिया और": gave.
  if (GLADLY.test(w) && /^\s+(?:se|mein|hui|से|में|हुई)(?![\p{L}\p{M}])/iu.test(after)) return true; if (GAVE.test(w) && /(?<![\p{L}\p{M}])(?:ne|ने)\s+(?:[\p{L}\p{M}]+\s+)+$/iu.test(before) && !BEFORE_ONE.test(before) && /^\s*(?:$|[,.!?।]|(?:aur|और|tha|thi|hai|था|है|phir|फिर)(?![\p{L}\p{M}]))/iu.test(after)) return true;
  return INDIAN.test(w) ? EVERYDAY.has(w) || (VERBS.has(w) && !POINTS.test(text.slice(to)) && !BEFORE_ONE.test(before)) : PLAIN.has(w) && !DOES.test(text.slice(to));
}
const GLADLY = /^(?:khushi|खुशी|ख़ुशी|shanti|शांति)$/u, GAVE = /^(?:[dkl]iya|gaya|aya|दिया|किया|लिया|गया|आया)$/u;
type Mention = { from: number; to: number; /** Whom it may be. Empty: a name nobody on the list has. */ ids: string[] };
/** Where somebody stands in the words, in any spelling or script the reader of names knows. */
export function mentionsIn(text: string, children: readonly KnownChild[]): Mention[] {
  const book = disguise(children.map(c => ({ id: c.id, names: [c.name] }))), hidden = book.hide(text), out: Mention[] = [];
  for (const m of hidden.text.matchAll(/\bChild [A-Z]{1,2}(?![A-Za-z])/g)) {
    const who = book.who(m[0]), [from, end] = hidden.back(m.index, m.index + m[0].length); if (!who || from < (out[out.length - 1]?.to ?? 0)) continue; let to = end, ids = who.ids;
    if (!ids.length && /(?<!\p{L})(?:the|our|an?)\s+(?:\p{Lu}\p{L}*\s+)*$/iu.test(text.slice(0, from))) continue; // "The Sock Race"
    if (onlyAWord(text, from, end)) continue;
    // "Mira S" beside "Mira K": the initial says who, and goes with the name.
    const initial = ids.length > 1 ? /^\s+(\p{L})(?![\p{L}\p{M}])(?:\.(?=\s+\p{Ll}))?/u.exec(text.slice(end)) : null, meant = initial && children.filter(c => ids.includes(c.id) && c.name.trim().split(/\s+/).slice(1).some(p => p.replace('.', '').toLowerCase() === initial[1].toLowerCase()));
    if (meant?.length) { ids = meant.map(c => c.id); to = end + initial![0].length; }
    out.push({ from, to, ids });
  }
  return out;
}
const INDIAN = /[\u0900-\u0D7F]/, WORD = /[\p{L}\p{M}]+/gu, POINTS = /^\s*(?:ने|को|का|की|के|से|और|भी|साथ|નો|ને|ની|ला|नी|चा|ची)(?![\p{L}\p{M}])/u;
const bones = (w: string) => soundsLike(w).replace(/[aeiouy]/g, '');
/** Everyday words with the consonants of a common name (मेरा, Mira): never one. And past forms that are names too (दिया, Diya): one only where a person stands. */
const EVERYDAY = new Set('आज कल अब जब जो ये यह वह वो हम आप ओर और ऐसे मेरा मेरी मेरे मार मारा मारी मारे मोर मर हमारा हमारी नहीं नया नई नए नीला नीली नीले काम कम काफी सब साथ सात सही समय बहुत बात बाद दिन दाना दूर देर डर तरह तीर रहा रही रहे करना कर करा करी खेल खेला खेली खाली लाल हाल राह शुरू जरा ज़रा जोर ज़ोर'.split(' ').map(w => w.normalize('NFC'))), VERBS = new Set('दिया किया लिया गया आया जिया'.split(' '));
const BEFORE_ONE = /(?:^|[,.!?।]\s*|(?<![\p{L}\p{M}])(?:ने|और|आज|कल|फिर|तो|भी|साथ|आणि|અને)\s+)$/u;
/** नील for Neil: a classmate's name the speech service wrote in Indian letters, which nobody has confirmed, also with an ending written on (नीलला). Its consonants are enough. And behind "helped" or "with" any such word is a person. */
function inIndianLetters(text: string, children: readonly KnownChild[], own: string, mate: string): string {
  const mine = new Set(partsOf(children.find(c => c.id === own)?.name).map(bones)), theirs = new Set(children.filter(c => c.id !== own).flatMap(c => partsOf(c.name)).map(bones).filter(b => b.length > 0));
  const heardAs = new Set(children.filter(c => c.id !== own).flatMap(c => partsOf(c.name)).map(soundsLike)); // "सुनी" (heard) is not Sen: an everyday word is a classmate only when it is said like the name
  const near = (all: ReadonlySet<string>, w: string) => [w, ...ENDINGS.map(e => w.slice(0, Math.max(endingWritten(w, e), 0))).filter(s => [...s].length > 1)].some(x => all.has(bones(x)));
  return text.replace(WORD, (w, at: number) => {
    const n = w.normalize('NFC'); if (!INDIAN.test(w) || EVERYDAY.has(n) || near(mine, w) || ((everyday(w) || theWord(w, text.slice(at + w.length)) || justDone(w, text.slice(0, at), text.slice(at + w.length))) && !heardAs.has(soundsLike(w)))) return w; const before = text.slice(0, at), person = BEHIND_A_NAME.test(before) || POINTS.test(text.slice(at + w.length));
    if (VERBS.has(n) && !person && !BEFORE_ONE.test(before) && !near(mine, before.trim().split(/\s+/).pop() ?? '')) return w;
    // One consonant (ओम, जिया) says little: only where a person stands.
    const long = bones(w).length > 1; return BEHIND_A_NAME.test(before) || (near(theirs, w) && (long || person || BEFORE_ONE.test(before))) ? mate : w;
  });
}
const partsOf = (name = '') => name.split(/[^\p{L}\p{M}]+/u).filter(p => [...p].length > 1);
/** The words with every other child as "a classmate"; null when a name is left that cannot be taken out. */
export function classmates(text: string, children: readonly KnownChild[], own: string, t: Words, /** For a parent: nobody unknown at all. */ strict = false): string | null {
  const mate = t('memory.a-classmate'), found = mentionsIn(text, children), named = found.some(m => m.ids.includes(own)), strangers = found.filter(m => !m.ids.length);
  // A nickname that begins a line of this page: the coach said it is this child. Beside the child's own name, or after "she", it is somebody else.
  const nickname = strangers[0]?.from === 0 && ((!named && !strict && !/\b(?:him|her|them)\b/i.test(text)) || /(?:ed|ing)$/.test(text.slice(0, strangers[0].to)) /* "Shared with Mira": no name at all */) ? strangers[0] : null;
  let out = '', at = 0;
  // "Rehan Arav ke saath khela": no surname of this child, so it is somebody else right behind the name.
  const me = soundsLike(firstName(children.find(c => c.id === own)?.name ?? '')), behindMe = (m: Mention) => { const w = m.ids.length ? null : /^([\p{L}\p{M}]+)\s+\p{L}/u.exec(text.slice(m.from, m.to)); return w && me && soundsLike(w[1]) === me ? w[1] : null; };
  for (const m of found) { const mineFirst = behindMe(m); if (mineFirst) { out += `${text.slice(at, m.from)}${mineFirst} ${mate}`; at = m.to; continue; } out += text.slice(at, m.from) + (m.ids.includes(own) || m === nickname ? text.slice(m.from, m.to) : mate); at = m.to; }
  out += text.slice(at);
  if (!named && !found.length) out = out.replace(/^\p{Lu}[\p{L}\p{M}]+(?<!ed|ing|ly)(?=\s+(?:\p{L}+ed|hit|hurt|bit|told|gave|took|held|taught)\s(?:.*\s)?(?:him|her|them)(?!\p{L}))/u, mate); // "Zoya pushed him", a child of a class this phone does not know
  const theirs = others(children, own), mine = nameOf(children, own), ours = new Set((mine ?? '').toLocaleLowerCase().split(/\s+/));
  const words = children.filter(c => c.id !== own).map(c => firstName(c.name)).filter(n => [...n].length > 1 && !ours.has(n.toLocaleLowerCase())).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (words.length) out = out.replace(new RegExp(`(?<=(?<![\\p{L}])${TO_A_PERSON}\\s+)(?:${words.join('|')})(?![\\p{L}\\p{M}])`, 'giu'), mate);
  out = inIndianLetters(out, children, own, mate);
  const passed = new Set<string>(); // "drew a rose", in small letters and not where a person stands: a word, also beside a Rose
  for (let i = 0; i < 20; i++) {
    const left = namesIn(passed.size ? out.replace(/[\p{L}\p{M}]+/gu, w => (passed.has(w) ? '' : w)) : out, theirs, mine); if (!left.certain) return capitalLike(text, out);
    if (left.word && PLAIN.has(left.word)) { passed.add(left.word); continue; }
    if (!left.word) return null; const next = out.replace(left.word, mate); if (next === out) return null; out = next;
  }
  return null;
}
const capitalLike = (from: string, to: string) => (/^\p{Lu}/u.test(from) ? to.charAt(0).toLocaleUpperCase() + to.slice(1) : to);

/* ---------- for a parent: a proof that nobody else is named ---------- */
const set = (s: string): ReadonlySet<string> => new Set(s.split(' ').map(w => w.normalize('NFC')));
/** Words that are names as well: a name with a capital, and wherever a person stands. */
const NAME_WORDS = set('prince princess king queen raj khushi joy hope grace faith angel lucky rose ruby pearl lily iris jade dawn summer sunny star chand asha shanti jaya mark rob bill june april august');
/** Capitals inside a sentence that are nobody's. */
const CAPITALS = set('kata raag raaga taal kapalbhati pranayama anulom vilom mudra bharatanatyam kathak kathakali kuchipudi odissi manipuri garba bhangra ghoomar warli madhubani kalamkari rangoli mehndi namaskar yoga tabla sitar carnatic hindustani diwali holi eid christmas onam pongal navratri dussehra lego karate judo taekwondo monday tuesday wednesday thursday friday saturday sunday english hindi marathi gujarati tamil telugu kannada punjabi bengali urdu sanskrit french maths math january february march july september october november december');
/** Things of a class that stand where a person can ("with clay", "to music"). */
const THINGS = set('two three four five six seven eight nine ten twenty thirty sixty seconds minutes counts clean tidy set pick put carry pack lay build least home school lunch first last once heart instance example pen gend kursi zameen bench haath pair dhyan pyar mehnat himmat aaram dheeraj saavdhani sahi tareeke cone snack origami plank splits scale classmate classmates partner friend friends teacher coach left right respect steady slow quick deep loud quiet proper correct regular real gentle careful bright dark warm cold fresh fun daily extra full simple difficult hard clay glue chalk paint paper tape string rope cloth sand water music rhythm sound wool cardboard foam wood wire thread ribbon tissue cotton foil mud dough beam floor wall mat cone hoop net ball bat racket stick ladder bench chair table board screen drum piano guitar tabla keyboard violin flute scissors tweezers chopsticks crayon pencil pen brush marker care pride pleasure delight courage enthusiasm support guidance encouragement reminders prompting assistance gend rassi kagaz rang sangeet कैंची पेंसिल गेंद रस्सी कागज रंग संगीत ब्रश किताब कॉपी');
/** Behind these a new somebody begins: "while zubin watched". */
const AND_THEN = /^(?:and|but|while|when|if|because|as|then|so|until|after|before|since|where|aur|jab|phir|lekin|kyunki|और|जब|फिर|लेकिन|क्योंकि)$/iu;
const HE_DOES = /^(?:ने|को|ne|ko)$/iu, WITH_HIM = /^(?:ke|के)$/iu, SAATH = /^(?:saath|sath|paas|liye|साथ|पास|लिए)$/iu, NEXT_TO = /^(?:from|by|at|between|against|like|likes|liked|love|loves|loved|miss|misses|missed|beat|beats|chased|chases|teased|pushed|pulled|kicked|hit|saw|met|found|led|let|made|calls|called|little|small|tall|young|younger|older|new|poor|dear|friend|classmate|with|than|beside|near|behind|helped|helping|help|taught|told|asked|gave|gives|handed|passed|showed|joined|followed|copied|hugged|thanked|calmed|comforted|cheered|partnered|invited|watched|for)$/iu, TO = /^(?:to)$/iu;
const THAN = /^(?:se|से)$/iu;
/** Words that are names too, but in small letters nearly always the word, also where a person can stand. */
const MOSTLY_WORDS = set('an am as art basil bill can dawn do drew faith gene go grant guy hazel he heather hi hope is it ivy jack jewel june mark may me mercy miles my no noble on or patience penny poppy ray rich river rob sandy sky so sterling storm summer sunny true to up us violet we will winter april august sunday monday friday star happy honey sweety baby king queen dance ball run sun moon sea jal nadi hawa khel dil mann din raat kal aaj ab sab hum tum aap main ye yeh vo woh wo jo ek do teen char gaya aya mera meri mere tera');
const NO_PERSON = /(?:s|ing|ed|ly|ness|tion|sion|ment|ity|ence|ance|ful|less|ure|est)$/iu;
/** May a word in here be another person's name? Names cannot all be known, so this asks the other way round: a capital inside the sentence, or a word nobody knows where a person stands, is somebody (P314, 28 Dec 2026). Too strict costs one line in the coach's draft; too loose names a child to another family. */
/* A Hindi word of a class excuses a word in Latin letters only when nobody is called so: Samman and Niyam are children too (QA-DEF-15091). */
export function maybeSomebody(text: string, own: string): boolean {
  const ofAClass = (w: string) => THINGS.has(w) || CAPITALS.has(w) || COURSE_WORDS.has(w) || everyday(w) || saidInHindi(w); if (standsAsPerson(text, own, ofAClass)) return true;
  if (somebodyInGujarati(text, own, k => ofAClass(k) || nobodysName(k) || aThing(k) || isThing(k) || isWay(k) || isRole(k) || doesIt(k))) return true;
  const mine = new Set(own.toLocaleLowerCase().split(/[^\p{L}\p{M}]+/u)), sounds = new Set(partsOf(own).map(bones).filter(b => b.length > 1)), all = [...text.matchAll(WORD)].map(m => ({ w: m[0].normalize('NFC'), from: m.index, to: m.index + m[0].length }));
  return all.some(({ w, from }, i) => {
    const k = w.toLocaleLowerCase(); if (mine.has(k) || (INDIAN.test(w) !== INDIAN.test(own) && sounds.has(bones(w))) || [...w].length < 2 || (/['’]$/.test(text.slice(0, from)) && k.length < 3)) return false;
    const beside = (n: number) => { const x = all[n]; return x && /^[\s'’-]*$/.test(n < i ? text.slice(x.to, from) : text.slice(from + w.length, x.from).replace(/^['’]s(?!\p{L})/u, '')) ? x.w : ''; }, before = beside(i - 1), next = beside(i + 1), starts = i === 0 || /[.!?।\n]\s*$/.test(text.slice(all[i - 1].to, from));
    const small = /^\p{Ll}/u.test(w), inside = /^\p{Lu}/u.test(w) && !starts && [...w].length > 2 && !CAPITALS.has(k), name = NAME_WORDS.has(k) || (inside && alsoAName(w)) || (small && alsoAName(w) && !MOSTLY_WORDS.has(k) && !THINGS.has(k) && !isThing(w)), known = !name && (nobodysName(w) || everyday(w) || saidInHindi(w) || (aThing(k) && (INDIAN.test(w) || NEVER_CALLED.has(k))) || THINGS.has(k) || isThing(w) || isWay(w) || AND_THEN.test(w) || doesIt(w) || CAPITALS.has(k) || (COURSE_WORDS.has(k) && !(inside && (NEXT_TO.test(before) || TO.test(before)))) || (k === 'surya' && /^namaskar$/iu.test(next)) || isRole(w) || (/(?<!\p{L})raaga?\s+$/iu.test(text.slice(0, from)) && !starts)), does = doesIt(next) || HE_DOES.test(next) || (WITH_HIM.test(next) && SAATH.test(all[i + 2]?.w ?? ''));
    if (/^\p{Lu}/u.test(w) && !starts && !known && w !== w.toLocaleUpperCase() && !/(?<!\p{L})(?:[Tt]he|[Oo]ur)\s+(?:\p{Lu}[\p{L}\p{M}]*\s+)*$/u.test(text.slice(0, from))) return true;
    if (known || (GLADLY.test(w) && THAN.test(next))) return false; if (/^['’]s(?!\p{L})/u.test(text.slice(from + w.length)) || (THAN.test(next) && !NO_PERSON.test(w)) || (starts && !NO_PERSON.test(w) && (doesIt(next) || /^(?:and|aur|और)$/iu.test(next)))) return true; if (does && (name || HE_DOES.test(next) || WITH_HIM.test(next) || (!starts && (!before || AND_THEN.test(before))))) return true;
    return (NEXT_TO.test(before) || (TO.test(before) && HANDS.test(text.slice(0, from)))) && (name || !NO_PERSON.test(w));
  });
}

const nobodys = (w: string): boolean => { const k = w.toLocaleLowerCase(); return THINGS.has(k) || CAPITALS.has(k) || COURSE_WORDS.has(k) || nobodysName(w) || aThing(k) || isThing(w) || isWay(w) || isRole(w) || (doesIt(w) && !/ed$/.test(k) /* Waleed; "jumped" is known by its word (P445) */); };
/** What the coach is asked about before this line may go to the parent of `own`: the word, '' when the line as a whole is in doubt, null when nothing is (P432). One rule for a child on the list and on none: whatever the app cannot account for. */
export function askedAbout(text: string, children: readonly KnownChild[], own: string): string | null {
  const name = nameOf(children, own) ?? '', found = namesIn(text, others(children, own), name || null); if (found.certain) return found.word ?? '';
  const like = found.ask.find(w => { const at = text.indexOf(w), rest = text.slice(at + w.length); return !theWord(w, rest) && !(onlyTheWord(w, text.slice(0, at), rest) && !rest.includes(w)); }); if (like !== undefined) return like;
  return unaccounted(text, name, nobodys, k => THINGS.has(k) || MOSTLY_WORDS.has(k)) ?? (maybeSomebody(settled(text), name) ? '' : null);
}
