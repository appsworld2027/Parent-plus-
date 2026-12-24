// "How do you write it in your language?" (QA-DEF-13739, 13719, 13720; P125's ruling of 24 Dec 2026, provisional): the coach's own spelling of a child's name counts like the typed name. Fictional names only.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { childNamesOf, forgetNames, namesIn } from '../src/shared/childNames';
import { loadSpellings, notChecked, saveSpelling, scriptToAsk, scriptsOf, suggestSpelling, type Script, type Spellings } from '../src/shared/ownSpelling';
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
    expect(await loadSpellings(server(null, { code: 'PGRST202', message: 'no function' }), 'home')).toEqual({ scripts: [], said: [] });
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
