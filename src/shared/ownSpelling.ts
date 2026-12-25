// "How do you write it in your language?" (QA-DEF-13739, 13719, 13720; P125, 24 Dec 2026, provisional; docs/product/coach-v6/05-DECISIONS.md section 19). No rule of sound finds every name, so the coach says once how they write a child
// whose name is typed in another script. That spelling counts like the typed name, here (childNamesOf, ownNameOf) and in the database (202612252300_v6_names_joined.sql). It is private: only for this check, and only for who may read the name.
import { ENGLISH_NAMES } from './englishNames';
import { knowSpellings, namesIn } from './childNames';

/** The letters of each script, without its digits: the same ranges in the database (spelling_letters). */
export const LETTERS = {
  latin: 'A-Za-z\u00C0-\u024F\u1E00-\u1EFF', devanagari: '\u0900-\u0963\u0970-\u097F', gujarati: '\u0A80-\u0AE5\u0AF0-\u0AFF', gurmukhi: '\u0A00-\u0A65\u0A70-\u0A7F', bengali: '\u0980-\u09E5\u09F0-\u09FF', odia: '\u0B00-\u0B65\u0B70-\u0B7F',
  tamil: '\u0B80-\u0BE5', telugu: '\u0C00-\u0C65\u0C70-\u0C7F', kannada: '\u0C80-\u0CE5\u0CF0-\u0CFF', malayalam: '\u0D00-\u0D65\u0D70-\u0D7F', urdu: '\u0620-\u065F\u066E-\u06D3\u06D5-\u06EF\u06FA-\u06FF',
} as const;
export type Script = keyof typeof LETTERS;
const SCRIPTS = Object.keys(LETTERS) as Script[], FINDS = Object.fromEntries(SCRIPTS.map(s => [s, new RegExp(`[${LETTERS[s]}]{2}`, 'u')])) as Record<Script, RegExp>;
/** `written` null: the coach skipped it. */
export type Spelling = { student: string; script: Script; written: string | null; /** Someone else's answer that this coach may not change: the owner's stands (202612253300). */ kept?: true };
/** `scripts`: the ones this coach writes to families in, from what they sent; [] when not known. */
export type Spellings = { scripts: readonly Script[]; said: readonly Spelling[]; /** They could not be read: nobody knows what was written. */ unread?: true };
/** Not read, or a server without the question. Then nothing is asked, and where a name is written in other letters than the text the screens say that it could not be checked (QA-DEF-13784). */
export const NOTHING_KNOWN: Spellings = { scripts: [], said: [], unread: true };
type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };

/** The scripts a text is written in. English words stand in every language, so Latin counts only when nothing else does. Same in the database (text_scripts). */
export function scriptsOf(text: string): Script[] { const own = SCRIPTS.filter(s => s !== 'latin' && FINDS[s].test(text)); return own.length ? own : FINDS.latin.test(text) ? ['latin'] : []; }
/** 2 to 60 letters of that script, as the server takes them (v6_save_child_spelling). */
export const fitsScript = (written: string, script: Script): boolean => { const w = written.normalize('NFC').replace(/\s+/g, ' ').trim(), l = LETTERS[script]; return [...w].length >= 2 && [...w].length <= 60 && FINDS[script].test(w) && new RegExp(`^[${l}][${l}\\u0300-\\u036F\\u200C\\u200D .'’\\-]*$`, 'u').test(w); };
/** What is wrong with an answer, or null: other letters, one letter only, more than 60, or a digit or sign in it (QA-DEF-13774). */
export function whyNotFits(written: string, script: Script): 'letters' | 'short' | 'long' | 'signs' | null {
  const w = written.normalize('NFC').replace(/\s+/g, ' ').trim(); if (fitsScript(w, script)) return null; const its = new RegExp(`[${LETTERS[script]}]`, 'u'), other = SCRIPTS.some(s => s !== script && new RegExp(`[${LETTERS[s]}]`, 'u').test(w));
  return other || !its.test(w) ? 'letters' : [...w].length > 60 ? 'long' : FINDS[script].test(w) ? 'signs' : 'short';
}
/** Does it sound like the name, by the rule or by the suggestion? Else it may be a slip: an everyday word would stop every message. */
export const soundsLike = (name: string, written: string): boolean => { const w = written.trim().split(/\s+/), found = (x: string) => { const r = namesIn(x, [name]); return r.certain || r.ask.length > 0; }; return found(w[0]) || w.some(found) || w.join(' ') === suggestSpelling(name, scriptsOf(written)[0] ?? 'latin'); };
/** Answers of this academy, and from now on part of the name check. A server without them: nothing is asked. */
export async function loadSpellings(client: Rpc, academy: string): Promise<Spellings> {
  const r = await client.rpc('v6_child_spellings', { target_academy: academy });
  if (r.error) { if (['PGRST202', '42883'].includes(String((r.error as { code?: unknown }).code ?? ''))) return NOTHING_KNOWN; throw r.error; }
  const d = (r.data ?? {}) as { scripts?: unknown; said?: unknown }, known = (s: unknown): s is Script => SCRIPTS.includes(s as Script);
  const said = (Array.isArray(d.said) ? d.said as Spelling[] : []).filter(x => typeof x?.student === 'string' && known(x.script)).map(x => ({ student: x.student, script: x.script, written: typeof x.written === 'string' && x.written ? x.written : null, ...(x.kept === true && { kept: true as const }) }));
  knowSpellings(said, academy); return { scripts: Array.isArray(d.scripts) ? d.scripts.filter(known) : [], said };
}
/** `name`: the one on the screen; corrected meanwhile, or written by the owner before an invited coach, the server refuses (P0409). 22023: not 2 to 60 letters of that script. 42501: not theirs. */
export async function saveSpelling(client: Rpc, a: { student: string; name: string; script: Script; written: string | null }): Promise<void> {
  const written = a.written === null ? null : a.written.replace(/\s+/g, ' ').trim(), r = await client.rpc('v6_save_child_spelling', { target_student: a.student, was: a.name, script_in: a.script, written_in: written });
  if (r.error) throw r.error; knowSpellings([{ student: a.student, script: a.script, written }]);
}
/** The script to ask this child's spelling in, or null: typed in it already, answered, skipped, or not known. `student` null: a child being added now. */
export function scriptToAsk(name: string, student: string | null, s: Spellings): Script | null {
  const typed = scriptsOf(name); if (!typed.length) return null;
  return s.scripts.find(x => !typed.includes(x) && !s.said.some(a => a.student === student && a.script === x)) ?? null;
}
/** The children this text is not checked for in its own script: typed in another one, and no written answer. A skipped child stays here. */
export function notChecked(text: string, children: readonly { id: string; name: string }[], s: Spellings): string[] {
  const scripts = scriptsOf(text); if (!scripts.length) return [];
  return children.filter(c => { const typed = scriptsOf(c.name); return typed.length > 0 && scripts.some(x => !typed.includes(x) && !s.said.some(a => a.student === c.id && a.script === x && a.written)); }).map(c => c.id);
}

/** Whose names the line says (QA-DEF-14907): first, and never only counted, the children no rule of sound compares with these letters (Urdu beside Hindi, Malayalam beside Tamil); then up to three in all. One more is named, not counted. */
export function namesToSay(children: readonly { name: string }[], texts: readonly string[]): { names: string[]; more: number } {
  const written = [...new Set(texts.flatMap(scriptsOf))], silent = (name: string) => { const typed = scriptsOf(name); return !typed.includes('latin') && written.some(x => x !== 'latin' && !typed.includes(x)); };
  const first = children.filter(c => silent(c.name)), all = [...first, ...children.filter(c => !first.includes(c))].map(c => c.name), said = Math.max(first.length, 3), shown = all.length <= said + 1 ? all.length : said;
  return { names: all.slice(0, shown), more: all.length - shown };
}

