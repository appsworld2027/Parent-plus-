// "How do you write it in your language?" (QA-DEF-13739, 13719, 13720; P125's ruling of 24 Dec 2026, provisional): the coach's own spelling of a child's name counts like the typed name. Fictional names only.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { childNamesOf, forgetNames, namesIn } from '../src/shared/childNames';
import { namesToSay, NOTHING_KNOWN, soundsLike, whyNotFits, fitsScript, loadSpellings, notChecked, saveSpelling, scriptToAsk, scriptsOf, suggestSpelling, type Script, type Spellings } from '../src/shared/ownSpelling';
import { namesInNote } from '../src/voice/service';
import { COMMON, WORLD } from './names-scripts-cases';

vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() }));

const kids = [{ id: 'a', name: 'Justin Das' }, { id: 'b', name: 'रिया' }, { id: 'c', name: 'Farah' }];
const server = (data: unknown, error: unknown = null) => ({ rpc: vi.fn(async () => ({ data, error })) });
const said = (...l: [string, Script, string | null][]) => ({ scripts: ['devanagari'], said: l.map(([student, script, written]) => ({ student, script, written })) });
afterEach(() => forgetNames());

describe('the check knows the spelling', () => {
  it('a name in the coach’s spelling is refused like the typed one, also with an ending; without the answer it goes unseen', async () => {
    const text = 'जस्टिनने गायले';
    expect(namesIn(text, childNamesOf(kids))).toEqual({ certain: false, ask: [] });
    await loadSpellings(server(said(['a', 'devanagari', 'जस्टिन'])), 'home');
    expect(namesIn(text, childNamesOf(kids)).certain).toBe(true); expect(namesIn('जस्टिन गाया', childNamesOf(kids))).toMatchObject({ certain: true, word: 'जस्टिन' });
  });
  it('in a note for that child it is their own name; for another child it is not', async () => {
    await loadSpellings(server(said(['a', 'devanagari', 'जस्टिन'])), 'home'); const note = (studentId: string, text: string) => namesInNote({ studentId, text, scope: 'student' }, kids);
    expect(note('a', 'जस्टिन ने गाया')).toEqual({ certain: false, ask: [] }); expect(note('b', 'जस्टिन ने गाया').certain).toBe(true); expect(note('a', 'Farah ने गाया').certain).toBe(true);
  });
  it('two children of one first name do not lock each other out (P266)', async () => {
    const two = [{ id: 'a', name: 'Riya Das' }, { id: 'b', name: 'Riya Shah' }, { id: 'c', name: 'Dev' }]; await loadSpellings(server(said(['a', 'devanagari', 'रिया दास'], ['b', 'devanagari', 'रिया शाह'], ['c', 'devanagari', 'देव'])), 'home'); const note = (studentId: string, text: string) => namesInNote({ studentId, text, scope: 'student' }, two);
    for (const t of ['रिया ने अच्छा गाया', 'रियाने गायले', 'Riya sang', 'रिया दास ने गाया', 'Riya Das ने गाया']) expect([t, note('a', t)]).toEqual([t, { certain: false, ask: [] }]);
    for (const t of ['रिया शाह ने गाया', 'Riya Shah sang', 'शाह ने गाया', 'देव ने रिया की मदद की']) expect([t, note('a', t).certain]).toEqual([t, true]);
  });
  it('another child whose first name is this child’s last name, in the coach’s spelling', async () => {
    const two = [{ id: 'a', name: 'Aarav Dev' }, { id: 'b', name: 'Dev' }]; await loadSpellings(server(said(['a', 'devanagari', 'आरव देव'], ['b', 'devanagari', 'देव'])), 'home'); const note = (text: string) => namesInNote({ studentId: 'a', text, scope: 'student' }, two).certain;
    expect([note('आरव देव ने गाया'), note('Aarav Dev sang'), note('देव ने आरव की मदद की'), note('Dev helped Aarav')]).toEqual([false, false, true, true]);
  });
  it('a child who has left keeps the spelling; a skipped one adds nothing; signing out forgets all', async () => {
    await loadSpellings(server(said(['a', 'devanagari', 'जस्टिन'], ['c', 'devanagari', null])), 'home');
    expect(childNamesOf([{ ...kids[0], archived_at: '2026-01-01' }, kids[2]])).toEqual([{ name: 'Justin Das', left: true }, { name: 'जस्टिन', left: true }, 'Farah']);
    forgetNames(); expect(childNamesOf(kids)).toEqual(['Justin Das', 'रिया', 'Farah']);
  });
  it('one answer given counts at once; a new list replaces what was known of that academy only', async () => {
    await saveSpelling(server(null), { student: 'c', name: 'Farah', script: 'devanagari', written: ' फ़राह ' }); expect(childNamesOf([kids[2]])).toEqual(['Farah', 'फ़राह']);
    await loadSpellings(server(said(['a', 'devanagari', 'जस्टिन'])), 'home'); await loadSpellings(server(said()), 'home'); expect(childNamesOf([kids[0]])).toEqual(['Justin Das']);
  });
});

