// Children's names never go to an AI service: "Mira was brave" goes out as "Child A was brave", and what comes back gets the names again (10-V6.6-CHANGES 6.4).
// In doubt a word is hidden, not sent: everything hidden is put back as the coach said it, so hiding too much costs little.
// Two children it could be, or a name that is not on the list: a label too, and the app asks who is meant. Nobody is guessed.
// Not found, and said so: a nickname the app does not know in small letters or in an Indian script; a name the speech service wrote as another word.
import type { AiChild } from './contract.ts';

const words = (s: string) => new Set(s.split(' '));
/** Names that are also words, in English, in Hindi written in Latin letters and in Hindi: the child only where they stand like a name. The English ones are those of voice-draft/splitByChild.ts. */
const EVERYDAY = words('an am as art autumn basil bill bob brook can dawn do drew faith fern frank gene go grace grant guy hazel he heather hi hope iris is it ivy jack jade jay jewel joy june lily mark may me melody mercy miles my no noble on or patience pat pearl penny poppy ray rich river rob robin rose ruby sandy sky so sterling storm summer sunny true to up us violet we will winter '
  + 'april august sunday monday friday star angel lucky happy honey sweety baby prince king queen dance ball run sun moon sea '
  + 'diya kiya liya jaya gaya aya mera meri mere tera asha sona man mann jeet khel khushi shanti raj dil jal nadi hawa chand tara din raat kal aaj ab sab hum tum aap main ye yeh vo woh wo jo ek do teen char suman kiran '
  + 'दिया किया लिया जया गया आया मेरा मेरी मेरे तेरा आशा सोना मन जीत खेल खुशी ख़ुशी शांति राज दिल जल नदी हवा चाँद चांद तारा दिन रात कल आज अब सब हम तुम आप मैं ये यह वो वह जो एक दो तीन चार सुमन किरण');
const PEOPLE_DO = words('was is did didn does doesn has had hasn needs need needed got seemed seems found loved loves enjoyed enjoys helped helps tried tries struggled struggles ran made makes kept felt looked looks became joined learned learnt worked played jumped landed walked balanced forgot asked told said came went sat stood listened lost stayed showed finished could couldn wasn isn wants wanted ne ko ka ki ke se ने को का की के से');
const AND = words('and aur bhi with और भी');
const BEFORE_PEOPLE = words('and with for to by from asked told gave helped help let paired like aur');
const MONTHS = words('may june april august sunday monday friday'), BEFORE_TIME = words('in on by until till since this next last from of');
/** Written large at the start of a sentence, or anywhere, and nobody's name. */
const NOBODY = words('today tomorrow yesterday everyone everybody nobody someone somebody anyone children child kids kid girls boys class classes some most many few both they this that these those the there then here it we he she you i all one two three four five time energy warm parents parent overall pace attendance our my your his her their group team what next last first when while where who how why if but and so because also only just maybe nothing everything something each every another other others more less much half very not no yes okay ok well good great nice '
  + 'practice practise landing balance jumping running drawing colour color colouring painting singing reading reciting listening blending dribbling passing shooting stretching music game games activity activities lesson beam ball mat mats cone cones floor paper room noise phonics football gymnastics dance art skating karate chess yoga english hindi marathi tamil telugu diwali holi christmas eid lego youtube zoom google whatsapp india mumbai pune delhi monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december purple red blue green yellow orange pink black white brown grey reading writing cutting pasting clapping coach teacher sir madam mam maam didi bhaiya mummy papa mother father');

/** Before "ने" (and "ne") stands whoever did something: mostly a name. These are the others. */
const DOERS = words('सब सबने बच्चों बच्चे बच्ची बच्चियों दोनों तीनों चारों लड़कों लड़कियों लड़के लड़की किसी हर एक सभी कुछ लोगों ग्रुप टीम क्लास टीचर कोच मैडम सर मम्मी पापा माँ पिता पेरेंट्स दूसरे दूसरों बाकी जिस उस इस उन इन मैं हम आप तुम खुद भी ही sab sabhi bachchon bachon bachche bachhe bache dono teeno kisi har ek kuch logon group team class teacher coach madam sir mummy papa dusre dusron baaki jis us is un in main hum aap tum khud bhi hi ladkon ladkiyon ladke ladki unho inho'), DOER = new Set([...DOERS].map(w => w.normalize('NFC')));
const TITLES = words('mr mrs ms miss dr sir madam shri smt');