// ---------- The suggestion: a first try the coach accepts or corrects, never used unseen ----------
const BLOCK: Partial<Record<Script, number>> = { devanagari: 0x900, bengali: 0x980, gurmukhi: 0xA00, gujarati: 0xA80, odia: 0xB00, tamil: 0xB80, telugu: 0xC00, kannada: 0xC80, malayalam: 0xD00 };
const TABLE = new Map(ENGLISH_NAMES.map(row => { const [name, ...own] = row.split(' '); return [name, own] as const; })), BACK = new Map([...TABLE].reverse().flatMap(([name, own]) => own.map(o => [o, name] as const)));
const FAMILY_NAMES: Record<string, string> = { das: 'दास', shah: 'शाह', rao: 'राव', khan: 'खान', singh: 'सिंह', kaur: 'कौर', sharma: 'शर्मा', verma: 'वर्मा', varma: 'वर्मा', gupta: 'गुप्ता', kumar: 'कुमार', kumari: 'कुमारी', patil: 'पाटील', patel: 'पटेल', joshi: 'जोशी', iyer: 'अय्यर', nair: 'नायर', reddy: 'रेड्डी', roy: 'रॉय', sen: 'सेन', jain: 'जैन', mehta: 'मेहता', desai: 'देसाई', more: 'मोरे', pawar: 'पवार', kulkarni: 'कुलकर्णी', deshpande: 'देशपांडे' };
const SOUNDS: [string, string][] = [['ksh', 'क्ष'], ['dny', 'ज्ञ'], ['chh', 'छ'], ['jn', 'ज्ञ'], ['ch', 'च'], ['sh', 'श'], ['th', 'थ'], ['dh', 'ध'], ['bh', 'भ'], ['kh', 'ख'], ['gh', 'घ'], ['jh', 'झ'], ['Th', 'ठ'], ['ph', 'फ'], ['ck', 'क'], ['x', 'क्स'], ['k', 'क'], ['q', 'क'], ['c', 'क'], ['g', 'ग'], ['j', 'ज'], ['t', 'त'], ['d', 'द'], ['n', 'न'], ['p', 'प'], ['f', 'फ'], ['b', 'ब'], ['m', 'म'], ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['v', 'व'], ['w', 'व'], ['s', 'स'], ['h', 'ह'], ['z', 'ज़'], ['X', 'ष'], ['N', 'ण'], ['T', 'ट']];
const VOWELS: [string, string, string][] = [['aa', 'आ', 'ा'], ['A', 'आ', 'ा'], ['I', 'इ', 'ि'], ['U', 'ऊ', 'ू'], ['R', 'ऋ', 'ृ'], ['ee', 'ई', 'ी'], ['ii', 'ई', 'ी'], ['oo', 'ऊ', 'ू'], ['uu', 'ऊ', 'ू'], ['ai', 'ऐ', 'ै'], ['au', 'औ', 'ौ'], ['ou', 'औ', 'ौ'], ['a', 'अ', ''], ['i', 'इ', 'ि'], ['u', 'उ', 'ु'], ['e', 'ए', 'े'], ['o', 'ओ', 'ो']];
/** The habits of spelling a name, before its letters are read one by one. A, I, U, R, X, N, T: आ, a last short इ, ऊ, ऋ, ष, ण, ट. */
const HABITS: [RegExp, string][] = [[/^rhea$/, 'riya'], [/ah$/, 'a'], [/([^aeiou])y$/, '$1i'], [/i(?=[aeo])/g, 'iy'], [/gya/g, 'jna'], [/nder$/, 'ndar'], [/raj$/, 'rAj'], [/([^aeiou])ir$/, '$1eer'], [/([aeiou])([yz])an$/, '$1$2An'], [/^ri(?=sh|t[^aeiou]?[aiv])/, 'R'], [/(?<=[kdvmgt]|^h|^s)ri(?=[^aeiouy])|(?<=[km])ru(?=[^aeiouy])|(?<=^p)ri(?=th)/g, 'R'],
  [/(?<=r|u)sh(?!an)/g, 'X'], [/sh(?=[nt])/g, 'X'], [/Xt/g, 'XT'], [/(?<=X)n/g, 'N'], [/(?<=[^m]r[aiu]?|^r[aiu]?)n(?=[aiuv]|$)/g, 'N'], [/(?<=[^aeiou][^ ]*)a(?=n(?:sh|t$|j|g))/g, 'A'], [/^([^aeiou]{1,3})a([^aeiou]+)([ai])$/, '$1A$2$3'], [/(t|dh)i$/, '$1I'], [/u(?=rv)/, 'U']];