describe('the server', () => {
  it('sends the name on the screen, and says what the server refuses', async () => {
    const ok = server(null); await saveSpelling(ok, { student: 'c', name: 'Farah', script: 'urdu', written: 'فرح' }); expect(ok.rpc).toHaveBeenCalledWith('v6_save_child_spelling', { target_student: 'c', was: 'Farah', script_in: 'urdu', written_in: 'فرح' });
    await expect(saveSpelling(server(null, { code: 'P0409', message: 'x' }), { student: 'c', name: 'Farah', script: 'urdu', written: 'فرح' })).rejects.toMatchObject({ code: 'P0409' }); expect(childNamesOf([kids[2]])).toEqual(['Farah', 'فرح']);
  });
  it('without the function nothing is asked; any other fault is a fault', async () => {
    expect(await loadSpellings(server(null, { code: 'PGRST202', message: 'no function' }), 'home')).toBe(NOTHING_KNOWN);
    await expect(loadSpellings(server(null, { code: '42501', message: 'no' }), 'home')).rejects.toMatchObject({ code: '42501' });
  });
});

describe('when it is asked', () => {
  const s = (scripts: Script[], ...l: [string, Script, string | null][]): Spellings => ({ scripts, said: said(...l).said });
  it('only for a name typed in another script than the coach writes in', () => {
    expect(scriptToAsk('Riya', 'x', s(['devanagari']))).toBe('devanagari'); expect(scriptToAsk('रिया', 'x', s(['devanagari']))).toBeNull(); expect(scriptToAsk('Riya', 'x', s(['latin']))).toBeNull(); expect(scriptToAsk('रिया', 'x', s(['latin']))).toBe('latin');
    expect(scriptToAsk('زویا', 'x', s(['devanagari']))).toBe('devanagari'); expect(scriptToAsk('Riya', 'x', s([]))).toBeNull(); expect(scriptToAsk('Riya', null, s(['latin', 'tamil']))).toBe('tamil'); expect(scriptToAsk('王小明', 'x', s(['latin']))).toBeNull(); expect(scriptToAsk('  ', null, s(['tamil']))).toBeNull();
  });
  it('once: not after an answer and not after a skip; the next script comes after the first', () => {
    expect(scriptToAsk('Riya', 'x', s(['devanagari'], ['x', 'devanagari', 'रिया']))).toBeNull(); expect(scriptToAsk('Riya', 'x', s(['devanagari'], ['x', 'devanagari', null]))).toBeNull(); expect(scriptToAsk('Riya', 'x', s(['devanagari', 'tamil'], ['x', 'devanagari', null]))).toBe('tamil');
  });
  it('not checked: no written answer in the script of the text', () => {
    const list = [{ id: 'a', name: 'Justin' }, { id: 'b', name: 'रिया' }, { id: 'c', name: 'Farah' }, { id: 'd', name: '王小明' }];
    expect(notChecked('आज सबने गाया', list, s([]))).toEqual(['a', 'c']); expect(notChecked('आज सबने गाया', list, s([], ['a', 'devanagari', 'जस्टिन'], ['c', 'devanagari', null]))).toEqual(['c']);
    expect(notChecked('Everyone sang', list, s([]))).toEqual(['b']); expect(notChecked('आज dance class में सबने गाया', list, s([]))).toEqual(['a', 'c']); expect(notChecked('123 !', list, s([]))).toEqual([]); expect(notChecked('', list, s([]))).toEqual([]);
  });
  it('the scripts of a text', () => { expect(scriptsOf('Riya ने गाया')).toEqual(['devanagari']); expect(scriptsOf('She sang')).toEqual(['latin']); expect(scriptsOf('రియా పాడింది')).toEqual(['telugu']); expect(scriptsOf('7.')).toEqual([]); });
});

