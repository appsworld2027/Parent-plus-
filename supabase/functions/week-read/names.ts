// Does a name come from the coach's words, and where does it stand in them? Compared by how it sounds, because "ड्रॉइंग" may come back as "Drawing": both are written in Latin letters, and then only the consonants
// that both spellings keep are compared (vowels, h, y and an English w differ from one spelling to the next). A small slip of the pen counts as the same word. A name made of anything the coach did not say, also a translated one, does not pass.
const LETTERS: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'ch', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'e', ओ: 'o', औ: 'o', ऑ: 'o', ऍ: 'e', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'e', 'ो': 'o', 'ौ': 'o', 'ॉ': 'o', 'ॅ': 'e', 'ं': 'n', 'ँ': 'n' };
const NUMBERS = [['one', 'ek', 'एक'], ['two', 'do', 'दो'], ['three', 'teen', 'तीन'], ['four', 'char', 'chaar', 'चार'], ['five', 'panch', 'paanch', 'पांच', 'पाँच'], ['six', 'chhe', 'chhah', 'छह', 'छः', 'छे'], ['seven', 'saat', 'सात'], ['eight', 'aath', 'आठ'], ['nine', 'nau', 'नौ'], ['ten', 'das', 'दस'], ['eleven', 'gyarah', 'ग्यारह'], ['twelve', 'barah', 'baarah', 'बारह'],
  ['thirteen', 'terah', 'तेरह'], ['fourteen', 'chaudah', 'चौदह'], ['fifteen', 'pandrah', 'पंद्रह', 'पन्द्रह'], ['sixteen', 'solah', 'सोलह'], ['seventeen', 'satrah', 'सत्रह'], ['eighteen', 'atharah', 'अठारह'], ['nineteen', 'unnis', 'उन्नीस'], ['twenty', 'bees', 'बीस']];
