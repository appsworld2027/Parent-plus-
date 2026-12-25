// What the AI answered, before anyone sees it: only real days, real hours and short names, each class once. What does not hold is dropped, never put right by guessing.
export const WAYS = ['voice', 'photo', 'text'] as const, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const, MARKS = ['name', 'days', 'time'] as const;
export type Way = (typeof WAYS)[number];
type Day = (typeof DAYS)[number]; type Mark = (typeof MARKS)[number];
/** One class as week-read answers it. Null or an empty list: the coach did not say it. `worked_out`: what the AI had to conclude. */
export type ReadClass = { name: string | null; days: Day[]; start: string | null; end: string | null; place: string | null; worked_out: Mark[] };
const MOST = 30, NAME_MAX = 100, PLACE_MAX = 60;

const HOUR = /^(?:[01]\d|2[0-3]):[0-5]\d$/, CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;
const text = (v: unknown, max: number): string | null | undefined => { if (v === null || v === undefined) return null; if (typeof v !== 'string') return undefined; const t = v.trim(); return t.length > max || CONTROL.test(t) ? undefined : t || null; };
const hour = (v: unknown): string | null | undefined => (v === null || v === undefined ? null : typeof v === 'string' && HOUR.test(v) ? v : undefined);
const listOf = <T extends string>(v: unknown, all: readonly T[]): T[] | undefined => (Array.isArray(v) && v.every(x => (all as readonly unknown[]).includes(x)) ? all.filter(x => v.includes(x)) : undefined);
/** Morning or evening was said, or the hour was written so that it can only be one. Without that an hour is always something worked out. */
const HALF_SAID = /(?<!\p{L})(?:p\s?\.?\s?m|(?<!\bi\s)a\s?\.?\s?m)(?!\p{L})|(?<!\p{L})(?:morning|afternoon|evening|noon|night|midnight|subah|savere|dopahar|dopaher|shaam|sham|raat)(?!\p{L})|सुबह|सवेरे|दोपहर|शाम|रात|एएम|पीएम|(?<!\d)(?:0\d|1[3-9]|2[0-3])[:.][0-5]\d/iu;
const SOMEONES_HOME = /^.+['’]s?\s+(?:home|house|flat|place)$/iu, A_HOME = /(?<!\p{L})(?:homes?|houses?|flat|place|ghar)(?!\p{L})|घर|होम/iu;

/** Null: the answer has not the form that was asked for. */
export function checkClasses(answer: unknown, words: string): ReadClass[] | null {
  const list = (answer as { classes?: unknown } | null)?.classes; if (!Array.isArray(list)) return null;
  const out: ReadClass[] = [], seen = new Set<string>(), halfSaid = HALF_SAID.test(words);
  for (const v of list) {
    if (out.length === MOST) break; if (!v || typeof v !== 'object') continue;
    const c = v as Record<string, unknown>, said = text(c.name, NAME_MAX), where = text(c.place, PLACE_MAX), start = hour(c.start), until = hour(c.end), all = listOf(c.days, DAYS), marks = listOf(c.worked_out, MARKS);
    if (said === undefined || where === undefined || start === undefined || until === undefined || !all || !marks || (start && until && until <= start)) continue;
    // A name or place the coach did not give is taken away. The day and hour stay: the coach sees a class to complete, not one that is missing without a word.
    const name = said && fromWords(said, words) ? said : null, place = !where ? null : SOMEONES_HOME.test(where) || /^home$/i.test(where) ? (A_HOME.test(words) ? 'Home' : null) : fromWords(where, words) ? where : null; // before "home" may stand a child's name
    const key = (d: string) => `${d}|${start}|${name?.normalize('NFKC').toLowerCase()}`, days = all.filter(d => !seen.has(key(d)));
    if ((!name && !all.length && !start) || (all.length ? !days.length : seen.has(key('')))) continue;
    for (const d of days.length ? days : ['']) seen.add(key(d));
    out.push({ name, days, start, end: start ? until : null, place, worked_out: MARKS.filter(m => (m === 'name' ? !!name && marks.includes(m) : m === 'days' ? days.length > 0 && marks.includes(m) : !!start && (marks.includes(m) || !halfSaid))) });
  }
  return out;
}

// Does a name come from the coach's words? Compared by how it sounds, because "ड्रॉइंग" may come back as "Drawing": both are written in Latin letters, and then only the consonants that both spellings keep are
// compared (vowels, h, y and an English w differ from one spelling to the next). A small slip of the pen counts as the same word. A name made of anything the coach did not say, also a translated one, does not pass.
const LETTERS: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'ch', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'e', ओ: 'o', औ: 'o', ऑ: 'o', ऍ: 'e', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'e', 'ो': 'o', 'ौ': 'o', 'ॉ': 'o', 'ॅ': 'e', 'ं': 'n', 'ँ': 'n' };
const NUMBERS = [['one', 'ek', 'एक'], ['two', 'do', 'दो'], ['three', 'teen', 'तीन'], ['four', 'char', 'chaar', 'चार'], ['five', 'panch', 'paanch', 'पांच', 'पाँच'], ['six', 'chhe', 'छह', 'छः'], ['seven', 'saat', 'सात'], ['eight', 'aath', 'आठ'], ['nine', 'nau', 'नौ'], ['ten', 'das', 'दस'], ['eleven', 'gyarah', 'ग्यारह'], ['twelve', 'barah', 'बारह']];
/** Words an AI adds to a name without inventing anything. A name of these alone still has to be said. */
const PLAIN = new Set(['class', 'classes', 'batch', 'batches', 'group', 'क्लास', 'कक्षा', 'बैच', 'ग्रुप', 'की', 'का', 'के'].map(w => w.normalize('NFKC')));
const latin = (w: string) => (/[\u0900-\u097f]/.test(w) ? [...w.normalize('NFD').replace(/\u093c/g, '')].map((ch, i, all) => (LETTERS[ch] ? LETTERS[ch] + (LETTERS[all[i + 1]] ? 'a' : '') : VOWELS[ch] ?? '')).join('') : w.normalize('NFD').replace(/\p{M}/gu, ''));
/** `letters` turns one letter an English spelling leaves open into the other way of saying it: a soft g, an s that buzzes, a ch said as k, a w that is heard as v. */
const OPEN: ((s: string) => string)[] = [s => s.replace(/g(?=[eiy])/g, 'j'), s => s.replace(/(?<=[aeiou])s(?=[aeiou])/g, 'j'), s => s.replace(/ch/g, 'k'), s => s.replace(/w/g, 'v')];
const sounds = (w: string, letters: typeof OPEN) => letters.reduce((s, f) => f(s), w.replace(/[ts]ion/g, 'sn').replace(/gh(?=t)/g, '').replace(/^kn/, 'n').replace(/sch/g, 'sk').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/sh/g, 's').replace(/ch(?=r)/g, 'k'))
  .replace(/ch/g, '1').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks').replace(/z/g, 'j').replace(/m(?=[bpf])/g, 'n').replace(/[aeiouwyh]/g, '').replace(/(.)\1+/g, '$1');