describe('the suggestion', () => {
  it('from the table of English names, in the scripts it has', () => { expect(suggestSpelling('John', 'devanagari')).toBe('जॉन'); expect(suggestSpelling('john', 'tamil')).toBe('ஜான்'); expect(suggestSpelling('Mohammed', 'malayalam')).toBe('മുഹമ്മദ്'); });
  it('by sound for the others; every word of the name', () => {
    expect(suggestSpelling('Riya', 'devanagari')).toBe('रिया'); expect(suggestSpelling('Rohan Das', 'devanagari')).toBe('रोहन दास'); expect(suggestSpelling('Tara', 'gujarati')).toBe('તારા'); expect(suggestSpelling('Rohan', 'telugu')).toBe('రోహన్'); expect(suggestSpelling('Rohan', 'malayalam')).toBe('രോഹൻ'); expect(suggestSpelling('रोहन', 'latin')).toBe('Rohan'); expect(suggestSpelling('रिया', 'latin')).toBe('Riya'); expect(suggestSpelling('रिया', 'gujarati')).toBe('રિયા');
  });
  it('nothing where it would be a guess', () => { expect(suggestSpelling('Riya', 'urdu')).toBe(''); expect(suggestSpelling('زویا', 'devanagari')).toBe(''); expect(suggestSpelling('王小明', 'latin')).toBe(''); expect(suggestSpelling('', 'tamil')).toBe(''); });
  it('is always letters of that script, and for common names the check would know it', () => {
    const own: Script[] = ['devanagari', 'gujarati', 'gurmukhi', 'bengali', 'odia', 'tamil', 'telugu', 'kannada', 'malayalam']; const names = [...new Set([...COMMON, ...WORLD].map(p => p[0]))];
    for (const script of own) for (const n of names) { const w = suggestSpelling(n, script); if (w) expect([n, script, w, scriptsOf(w)]).toEqual([n, script, w, [script]]); }
    const right = COMMON.filter(([latin, hindi]) => suggestSpelling(latin, 'devanagari') === hindi).length; console.log('suggestions exactly right in Hindi:', right, 'of', COMMON.length); expect(right).toBeGreaterThan(COMMON.length * 0.5);
  });
});