/* ---------- how a word sounds, in Latin or an Indian script ---------- */
// The Indian blocks of Unicode run side by side: a letter is moved to its place in Devanagari first.
const SIGNS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ऎ: 'e', ऍ: 'e', ओ: 'o', औ: 'au', ऒ: 'o', ऑ: 'o', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ॆ': 'e', 'ॅ': 'e', 'ो': 'o', 'ौ': 'au', 'ॊ': 'o', 'ॉ': 'o', 'ं': 'n', 'ँ': 'n', 'ः': '', '्': '' };
const LETTERS: Record<string, string> = { क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'ch', छ: 'ch', ज: 'j', झ: 'j', ञ: 'n', ट: 't', ठ: 't', ड: 'd', ढ: 'd', ण: 'n', त: 't', थ: 't', द: 'd', ध: 'd', न: 'n', ऩ: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'b', म: 'm', य: 'y', र: 'r', ऱ: 'r', ल: 'l', ळ: 'l', ऴ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const INDIAN = /[\u0900-\u0D7F]/, BENGALI = /[\u0980-\u09FF]/;
const devanagari = (w: string) => [...w.normalize('NFD').replace(/[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC\u200C\u200D]/g, '')].map(c => { const n = c.charCodeAt(0); return n >= 0x0980 && n < 0x0D80 ? String.fromCharCode(0x0900 + ((n - 0x0900) % 0x80)) : c; }).join('').normalize('NFC');
function spelled(w: string): string {
  const all = [...devanagari(w)]; let out = '';
  all.forEach((c, i) => { const l = LETTERS[c]; if (!l) { out += SIGNS[c] ?? c; return; } const next = all[i + 1]; out += l + (next !== undefined && (LETTERS[next] || 'ंँः'.includes(next)) ? 'a' : ''); });
  return out;
}
const norm = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLocaleLowerCase();
const FOLD: [RegExp, string][] = [[/^(?:ayy|aiy|iyy|iy)[ae]r$/, 'iyer'], [/ee|ie(?=.)/g, 'i'], [/oo/g, 'u'], [/ph/g, 'f'], [/ck/g, 'k'], [/x/g, 'ks'], [/ch/g, '1'], [/sh/g, '2'], [/c(?=[eiy])/g, 's'], [/[cq]/g, 'k'], [/w/g, 'v'], [/z/g, 'j'], [/([tdbgkj])h/g, '$1'], [/m(?=[pb])/g, 'n'], [/(?<=[aeiou])y(?=[aeiou])/g, ''], [/(?<=[aeiou])h$/, ''], [/y$/, 'i'], [/(.)\1+/g, '$1']];
const sound = (w: string) => FOLD.reduce((s, [re, to]) => s.replace(re, to), INDIAN.test(w) ? spelled(w) : norm(w));
/** How a word sounds, in one way of writing for all scripts: "Meera", "Mira" and "मीरा" are one. */
export const soundsLike = sound;
/** Hindi does not write which short a is spoken ("सलमान" is Salman): between the scripts long words are compared without any a. */
const bones = (s: string) => s.replace(/a/g, '');
const sounds = (w: string): string[] => { const s = sound(w); return BENGALI.test(w) ? [s, s.replace(/b/g, 'v')] : [s]; };
/** Marathi, Hindi and Gujarati write these onto the name. */
const ENDINGS = 'ने ला चा ची चे च्या ना नी नो નો ને ના ની થી साठी सोबत मध्ये कडे शी को का की के से'.split(' ').sort((a, b) => b.length - a.length);
const apartByOne = (a: string, b: string) => { if (a === b || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1); };

type Word = { raw: string; from: number; to: number };
const WORD = /[\p{L}\p{M}\p{N}]+/gu;
const cut = (s: string): Word[] => [...s.matchAll(WORD)].filter(m => !(/^s$/i.test(m[0]) && /['\u2019]/.test(s[m.index - 1] ?? ''))).map(m => ({ raw: m[0], from: m.index, to: m.index + m[0].length }));
const letter = (i: number): string => (i < 26 ? '' : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));
/** The label of the child at this place in the list. */
export const labelOf = (i: number) => `Child ${letter(i)}`;
const LABEL = /\bChild ([A-Z]{1,2})(?![A-Za-z])/g;

export type Who = { /** Children it may be. */ ids: string[]; /** Said, and not on the list. */ unknown: string | null; /** Exactly one child, without doubt. */ sure: boolean; /** As the coach said it. */ said: string };
export type Hidden = { text: string; /** Every label in the text once, in order. */ labels: string[]; /** From a place in the hidden text to the same place in the coach's words. */ back(from: number, to: number): [number, number] };
export type Disguise = { hide(text: string): Hidden; who(label: string): Who | null; /** What stands on the screen for a label. */ name(label: string): string | null; labelsIn(text: string): string[]; show(text: string, as: (label: string) => string | null): string };

/** `plain`: words of the class that are nobody's name, such as its activities. */
export function disguise(children: readonly AiChild[], others: readonly string[] = [], plain: readonly string[] = []): Disguise {
  const spelling = new Map<string, Set<number>>(), heard = new Map<string, Set<number>>(), bare = new Map<string, Set<number>>(), parts: string[] = [];
  const add = (m: Map<string, Set<number>>, key: string, who: number) => { if (!key) return; const l = m.get(key); if (l) l.add(who); else m.set(key, new Set([who])); };
  const learn = (name: string, who: number) => {
    const own = cut(name).map(w => w.raw).filter(w => [...w].length > 1);
    for (const w of [...own, ...(own.length > 1 ? [own.join('')] : [])]) { add(spelling, norm(w), who); parts.push(norm(w)); for (const s of sounds(w)) if (s.length > 1) { add(heard, s, who); if (bones(s).length > 2) add(bare, bones(s), who); } }
  };
  children.forEach((c, i) => c.names.forEach(n => learn(n, i))); others.forEach((n, i) => learn(n, children.length + i));
  const nobody = new Set(plain.flatMap(p => cut(p).map(w => norm(w.raw)))), isChild = (n: number) => n < children.length;
  const known = new Map<string, { label: string; who: Who }>(), byLabel = new Map<string, Who>(); let next = children.length;
  children.forEach((c, i) => byLabel.set(labelOf(i), { ids: [c.id], unknown: null, sure: true, said: c.names[0] ?? '' }));
  const labelFor = (owners: number[], said: string): string => {
    const kids = owners.filter(isChild); if (kids.length === 1 && owners.length === 1) return labelOf(kids[0]);
    const key = owners.length ? owners.join() : norm(said), had = known.get(key); if (had) return had.label;
    const label = labelOf(next++), who: Who = { ids: kids.map(k => children[k].id), unknown: kids.length ? null : said, sure: false, said }; known.set(key, { label, who }); byLabel.set(label, who); return label;
  };
  const firsts = children.map(c => norm(cut(c.names[0] ?? '')[0]?.raw ?? ''));

  function hide(text: string): Hidden {
    const swaps: { from: number; to: number; put: string }[] = [];
    for (const [re, put] of [[/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 'an address'], [/\+?\d[\d \-()]{6,}\d/g, 'a number'], [/\b[Cc]hild(?= [A-Z]{1,2}\b)/g, 'kid']] as const)
      for (const m of text.matchAll(re)) if (!swaps.some(s => m.index < s.to && s.from < m.index + m[0].length)) swaps.push({ from: m.index, to: m.index + m[0].length, put });
    const all = cut(text).filter(w => !swaps.some(s => w.from < s.to && s.from < w.to)), beside = (i: number) => i > 0 && i < all.length && /^[\s.'\u2019-]*$/.test(text.slice(all[i - 1].to, all[i].from)) && !/\.\s+$/.test(all[i - 1].raw.length > 1 ? text.slice(all[i - 1].to, all[i].from) : '');
    const starts = (i: number) => i === 0 || /[.!?।\n:"“]/.test(text.slice(all[i - 1].to, all[i].from)), large = (w: string) => w[0] !== w[0].toLocaleLowerCase();
    const follows = (i: number, set: Set<string>) => i + 1 < all.length && !starts(i + 1) && set.has(norm(all[i + 1].raw)), after = (i: number, set: Set<string>) => i > 0 && !starts(i) && set.has(norm(all[i - 1].raw));
    /** Who a word may be, and how much of it is the name. `inName`: it stands right behind the first name. */
    const ownersOf = (i: number, inName = false): { who: Set<number>; to: number } | null => {
      const w = all[i], key = norm(w.raw), indian = INDIAN.test(w.raw), big = large(w.raw);
      const look = (raw: string): Set<number> => {
        const who = new Set(spelling.get(norm(raw))), clear = inName || indian || big || (key.length > 3 && follows(i, PEOPLE_DO));
        if (clear) for (const s of sounds(raw)) if (s.length > 2 || indian) { heard.get(s)?.forEach(n => who.add(n)); if (!who.size && bones(s).length > 2 && (indian || parts.some(p => INDIAN.test(p)))) bare.get(bones(s))?.forEach(n => who.add(n)); }
        return who;
      };
      let who = look(w.raw), to = w.to;
      if (!who.size && indian) for (const e of ENDINGS) if (w.raw.endsWith(e) && [...w.raw].length - [...e].length > 1) { who = look(w.raw.slice(0, -e.length)); if (who.size) { to = w.to - e.length; break; } }
      if (!who.size && !indian && key.length > 4 && key.endsWith('s') && !EVERYDAY.has(key.slice(0, -1))) { who = new Set(spelling.get(key.slice(0, -1))); if (who.size) to = w.to - 1; }
      if (!who.size) return null;
      if (inName || !(EVERYDAY.has(key) || (NOBODY.has(key) && !spelling.has(key)) || (nobody.has(key) && !big))) return { who, to };
      if (big && MONTHS.has(key) && after(i, BEFORE_TIME)) return null;
      return follows(i, PEOPLE_DO) || (big && !starts(i)) || (big && follows(i, AND)) ? { who, to } : null;
    };
    const labels: string[] = [];
    const swap = (from: number, to: number, owners: number[], glued = false) => { const label = labelFor(owners, text.slice(from, to)), put = glued ? `${label}'s` : label; if (!labels.includes(label)) labels.push(label); swaps.push({ from, to: glued ? to + 1 : to, put }); };
    for (let i = 0; i < all.length; i++) {
      const w = all[i], found = ownersOf(i);
      if (!found) {
        const key = norm(w.raw); if (/^(?:ने|ne)$/i.test(all[i + 1]?.raw ?? '') && beside(i + 1) && [...w.raw].length > 2 && !DOER.has(w.raw.normalize('NFC').toLowerCase()) && !nobody.has(key) && !EVERYDAY.has(key)) { swap(w.from, w.to, []); continue; }
        if (INDIAN.test(w.raw) || !large(w.raw) || [...w.raw].length < 3 || NOBODY.has(key) || nobody.has(key) || EVERYDAY.has(key)) continue;
        // Reads like a name that is not on the list.
        const mid = !starts(i), pair = i + 2 < all.length && follows(i, AND) && large(all[i + 2].raw), row = mid && /^,\s*$/.test(text.slice(all[i - 1].to, w.from)) && (follows(i, AND) || text[w.to] === ','); if (follows(i, PEOPLE_DO) || pair || row || (mid && (after(i, BEFORE_PEOPLE) || parts.some(p => p.length > 3 && apartByOne(p, key))))) swap(w.from, w.to, []);
        continue;
      }
      let { who, to } = found, stranger = i > 0 && TITLES.has(norm(all[i - 1].raw)) && /^\.? $/.test(text.slice(all[i - 1].to, w.from)); const from = w.from;
      while (to === all[i].to && beside(i + 1)) {
        const more = ownersOf(i + 1, true); if (!more) break; const both = new Set([...who].filter(n => more.who.has(n)));
        if (!both.size) { // "Rehan Shah", where Rehan is a Khan: somebody else.
          if (text.slice(all[i].to, all[i + 1].from) === ' ' && large(all[i].raw) && large(all[i + 1].raw) && !INDIAN.test(all[i].raw)) { stranger = true; to = more.to; i++; } break; }
        who = both; to = more.to; i++;
      }
      swap(from, to, stranger ? [] : [...who].sort((a, b) => a - b), !INDIAN.test(all[i].raw) && to === all[i].to - 1);
    }
    swaps.sort((a, b) => a.from - b.from); let out = '', at = 0; const places: { from: number; to: number; a: number; b: number }[] = [];
    for (const s of swaps) { out += text.slice(at, s.from); places.push({ from: out.length, to: out.length + s.put.length, a: s.from, b: s.to }); out += s.put; at = s.to; }
    out += text.slice(at);
    const point = (n: number, end: boolean) => { let shift = 0; for (const p of places) { if (n >= p.to) shift = p.b - p.to; else { if (n > p.from) return end ? p.b : p.a; break; } } return n + shift; };
    return { text: out, labels, back: (from, to) => [point(from, false), point(to, true)] };
  }
  const labelsIn = (t: string) => [...new Set([...t.matchAll(LABEL)].map(m => m[0]))];
  return { hide, labelsIn, who: l => byLabel.get(l) ?? null, show: (t, as) => t.replace(LABEL, l => as(l) ?? 'a child'), name(l) {
    const i = children.findIndex((_c, n) => l === labelOf(n)), who = byLabel.get(l); if (!who) return null; if (i < 0) return who.said;
    const full = children[i].names[0] ?? '', first = cut(full)[0]; return first && firsts.filter(f => f === firsts[i]).length === 1 ? full.slice(0, first.to).trim() : full;
  } };
}