function toDevanagari(word: string): string {
  let w = HABITS.reduce((s, [from, to]) => s.replace(from, to), word), out = '', cluster = false;
  while (w) {
    const v = VOWELS.find(([l]) => w.startsWith(l));
    if (v) { const last = w.length === v[0].length; out += cluster ? (last && v[0] === 'a' ? 'ा' : last && v[0] === 'i' ? 'ी' : v[2]) : v[1]; cluster = false; w = w.slice(v[0].length); continue; }
    const c = SOUNDS.find(([l]) => w.startsWith(l)); if (!c) return '';
    if (cluster) out = /न$/.test(out) && /^[कखगघचछजझतथदधटठडढशसह]/.test(c[1]) ? `${out.slice(0, -1)}ं` : /म$/.test(out) && /^[पफबभ]/.test(c[1]) ? `${out.slice(0, -1)}ं` : `${out}्`;
    out += c[1]; cluster = true; w = w.slice(c[0].length);
  }
  return out;
}
const TAMIL: Record<string, string> = { ख: 'க', ग: 'க', घ: 'க', छ: 'ச', झ: 'ஜ', ठ: 'ட', ड: 'ட', ढ: 'ட', थ: 'த', द: 'த', ध: 'த', फ: 'ப', ब: 'ப', भ: 'ப', श: 'ஷ', 'ॉ': 'ா', 'ॅ': 'ே' };
/** A Devanagari spelling in another script of the same family: their blocks stand in the same order. */
function toBlock(own: string, to: Script): string {
  const base = BLOCK[to]!, shift = (c: string) => { const n = c.codePointAt(0)!; return n >= 0x900 && n < 0x980 ? String.fromCodePoint(base + n - 0x900) : c; }; if (to === 'devanagari') return own;
  let w = own.normalize('NFD'); if (to !== 'gujarati' && to !== 'gurmukhi') w = w.replace(/़/g, ''); if (to !== 'gujarati' && to !== 'tamil') w = w.replace(/ॉ/g, to === 'malayalam' ? 'ो' : 'ा').replace(/ॅ/g, 'े');
  if (to === 'tamil') w = w.replace(/ृ/g, '्रि');
  if (['tamil', 'malayalam', 'bengali', 'odia'].includes(to)) w = w.replace(/ं(?=[कखगघ])/g, 'ङ्').replace(/ं(?=[चछजझ])/g, 'ञ्').replace(/ं(?=[टठडढ])/g, 'ण्').replace(/ं(?=[तथदध])/g, 'न्').replace(/ं(?=[पफबभ])/g, 'म्');
  if (to === 'tamil') w = w.replace(/ं/g, 'न्').replace(/(?!^)न(?!्[तथदध])/g, 'ऩ');
  if (to === 'malayalam') w = w.replace(/(?<=.{2})ा$/, '');
  if (to === 'gurmukhi') w = w.replace(/ृ/g, '्रि').replace(/[शष]/g, 'स़').replace(/्(?![रहव])/g, '');
  let out = [...w].map(c => (to === 'tamil' && TAMIL[c]) || (to === 'bengali' && ({ व: 'ভ', य: 'য়', ळ: 'ল' })[c]) || (to === 'odia' && ({ व: 'ୱ', य: 'ୟ' })[c]) || (to === 'gurmukhi' && ({ 'ं': 'ੰ', ळ: 'ਲ' })[c]) || shift(c)).join('');
  if (to === 'bengali') out = out.replace(/\u09CDয়/g, '\u09CDয');
  if (['tamil', 'telugu', 'kannada', 'malayalam'].includes(to)) { const virama = String.fromCodePoint(base + 0x4D); if (/[क-हऩ]$/.test(w) && !/ा$/.test(own)) out += virama; }
  if (to === 'malayalam') for (const [a, b] of [['ന്', 'ൻ'], ['ര്', 'ർ'], ['ല്', 'ൽ'], ['ള്', 'ൾ'], ['ണ്', 'ൺ']]) if (out.endsWith(a)) out = out.slice(0, -a.length) + b;
  return out.normalize('NFC');
}
const ROMAN: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h',
  अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e', 'ॆ': 'e', 'ॊ': 'o' };
function toLatin(own: string): string {
  const w = own.replace(/ज्ञ/g, 'ग्य'), at = [...w]; let out = '', spoken = false;
  for (let i = 0; i < at.length; i++) {
    const c = at[i], next = at[i + 1] ?? ''; if (c === '्' || c === 'ः') continue; if (c === 'ं' || c === 'ँ') { out += /[पफबभ]/.test(next) ? 'm' : 'n'; continue; }
    const l = ROMAN[c]; if (!l) return ''; out += l; if (!/[क-ह]/.test(c)) { spoken = true; continue; }
    if (next && /[ा-्]/.test(next)) continue; // its own vowel, or none
    const rest = at.slice(i + 1), last = !rest.length, closes = spoken && /^[क-ह][ा-ौ]/.test(rest.join('')) && !/[्ं]/.test(at[i - 1] ?? ''); // कमला: Kamla
    if (last ? at[i - 1] === '्' && /[यर]/.test(c) : !closes) { out += 'a'; spoken = true; }
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}
/** A first try at `name` in `script`, or '' when there is no good one (Urdu, a script outside the list, letters it does not know). */
export function suggestSpelling(name: string, script: Script): string {
  const from = scriptsOf(name); if (from.length !== 1 || !BLOCK[script] && script !== 'latin') return ''; const words = name.normalize('NFC').trim().split(/\s+/);
  const made = words.map(raw => {
    if (from[0] === script) return raw;
    if (from[0] === 'latin') {
      const w = raw.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase(), own = TABLE.get(w), here = own?.find(o => scriptsOf(o)[0] === script), hindi = own?.find(o => scriptsOf(o)[0] === 'devanagari');
      if (here) return here; const d = hindi ?? FAMILY_NAMES[w] ?? (/^[a-z]+$/.test(w) ? toDevanagari(w) : ''); return d && toBlock(d, script);
    }
    if (from[0] === 'tamil' || !BLOCK[from[0]]) return ''; // Tamil has one letter for several sounds
    const known = BACK.get(raw), d = [...raw.normalize('NFC')].map(c => { const n = c.codePointAt(0)!, b = BLOCK[from[0]]!; return n >= b && n < b + 0x80 ? String.fromCodePoint(0x900 + n - b) : c; }).join('');
    if (script === 'latin') return known ? known.charAt(0).toUpperCase() + known.slice(1) : toLatin(d.normalize('NFD').replace(/़/g, ''));
    return toBlock(d, script);
  });
  const all = made.join(' '); return made.every(Boolean) && scriptsOf(all).join() === script ? all : '';
}