const hindi: Spellings = { scripts: ['latin', 'devanagari'], said: [{ student: 'k1', script: 'devanagari', written: 'रिया' }, { student: 'k2', script: 'devanagari', written: null }] };
describe('what the screens rely on (P281): when it is asked', () => {
  it('only for another script than the name stands in, once, and never where the coach writes in none', () => {
    expect([scriptToAsk('Riya', null, hindi), scriptToAsk('Riya', 'k1', hindi), scriptToAsk('Kabir', 'k2', hindi), scriptToAsk('Tara', 'k3', hindi)]).toEqual(['devanagari', null, null, 'devanagari']);
    expect([scriptToAsk('Riya', 'k3', NOTHING_KNOWN), scriptToAsk('Riya', 'k3', { ...hindi, scripts: ['latin'] }), scriptToAsk('123', 'k3', hindi), scriptToAsk('तारा', 'k3', hindi)]).toEqual([null, null, null, 'latin']);
  });
  it('an answer is in that script and no other', () => { expect([fitsScript('रिया', 'devanagari'), fitsScript('Riya', 'devanagari'), fitsScript('रिया R', 'devanagari'), fitsScript(' ', 'devanagari')]).toEqual([true, false, false, false]); });
});
describe('the screens: what a message was not checked for', () => {
  const kids = [{ id: 'k1', name: 'Riya' }, { id: 'k2', name: 'Kabir' }, { id: 'k3', name: 'तारा' }];
  it('a child nobody answered for, in the script of the message; left out counts as no answer', () => { expect(notChecked('आज सबने अच्छा काम किया', kids, hindi)).toEqual(['k2']); expect(notChecked('Good work today', kids, hindi)).toEqual(['k3']); expect(notChecked('आज', kids, { scripts: [], said: [] })).toEqual(['k1', 'k2']); });
});
describe('the screens: the server', () => {
  const says = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }) });
  it('one without it asks nothing; odd rows are left out; another fault is told', async () => {
    expect(await loadSpellings(says(null, { code: 'PGRST202' }), 'a')).toEqual(NOTHING_KNOWN); expect(await loadSpellings(says({ scripts: ['klingon', 'tamil'], said: [null, { student: 'k', script: 'tamil', written: 5 }] }), 'a')).toEqual({ scripts: ['tamil'], said: [{ student: 'k', script: 'tamil', written: null }] });
    await expect(loadSpellings(says(null, { code: '500' }), 'a')).rejects.toBeTruthy(); await expect(saveSpelling(says(null, { code: '42501' }), { student: 'k', name: 'Riya', script: 'tamil', written: 'ரியா' })).rejects.toBeTruthy();
  });
});
describe('an answer that is no good', () => {
  it('says what is wrong with it (QA-DEF-13774)', () => { expect(['Balwinder', 'બલવિંદર', 'ब', 'बल्लू2', 'ब'.repeat(61), '', 'बल्लू'].map(w => whyNotFits(w, 'devanagari'))).toEqual(['letters', 'letters', 'short', 'signs', 'long', 'letters', null]); });
  it('an everyday word does not sound like the name; the usual spelling and the suggestion do (QA-DEF-13763)', () => {
    for (const [name, w] of [['Balwinder', 'और'], ['Adrian', 'आज'], ['Meera', 'है'], ['Zubin', 'चिड़िया'], ['Adrian', 'अदिति']]) expect([w, soundsLike(name, w)]).toEqual([w, false]);
    for (const [name, w] of [['Balwinder', 'बलविंदर'], ['Meera', 'मीरा'], ['John', 'जॉन'], ['Rohan Das', 'रोहन दास'], ['Justin', suggestSpelling('Justin', 'devanagari')], ['रिया', 'Ria']]) expect([w, soundsLike(name, w)]).toEqual([w, true]);
  });
});
describe('whose names the line says (QA-DEF-14907)', () => {
  const kids = (...names: string[]) => names.map((name, i) => ({ id: `n${i}`, name }));
  it('three and a number; one more is named, not counted', () => { expect(namesToSay(kids('Aarav', 'Diya', 'Kabir'), ['आज'])).toEqual({ names: ['Aarav', 'Diya', 'Kabir'], more: 0 }); expect(namesToSay(kids('Aarav', 'Diya', 'Kabir', 'Rohan'), ['आज'])).toEqual({ names: ['Aarav', 'Diya', 'Kabir', 'Rohan'], more: 0 }); expect(namesToSay(kids('Aarav', 'Diya', 'Kabir', 'Rohan', 'Zoya'), ['आज'])).toEqual({ names: ['Aarav', 'Diya', 'Kabir'], more: 2 }); });
  it('first, and every one of them, the children that no rule of sound compares with these letters', () => {
    expect(namesToSay(kids('Aarav', 'Diya', 'Kabir', 'Rohan', 'Zoya', 'عائشہ'), ['आयशा ने गाया'])).toEqual({ names: ['عائشہ', 'Aarav', 'Diya'], more: 3 });
    expect(namesToSay(kids('Aarav', 'عائشہ', 'ஆதி', 'عمر', 'Diya', 'ആദി', 'Kabir'), ['आज'])).toEqual({ names: ['عائشہ', 'ஆதி', 'عمر', 'ആദി'], more: 3 });
  });
});
