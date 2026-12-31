// An ending is found however it is written (B1 of PR #963): the list holds one folded spelling ("નૂં"), people write "નું". Every ending of the list, in every spelling that folds to it, on a child who is on the list. All names are invented.
import { describe, expect, test } from 'vitest';
import { ENDINGS, TAILS, canon } from '../src/shared/childNames';
import { toParent } from '../src/v6/memory/rules';
import { classmates } from '../src/v6/memory/names';
import { sortWords } from '../src/v6/review/sort';
import { disguise, endingWritten } from '../supabase/functions/_shared/review/names';
import { canon as serverCanon } from '../supabase/functions/_shared/review/words';

const LONG = 'ीूীূੀੂીૂୀୂ', SHORT = 'िुিুਿੁિુିୁ', CHILLU: Record<string, string[]> = { 'ണ്': ['ൺ', 'ണ്\u200D'], 'ന്': ['ൻ', 'ന്\u200D'], 'ര്': ['ർ', 'ര്\u200D'], 'ല്': ['ൽ', 'ല്\u200D'], 'ള്': ['ൾ', 'ള്\u200D'] };
/** Every way to write what the list holds: a short vowel for a long one, the other nasal sign, a last letter of Malayalam as one sign, the parts of a letter apart. */
const spellings = (e: string): string[] => {
  let all = ['']; for (const c of e) { const n = LONG.indexOf(c), ways = n >= 0 ? [c, [...SHORT][[...LONG].indexOf(c)]] : c === 'ं' ? [c, 'ँ'] : [c]; all = all.flatMap(a => ways.map(w => a + w)); }
  for (const [two, ones] of Object.entries(CHILLU)) all = all.flatMap(a => (a.endsWith(two) ? [a, ...ones.map(o => a.slice(0, -two.length) + o)] : [a]));
  return [...new Set([...all, ...all.map(a => a.normalize('NFC')), ...all.map(a => a.normalize('NFD'))])];
};
const NAMES: [RegExp, string, string][] = [[/[\u0900-\u097F]/, 'मीरा', 'कबीर'], [/[\u0980-\u09FF]/, 'মীরা', 'কবীর'], [/[\u0A00-\u0A7F]/, 'ਮੀਰਾ', 'ਕਬੀਰ'], [/[\u0A80-\u0AFF]/, 'મીરા', 'કબીર'], [/[\u0B00-\u0B7F]/, 'ମୀରା', 'କବୀର'], [/[\u0B80-\u0BFF]/, 'மீரா', 'கபீர்'], [/[\u0C00-\u0C7F]/, 'మీరా', 'కబీర్'], [/[\u0C80-\u0CFF]/, 'ಮೀರಾ', 'ಕಬೀರ್'], [/[\u0D00-\u0D7F]/, 'മീരാ', 'കബീർ']];
const KIDS = [{ id: 'rehan', name: 'Rehan Rao' }, { id: 'mira', name: 'Mira Sen' }, { id: 'kabir', name: 'Kabir Das' }];
const ALL = [...new Set([...ENDINGS, ...TAILS])], book = () => disguise(KIDS.map(k => ({ id: k.id, names: [k.name] })));

describe('an ending on a listed name', () => {
  test('is found in every spelling, and the name before it is what is left', () => {
    const missed: string[] = []; let n = 0;
    for (const e of ALL) for (const s of spellings(e)) for (const [script, mira, kabir] of NAMES) if (script.test(s)) for (const name of [mira, kabir]) { n++; if (endingWritten(name + s, canon(e.normalize('NFC'))) !== name.length) missed.push(name + s); }
    expect(n).toBeGreaterThan(250); expect(missed).toEqual([]);
  });
  test('the rule of the server spells as the rule of the app does', () => { for (const w of [...ALL.flatMap(spellings), 'ज़ोया', 'आँचल', 'नन्दिनी', 'अदिति', 'ऑस्कर', 'અરુણ', 'അരുൺ']) expect(serverCanon(w), w).toBe(canon(w)); });
  test('leaves the child found, whatever the spelling: nobody reads the name on another page', () => {
    const missed: string[] = [];
    for (const e of ALL) for (const s of spellings(e)) for (const [script, mira, kabir] of NAMES) if (script.test(s)) {
      const mark = /^\p{M}/u.test(s), id = mark ? 'kabir' : 'mira', word = (mark ? kabir.replace(/[\u0BCD\u0C4D\u0CCD]$/, '').replace(/ർ$/, 'റ') : mira) + s, b = book(), h = b.hide(`${word} 7`);
      if (!h.labels.some(l => b.who(l)?.ids.includes(id))) missed.push(`${word} (${e})`);
      if (toParent([{ body: `${word} 7`, safety: null } as never], KIDS, 'rehan').length) missed.push(`sent: ${word}`);
    }
    expect(missed).toEqual([]);
  });
});
describe('"-નું", the finding', () => {
  const others: [string, string][] = [['Mira', 'મીરા'], ['Kabir', 'કબીર'], ['Aarav', 'આરવ'], ['Tanvi', 'તન્વી'], ['Uday', 'ઉદય'], ['Geet', 'ગીત'], ['Raj', 'રાજ'], ['Akshar', 'અક્ષર'], ['Laya', 'લયા'], ['Niyam', 'નિયમ'], ['Samman', 'સમ્માન']];
  const kids = [{ id: 'Rehan', name: 'Rehan Rao' }, ...others.map(([a]) => ({ id: a, name: `${a} Sen` }))], ctx = { children: kids, everyone: [], activities: [], skills: [], way: 'said' } as never;
  test.each(others)("Rehan saw %s's work: not for Rehan's parent", (_a, gu) => {
    expect(toParent([{ body: `${gu}નું કામ જોયું`, safety: null } as never], kids, 'Rehan')).toEqual([]);
    for (const l of sortWords(`રેહાન ${gu}નું કામ જોયું.`, ctx) as { student: string | null; text: string; safety: unknown }[]) if (l.student === 'Rehan' && l.text.includes(gu)) expect(toParent([{ body: l.text, safety: l.safety } as never], kids, 'Rehan')).toEqual([]);
  });
  test('"Rehan\'s balance is good" is Rehan\'s', () => { expect((sortWords('રેહાનનું બેલેન્સ સારું છે.', ctx) as { student: string | null }[]).map(l => l.student)).toEqual(['Rehan']); });
  test('and on the page a classmate stands there', () => { expect(classmates('મીરાનું કામ જોયું', kids, 'Rehan', ((k: string) => k) as never)).not.toContain('મીરા'); });
});
describe('in a word of thousands of letters', () => {
  const long = 'कमर'.repeat(1500);
  test.each([['as it is', 'को'], ['with many signs nobody sees', `क${'\u200B'.repeat(400)}ो`], ['with many dots below', `क${'\u093C'.repeat(400)}ो`]])('an ending is found %s', (_, end) => { expect(endingWritten(long + end, 'को')).toBe(long.length); });
  test('and what is no ending of it is not', () => { for (const e of ENDINGS) expect(endingWritten(`${long}q`, canon(e))).toBe(-1); });
});
