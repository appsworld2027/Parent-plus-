// The founder's pages (scripts/build-v6-side-by-side.mjs): every screen, and every state of the two sheets of V6.6, is on them, with the app beside it or the plain words that it is not built yet.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIGHT, SCREEN_STATES, TITLES, builtRows, freePort, latest, lighter, pickState, readScreens, replacedWords, sameWords, sheetStates, specsFor, steps, tally, wordsOf } from '../scripts/v6-side-by-side-states.mjs';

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
  it('FP-21 the record sheet is recognised by what V6 itself holds, not by words that nearly every step has', () => {
    const one = (id: string, held: object, ...words: string[]) => ({ id, words, held }), rows = [one('V6-SHT-05', { step: 'shoot', mode: 'video', st: 'ready' }, 'Record video'), one('V6-SHT-10', { step: 'review', mode: 'text', st: 'ready' }, 'What happened?', 'Title'), one('V6-SHT-11', { step: 'shoot', mode: 'audio', st: 'ready', fail: 'off' }, 'Try again'), one('V6-SHT-14', { step: 'review', mode: 'video', ai: 'run' }, 'What happened?', 'Stop'),
      one('V6-SHT-15', { step: 'review', mode: 'video', ai: 'fail' }, 'What happened?', 'AI is busy'), one('V6-SHT-17', { step: 'review', mode: 'photo' }, 'Mira', 'Share a picture'), one('V6-SHT-19', { step: 'review', mode: 'photo' }, 'Mira', 'Only a picture with one child'), one('V6-SHT-23', { step: 'review', mode: 'photo', ask: 'draft' }, 'Continue'), one('V6-SHT-26', { step: 'kept', mode: 'video', ai: 'done' }, 'Saved'), one('V6-SHT-27', { step: 'kept', mode: 'photo', shr: true }, 'Saved')];
    const at = (held: object, ...words: string[]) => pickState({ title: 'x', words, held }, rows);
    expect(at({ step: 'review', mode: 'video', ai: 'fail' }, 'What happened?', 'Stop')).toBe('V6-SHT-15'); expect(at({ step: 'shoot', mode: 'audio', st: 'ready', fail: 'none' }, 'No microphone was found')).toBe('V6-SHT-11'); expect(at({ step: 'kept', mode: 'audio' }, 'Saved')).toBe('V6-SHT-26'); expect(at({ step: 'review', mode: 'audio', ask: 'draft' }, 'Audio')).toBe('V6-SHT-23');
    expect(at({ step: 'shoot', mode: 'video', st: 'live' }, 'Record video')).toBe('V6-SHT-05'); // the camera runs, nothing is recorded
    expect(at({ step: 'review', mode: 'audio', st: 'ready' }, 'What happened?', 'Title')).toBeUndefined(); // V6 lists no state for a sound to check
    expect(at({ step: 'review', mode: 'photo', st: 'ready' }, 'Diya', 'Only a picture with one child')).toBe('V6-SHT-19'); // the same step: then the words
  });
  it('FP-22 a pair without words is of no state', () => { expect(pickState({ title: 'only looked at' }, states)).toBeUndefined(); });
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
    expect(t).toEqual({ comparisons: 2, looked: 0, different: 1, differences: 2, stopped: ['b.spec.ts never came to its picture'] });
  });
  it('FP-11 the specs of the new screens and sheets are found by what is in them, whatever their tests are called', () => {
    expect(specsFor([['new-sheet.spec.ts', "await v6.evaluate(`act('crdemo:cam',1)`)"], ['chist.spec.ts', '// V6-SCR-60'], ['fees.spec.ts', '// V6-SCR-41'], ['not-yet-v66.spec.ts', "act('cropen',1)"], ['x.spec.ts', '// V6-SHT-28']])).toEqual(['new-sheet.spec.ts', 'chist.spec.ts', 'x.spec.ts']);
  });
  it('FP-14 a test that says it compares is taken in, "as V6 draws it" too', () => {
    const takes = (title: string) => new RegExp(TITLES).test(title);
    for (const t of ['matches V6, drawing', 'an unfinished review: Home offers to go on with it or to discard it, as V6 draws it', 'the camera ready, recording, paused, and for a photo, stand as V6 draws them', 'two enquiries are counted as V6 counts them']) expect(takes(t), t).toBe(true);
    expect(takes('Save: the video is gone from memory and phone')).toBe(false);
    const titles = readdirSync('testing/v6').filter(f => f.endsWith('.spec.ts')).flatMap(f => [...readFileSync(`testing/v6/${f}`, 'utf8').matchAll(/\btest\((['`])(.+?)\1, async/g)].map(m => m[2])).filter(t => /as V6 draws/.test(t));
    expect(titles.length).toBeGreaterThan(5); expect(titles.filter(t => !takes(t))).toEqual([]);
  });
  it('FP-15 a pair that is only looked at is counted by itself, never as a comparison', () => {
    expect(tally([shot({}), shot({ title: 'the picture itself', looked: true })], new Set())).toEqual({ comparisons: 1, looked: 1, different: 0, differences: 0, stopped: [] });
  });
  it('FP-12 a port somebody uses is left alone', async () => {
    const { createServer } = await import('node:net'), taken = createServer(); await new Promise<void>(r => { taken.listen(0, '127.0.0.1', r); }); const port = (taken.address() as { port: number }).port;
    try { expect(await freePort(port)).not.toBe(port); } finally { taken.close(); }
  });
});
describe('what the page says about V6’s own words', () => {
  it('FP-16 whatever stands in the picture and not in V6 is named, also a row a test drew into V6 before the page opened', () => {
    const state = { id: 'student: Overview', words: ['Aarav', '9 Dec', 'Share feedback for Aarav'], sheet: [] };
    expect(replacedWords({ words: ['Aarav', '2 Dec', 'Share feedback for Aarav', 'Safety card', 'Safety card'], sheet: [], changed: [['kept back'], []] }, state)).toEqual([['kept back', '9 Dec'], ['2 Dec', 'Safety card']]);
  });
  it('FP-17 on a sheet only the sheet’s words count, not those of the screen behind it', () => {
    const state = { id: 'V6-SHT-13', words: ['Recordings', 'Check and choose', 'Mon, 21 Dec'], sheet: ['Check and choose', 'Mon, 21 Dec'] };
    expect(replacedWords({ words: ['Home', 'Check and choose', 'Wed, 23 Dec'], sheet: ['Check and choose', 'Wed, 23 Dec'] }, state)).toEqual([['Mon, 21 Dec'], ['Wed, 23 Dec']]);
  });
  it('FP-18 without a known state it is what the test itself replaced', () => { expect(replacedWords({ words: ['a'], sheet: [], changed: [['x'], ['y']] }, undefined)).toEqual([['x'], ['y']]); expect(replacedWords({ words: ['a'], sheet: ['a'] }, undefined)).toEqual([[], []]); });
  it('FP-19 two states with the same words, a tick apart, are not told apart: neither is called "not compared" when the other is there', () => {
    expect(sameWords(['Beginners', '40 min', 'Moment'], ['Moment', 'Beginners', '39 min'])).toBe(true); expect(sameWords(['Beginners', 'Moment'], ['Beginners'])).toBe(false); expect(sameWords([], [])).toBe(false);
  });
});
describe('a page opens on a phone’s connection', () => {
  it('FP-20 a page that would be too heavy is drawn with lighter pictures, step by step, and stays under 15 MB', () => {
    expect(lighter(12_000_000, 0)).toBeUndefined(); expect(lighter(14_990_000, 0)).toBe(1); expect(lighter(18_000_000, 1)).toBe(2);
    expect(() => lighter(18_000_000, LIGHT.length - 1)).toThrow('15 MB');
    for (let i = 1; i < LIGHT.length; i++) expect(LIGHT[i].width * LIGHT[i].quality).toBeLessThan(LIGHT[i - 1].width * LIGHT[i - 1].quality);
    expect(Math.min(...LIGHT.map((l: { width: number }) => l.width))).toBeGreaterThanOrEqual(390); // still to be read when enlarged
  });
});