function apart(a: string, b: string): number { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; }
type Heard = { word: string; hindi: boolean; latin: string; /** As written first, then every other way of saying it. */ sounds: string[] };
const hear = (word: string): Heard => { const l = latin(word); return { word, hindi: /[\u0900-\u097f]/.test(word), latin: l, sounds: Array.from({ length: 2 ** OPEN.length }, (_, n) => sounds(l, OPEN.filter((_f, i) => n & (1 << i)))) }; };
const tokens = (t: string): string[] => (t.normalize('NFKC').toLowerCase().match(/\p{L}[\p{L}\p{M}]*|\p{N}+/gu) ?? []).map(w => { const n = NUMBERS.findIndex(all => all.includes(w)); return n >= 0 ? String(n + 1) : w.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x0966)); });
const same = (a: Heard, b: Heard): boolean => {
  if (a.word === b.word) return true; if (/\d/.test(a.word + b.word)) return false;
  const short = Math.min(a.latin.length, b.latin.length), long = Math.max(a.latin.length, b.latin.length); if (short < 3 || long - short > Math.max(3, long / 2)) return false;
  const off = apart(a.latin, b.latin); if (off <= (short >= 8 ? 2 : short >= 5 ? 1 : 0)) return true;
  const near = (s: string) => s.length > 2 || (!!s && off <= Math.floor(long / 2)); // one or two consonants are too little by themselves
  return a.hindi === b.hindi ? a.sounds[0] === b.sounds[0] && near(a.sounds[0]) : a.sounds.some(s => b.sounds.includes(s) && near(s));
};
/** Two words written as one: "skate boarding" is "Skateboarding". A letter or number beside a word ("Batch A") stays its own word. */
const joined = (a: string | undefined, b: string | undefined) => (a && b && a.length > 2 && b.length > 2 ? a + b : '');
export function fromWords(name: string, words: string): boolean {
  const own = tokens(name), all = tokens(words), said = [...new Set([...all, ...all.map((w, i) => joined(w, all[i + 1]))])].filter(Boolean).map(hear), heard = (w: string) => !!w && said.some(s => same(hear(w), s));
  const found = own.map((w, i) => heard(w) || heard(joined(own[i - 1], w)) || heard(joined(w, own[i + 1])));
  return found.some(Boolean) && own.every((w, i) => found[i] || PLAIN.has(w));
}