/** The names of the first letters in Hindi: "बैच ए" is "Batch A". */
const ABC = ['ए', 'बी', 'सी', 'डी', 'ई', 'एफ'];
const SAME = new Map([...NUMBERS.flatMap((all, i) => all.map(w => [w.normalize('NFKC'), String(i + 1)] as const)), ...ABC.map((w, i) => [w.normalize('NFKC'), 'abcdef'[i]] as const)]);
/** Words an AI adds to a name without inventing anything. A name of these alone still has to be said. */
const PLAIN = new Set(['class', 'classes', 'batch', 'batches', 'group', 'क्लास', 'कक्षा', 'बैच', 'ग्रुप', 'की', 'का', 'के'].map(w => w.normalize('NFKC')));
const HINDI = /[\u0900-\u097f]/;
/** One spelling for figures, capitals and the apostrophe inside a word: "Beginner's" is "beginners". */
const plainText = (t: string) => t.normalize('NFKC').toLowerCase().replace(/(?<=\p{L})['’ʼ](?=\p{L})/gu, '').replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x0966));
export type Token = { word: string; from: number; to: number };
const tokens = (plain: string): Token[] => [...plain.matchAll(/\p{L}[\p{L}\p{M}]*|\p{N}+/gu)].map(m => ({ word: SAME.get(m[0]) ?? m[0], from: m.index, to: m.index + m[0].length }));

const latin = (w: string) => (HINDI.test(w) ? [...w.normalize('NFD').replace(/\u093c/g, '')].map((ch, i, all) => (LETTERS[ch] ? LETTERS[ch] + (LETTERS[all[i + 1]] ? 'a' : '') : VOWELS[ch] ?? '')).join('') : w.normalize('NFD').replace(/\p{M}/gu, ''));
/** What an English spelling leaves open, said the other way: a soft g, an s that buzzes, a ch said as k, a w that is heard as v, a last t that is not heard ("ballet"). */
const OPEN: [RegExp, string][] = [[/g(?=[eiy])/g, 'j'], [/(?<=[aeiouy])s(?=[aeiouy])/g, 'j'], [/ch/g, 'k'], [/w/g, 'v'], [/et$/, 'e']];
type Sound = { bones: string; /** The vowels too, one way of writing each. */ whole: string };
const RULES: [RegExp, string][] = [[/[ts]ion/g, 'sn'], [/gh(?=t)/g, ''], [/^kn/, 'n'], [/sch/g, 'sk'], [/ph/g, 'f'], [/ck/g, 'k'], [/sh/g, 's'], [/ch(?=r)/g, 'k']];
const LATER: [RegExp, string][] = [[/ch/g, '1'], [/c(?=[eiy])/g, 's'], [/[cq]/g, 'k'], [/x/g, 'ks'], [/z/g, 'j'], [/m(?=[bpf])/g, 'n']];
const WHOLE: [RegExp, string][] = [[/(?<=[^aeiou])h/g, ''], [/[ae][iy]/g, 'e'], [/ee|ea/g, 'i'], [/oo|ou/g, 'u'], [/y/g, 'i'], [/(.)\1+/g, '$1']];
const apply = (s: string, rules: [RegExp, string][]) => rules.reduce((t, [re, to]) => t.replace(re, to), s);
const sound = (s: string): Sound => { const t = apply(s, LATER); return { bones: t.replace(/[aeiouwyh]/g, '').replace(/(.)\1+/g, '$1'), whole: apply(t, WHOLE) }; };
/** As written first, then every other way of saying it. */
function sounds(l: string): Sound[] { let all = [apply(l, RULES)]; for (const [re, to] of OPEN) all = [...all, ...all.map(s => s.replace(re, to)).filter((s, i) => s !== all[i])]; return all.map(sound); }
export function apart(a: string, b: string): number { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; }
type Heard = { word: string; hindi: boolean; latin: string; sounds: Sound[]; at: number[] };
const hear = (word: string): Heard => { const l = latin(word); return { word, hindi: HINDI.test(word), latin: l, sounds: sounds(l), at: [] }; };
const stem = (w: string) => (w.length > 3 && /^[a-z]+s$/.test(w) ? w.slice(0, -1) : w);
/** One or two consonants are too little by themselves: then the vowels have to be alike as well. */
const alike = (a: Sound, b: Sound) => a.bones === b.bones && (a.bones.length > 2 || apart(a.whole, b.whole) <= Math.floor(Math.max(a.whole.length, b.whole.length) / 3));
/** Two words written as one: "skate boarding" is "Skateboarding". A letter or number beside a word ("Batch A") stays its own word. */
const joined = (a: string | undefined, b: string | undefined) => (a && b && a.length > 2 && b.length > 2 ? a + b : '');

export type Listener = { text: string; tokens: Token[]; /** Where a name stands in the words, from and to; empty when it is not in them. */ find(name: string): { from: number; to: number }[]; /** Said letter for letter, but for a "class" or "batch" and the way a number is written. */ exact(name: string): boolean; /** The words of a name that were said, where others were not; null when nothing is left that could be a name. */ part(name: string): string | null };
/** Every word of the coach is listened to once, whatever the number of names. */
export function listen(words: string): Listener {
  const text = plainText(words), all = tokens(text), known = new Map<string, Heard>(), byBones = new Map<string, Heard[]>(), bySize = new Map<string, Heard[]>(), stems = new Map<string, Heard[]>();
  const add = <K,>(m: Map<K, Heard[]>, k: K, h: Heard) => { const l = m.get(k); if (l) { if (!l.includes(h)) l.push(h); } else m.set(k, [h]); };
  const learn = (word: string, at: number) => {
    if (!word) return; let h = known.get(word);
    if (!h) { known.set(word, h = hear(word)); if (!/\d/.test(word)) { add(stems, stem(word), h); if (h.latin.length > 2) for (const s of h.sounds) if (s.bones) add(byBones, s.bones, h); if (h.latin.length > 4) add(bySize, `${h.latin[0]}${h.latin.length}`, h); } }
    h.at.push(at);
  };
  all.forEach((t, i) => { learn(t.word, i); learn(joined(t.word, all[i + 1]?.word), i); });
  const cache = new Map<string, number[]>();
  /** The places of a word, or of one that sounds the same. */
  const places = (word: string): number[] => {
    if (!word) return []; const had = cache.get(word); if (had) return had;
    const out = new Set(known.get(word)?.at);
    if (!/\d/.test(word)) {
      for (const h of stems.get(stem(word)) ?? []) h.at.forEach(i => out.add(i));
      if (!out.size) {
        const a = hear(word), size = a.latin.length, near = new Set<Heard>(); if (size > 2) for (const s of a.sounds) for (const h of byBones.get(s.bones) ?? []) near.add(h);
        for (const h of near) if (Math.abs(h.latin.length - size) <= Math.max(3, Math.max(h.latin.length, size) / 2) && (a.hindi === h.hindi ? alike(a.sounds[0], h.sounds[0]) : a.sounds.some(s => h.sounds.some(t => alike(s, t))))) h.at.forEach(i => out.add(i));
        if (!out.size && size > 4) for (let n = Math.max(5, size - 2); n <= size + 2; n++) { const slips = Math.min(n, size) > 7 ? 2 : 1; if (Math.abs(n - size) <= slips) for (const h of bySize.get(`${a.latin[0]}${n}`) ?? []) if (apart(a.latin, h.latin) <= slips) h.at.forEach(i => out.add(i)); }
      }
    }
    const list = [...out].sort((x, y) => x - y); cache.set(word, list); return list;
  };
  const bare = (l: Token[]) => ` ${l.map(t => t.word).filter(w => !PLAIN.has(w)).join(' ')} `, row = bare(all);
  return { text, tokens: all, exact: name => row.includes(bare(tokens(plainText(name)))), part(name) {
    const left = name.split(/\s+/).filter(w => { const own = tokens(plainText(w)).map(t => t.word); return own.length > 0 && own.every(x => places(x).length > 0); });
    return left.some(w => w.length > 3 && !PLAIN.has(plainText(w))) ? left.join(' ') : null;
  }, find(name) {
    const own = [...new Set(tokens(plainText(name)).map(t => t.word))], where = own.map((w, i) => { const at = places(w); return at.length ? at : [...places(joined(own[i - 1], w)), ...places(joined(w, own[i + 1]))]; });
    if (!where.some(l => l.length) || !own.every((w, i) => where[i].length || PLAIN.has(w))) return [];
    // Where most of its words stand together.
    const hits = new Map<number, number[]>(); where.forEach((l, i) => l.forEach(at => hits.set(at, [...(hits.get(at) ?? []), i]))); const at = [...hits.keys()].sort((x, y) => x - y), reach = own.length + 2;
    const windows = at.map((from, i) => { const mine = new Set<number>(); let last = from; for (let j = i; j < at.length && at[j] < from + reach; j++) { const before = mine.size; hits.get(at[j])!.forEach(k => mine.add(k)); if (mine.size > before) last = at[j]; } return { from, last, n: mine.size }; }), best = Math.max(...windows.map(w => w.n));
    const out: { from: number; to: number }[] = []; let end = -1; for (const w of windows) if (w.n === best && w.from > end) { out.push({ from: all[w.from].from, to: all[w.last].to }); end = w.last; }
    return out;
  } };
}
export const fromWords = (name: string, words: string): boolean => listen(words).find(name).length > 0;
