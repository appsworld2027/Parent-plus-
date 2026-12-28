// The founder's pages (scripts/build-v6-side-by-side.mjs): every screen, and every state of the two sheets of V6.6, is on them, with the app beside it or the plain words that it is not built yet.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SCREEN_STATES, builtRows, freePort, latest, pickState, readScreens, sheetStates, specsFor, steps, tally, wordsOf } from '../scripts/v6-side-by-side-states.mjs';

const doc = readFileSync('docs/product/coach-v6/03-SCREENS.md', 'utf8'), sheets = sheetStates(doc), screens = readScreens(doc);
const builders = doc.slice(doc.indexOf('## V6.6 for the builders'));

describe('what the founder pages must show', () => {
  it('FP-01 all 45 states of the two sheets, each with the line that reaches it', () => {
    expect(sheets.map(s => s.id)).toEqual(Array.from({ length: 45 }, (_, i) => `V6-SHT-${String(i + 1).padStart(2, '0')}`));
    expect(sheets.filter(s => !/act\('(cr|rv)/.test(s.line)).map(s => s.id)).toEqual([]);
    expect(sheets.filter(s => s.sheet === 'Record anything')).toHaveLength(27); expect(sheets.filter(s => s.sheet === 'Class review')).toHaveLength(18);
    expect(sheets[0].label).toBe('How to start: audio, video, photo, a file, or write; Start this way next time');
  });
  it('FP-02 the 63 screens in the order of V6', () => { expect(screens).toHaveLength(63); expect(new Set(screens.map(s => s.route)).size).toBe(63); });
  it('FP-03 each new or changed screen has its states, by lines that stand in 03-SCREENS', () => {
    const routes = new Set(SCREEN_STATES.map(s => s.route)), listed = JSON.parse(readFileSync('testing/v6/not-yet-v66.json', 'utf8')).flatMap((l: { route?: string }) => l.route ?? []);
    for (const r of [...listed, 'actm', 'recs', 'rec1', 'chist', 'crec', 'teach', 'shr1']) expect(routes, r).toContain(r);
    for (const s of SCREEN_STATES) { expect(screens.some(x => x.route === s.route), s.route).toBe(true); for (const part of s.parts) if (part !== 'WAIT') expect(builders, `${s.route}, ${s.label}`).toContain(part); }
    expect(new Set(SCREEN_STATES.map(s => `${s.route} ${s.label}`)).size).toBe(SCREEN_STATES.length);
  });
  it('FP-04 a line with a wait is run in parts', () => {
    expect(steps(["act('crsave',1)", 'WAIT', "act('crsee',1)", 'render()'])).toEqual(["act('crsave',1)", "act('crsee',1);render()"]);
    expect(steps(sheets[25].parts)).toEqual(["setStage(9);render();act('crdemo:ai',1);act('crsave',1)", '']);
  });
});
describe('which state a comparison shows', () => {
  const states = [{ id: 'A', words: ['Recording', 'Pause', 'Stop', '0:04', 'Class of Mira'] }, { id: 'B', words: ['Paused', 'Continue', 'Stop', '0:04', 'Class of Mira'] }, { id: 'C', words: ['Saved', 'Done', 'See in Recordings'] }];
  it('FP-05 by its words, also when the names and times are the app’s', () => {
    expect(pickState({ title: 'x', words: ['Recording', 'Pause', 'Stop', '0:31', 'Class of Diya'] }, states)).toBe('A'); expect(pickState({ title: 'x', words: ['Paused', 'Continue', 'Stop', '1:10', 'Class of Diya'] }, states)).toBe('B');
  });
  it('FP-06 nothing alike is no state, and never a guess', () => { expect(pickState({ title: 'x', words: ['Fees', 'Send a reminder'] }, states)).toBeUndefined(); expect(pickState({ title: 'x', words: [] }, states)).toBeUndefined(); });
  it('FP-07 a test that names its row is believed; one that names several is read by its words', () => {
    const rows = [{ id: 'V6-SHT-03', words: states[0].words }, { id: 'V6-SHT-04', words: states[1].words }];
    expect(pickState({ title: 'matches V6, V6-SHT-03', words: states[1].words }, rows)).toBe('V6-SHT-03'); expect(pickState({ title: 'V6-SHT-03, V6-SHT-04', words: states[1].words }, rows)).toBe('V6-SHT-04');
  });
  it('FP-08 words are compared without numbers and sizes of letters', () => { expect([...wordsOf(['0:06', 'Up to 3 MINUTES'])]).toEqual(['up', 'to', 'minutes']); });
});
describe('what is built', () => {
  it('FP-13 done, or in progress with code and a test; a row that was only opened is not built', () => {
    const csv = ['id,kind,item,wave,status,start_from,code_paths,test_paths,evidence,reference,note', 'V6-SCR-60,screen,"chist: Class history, ""x""",V6.6,In progress,src/a.ts,,,,r,', 'V6-SHT-01,sheet state,"a, b",V6.6,In progress,,src/b.tsx,testing/v6/b.spec.ts,,r,', 'V6-SHT-02,sheet state,c,V6.6,Done,,src/b.tsx,x,y,r,', 'V6-SHT-03,sheet state,d,V6.6,To do,src/b.tsx,,,,r,'].join('\n');
    expect([...builtRows(csv)]).toEqual(['V6-SHT-01', 'V6-SHT-02']);
  });
});
describe('what is counted', () => {
  const shot = (o: object) => ({ spec: 'a.spec.ts', title: 't', subject: 'drawing', v6: '1', app: '2', retry: 0, taken: 1, differences: [], ...o });
  it('FP-09 a repeated test counts once, with its last pictures', () => { expect(latest([shot({}), shot({ retry: 1, app: '3' }), shot({ retry: 1, app: '4', taken: 2 }), shot({ title: 'u' })]).map((x: { app: string }) => x.app)).toEqual(['3', '4', '2']); });
  it('FP-10 a comparison is different when its test failed; what a passing test left aside is not', () => {
    const t = tally([shot({ differences: ['left aside on purpose'] }), shot({ title: 'bad', differences: ['"Save" x: V6 1, app 9', 'missing text "Done"'] })], new Set(['a.spec.ts bad', 'b.spec.ts never came to its picture']));
    expect(t).toEqual({ comparisons: 2, different: 1, differences: 2, stopped: ['b.spec.ts never came to its picture'] });
  });
  it('FP-11 the specs of the new screens and sheets are found by what is in them, whatever their tests are called', () => {
    expect(specsFor([['new-sheet.spec.ts', "await v6.evaluate(`act('crdemo:cam',1)`)"], ['chist.spec.ts', '// V6-SCR-60'], ['fees.spec.ts', '// V6-SCR-41'], ['not-yet-v66.spec.ts', "act('cropen',1)"], ['x.spec.ts', '// V6-SHT-28']])).toEqual(['new-sheet.spec.ts', 'chist.spec.ts', 'x.spec.ts']);
  });
  it('FP-12 a port somebody uses is left alone', async () => {
    const { createServer } = await import('node:net'), taken = createServer(); await new Promise<void>(r => { taken.listen(0, '127.0.0.1', r); }); const port = (taken.address() as { port: number }).port;
    try { expect(await freePort(port)).not.toBe(port); } finally { taken.close(); }
  });
});
