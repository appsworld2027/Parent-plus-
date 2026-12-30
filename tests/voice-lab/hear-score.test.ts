// Counting on the page: wrong words, names, invented words, differences, stretches without words, seconds behind (VL-B-03, B-04, B-07, B-08).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { differences, liveClock, measure, samplesOf, unheard } from '../../admin/voice-lab/hear/score';
import { countWords } from '../../testing/v6/ai-measure/count';
import { wavOf, tone } from './hear-sounds';

it('counts wrong words: one changed, one missing, one added', () => {
  const m = measure('Mira kept her balance on the beam', 'mira kept balance on a beam today', ['Mira'])!;
  expect(m).toMatchObject({ words: 7, wrong: 3, percent: 43, invented: ['today'] });
});
it('Hindi: the same word in another spelling or other letters is not wrong, another word is', () => {
  expect(measure('आज कबीर को ज़रूरत है', 'आज Kabir को जरुरत है', ['Kabir'])).toMatchObject({ words: 5, wrong: 0, percent: 0, names: { said: 1, right: 1 } });
  expect(measure('कबीर ने आज सुना', 'कबीर ने कल सुना और गया', [])).toMatchObject({ words: 4, wrong: 3, invented: ['और', 'गया'] });
});
it('names: right, in another spelling, lost; a listed name nobody said does not count', () => {
  const m = measure('Aarav and Vihaan played', 'are of and Vihaan played', ['Aarav', 'Vihaan', 'Zoya'])!;
  expect(m.names).toEqual({ said: 2, right: 1, lost: ['Aarav'], asked: [] });
  expect(measure('They all played', 'they all played', ['Zoya'])!.names).toBeNull();
});
it('nothing typed: no numbers at all, never 0', () => { for (const t of ['', '   ', ' . , ', '\n']) expect(measure(t, 'some words', ['Mira'])).toBeNull(); });
it('nothing heard: every word is wrong, none is invented', () => { expect(measure('two words', '', [])).toMatchObject({ words: 2, wrong: 2, percent: 100, invented: [] }); });
it('counts like the measurement of 29 Dec on its own notes', () => {
  const { notes } = JSON.parse(readFileSync('testing/v6/ai-measure/notes.json', 'utf8')) as { notes: { text: string }[] };
  const said = notes.map(n => n.text).filter(Boolean);
  for (let i = 0; i + 1 < said.length; i++) { const heard = `${said[i].split(' ').slice(1).join(' ')} ${said[i + 1].split(' ')[0]}`; const c = countWords(said[i], heard, new Map()), m = measure(said[i], heard, [])!; expect([m.words, m.wrong]).toEqual([c.words, c.wrong]); }
});
it('marks the three differences of two texts and keeps the words as written', () => {
  const { left, right } = differences('Good work, Mira was brave', 'Good walk, Mira is brave today');
  expect(left.filter(w => !w.same).map(w => w.text)).toEqual(['work,', 'was']); expect(right.filter(w => !w.same).map(w => w.text)).toEqual(['walk,', 'is', 'today']);
  expect(right.map(w => w.text).join(' ')).toBe('Good walk, Mira is brave today');
});
it('reads the samples of a WAV, also when another part stands before them', () => {
  const s = samplesOf(wavOf(Int16Array.from([0, 16384, -32768])))!; expect([...s]).toEqual([0, 0.5, -1]);
  const w = wavOf(Int16Array.from([16384])), extra = new Uint8Array(w.length + 10); extra.set(w.subarray(0, 36)); extra.set([0x4c, 0x49, 0x53, 0x54, 2, 0, 0, 0, 1, 1], 36); extra.set(w.subarray(36), 46); expect([...samplesOf(extra)!]).toEqual([0.5]);
  expect(samplesOf(new Uint8Array([1, 2, 3]))).toBeNull();
});
const word = (from: number, to: number, timed: 'engine' | 'estimated' = 'engine') => ({ text: 'x', from, to, timed, score: null });
it('finds sound without words, and only in a quiet recording', () => {
  const talk = tone([[0.5, 0], [2, 0.3], [0.5, 0], [3, 0.3], [0.5, 0]]);
  expect(unheard(talk, [word(0.5, 1.5), word(1.5, 2.5)])).toEqual([{ from: 3, to: 6 }]);
  expect(unheard(talk, [word(0.5, 2.5), word(3, 6)])).toEqual([]);
  expect(unheard(tone([[0.5, 0.1], [2, 0.3], [0.5, 0.1], [3, 0.3], [0.5, 0.1]]), [word(0.5, 2.5)])).toEqual([]);
  expect(unheard(talk, [word(0.5, 2.5, 'estimated')])).toEqual([]); expect(unheard(tone([[3, 0]]), [])).toEqual([]);
});
it('seconds to the first word start when speaking starts, and the lag is the middle of all steps', () => {
  let now = 1000; const c = liveClock(() => now); expect([c.firstMs(), c.lagMs()]).toEqual([null, null]);
  c.sound({ at: 0, samples: new Int16Array(16000) }); now = 2000; c.sound({ at: 1, samples: Int16Array.from(tone([[1, 0.3]]), x => x * 32767) });
  now = 2900; c.shown('Mira', 1); now = 3000; c.shown('Mira was', 2); now = 3500; c.shown('Mira was', 2);
  expect(c.firstMs()).toBe(1900); expect(c.lagMs()).toBe(1500);
});
it('an engine that gives no times has no lag, and silence no first word', () => {
  let now = 0; const c = liveClock(() => now); c.sound({ at: 0, samples: new Int16Array(16000) }); now = 500; c.shown('', null); expect([c.firstMs(), c.lagMs()]).toEqual([null, null]);
});
describe('one listed name is another listed name and an ending (P491, blocking 1)', () => {
  const names = (truth: string, heard: string, list: string[]) => { const n = measure(truth, heard, list)!.names!; return [n.right, n.said, n.lost, n.asked]; };
  const other = [0, 1], own = [1, 1];
  it.each([
    ['Rishi ran', 'ऋषिका ran', ['Rishi', 'Rishika'], [...other, ['Rishi'], []]], ['Dev ran', 'देवकी ran', ['Dev', 'Devki'], [...other, ['Dev'], []]], ['Ani ran', 'अनिका ran', ['Ani', 'Anika'], [...other, ['Ani'], []]],
    ['ऋषिका ran', 'Rishi ran', ['Rishi', 'Rishika'], [...other, ['Rishika'], []]], ['ऋषिका ran', 'Rishika ran', ['Rishi', 'Rishika'], [...own, [], []]],
    ['Rishi ran', 'Rishika ran', ['ऋषि', 'ऋषिका'], [...other, ['ऋषि'], []]], ['देवकी ran', 'देवकी ran', ['Dev', 'Devki'], [...own, [], []]],
    // The ending still comes off where no listed name is the whole word.
    ['Dev ran', 'देवने ran', ['Dev', 'Devki'], [...own, [], []]], ['देवने कहा', 'Dev ने कहा', ['Devki', 'Dev'], [...own, [], []]],
  ] as [string, string, string[], unknown][])('said %s, heard %s, whatever the order of %j', (truth, heard, list, want) => { expect(names(truth, heard, list)).toEqual(want); expect(names(truth, heard, [...list].reverse())).toEqual(want); });
});
describe('names right (P483 B2): was the name heard right, not is the app sure who is meant', () => {
  const names = (truth: string, heard: string, list: string[]) => { const n = measure(truth, heard, list)!.names; return n && [n.right, n.said, n.lost, n.asked]; };
  it.each([
    ['small letters', 'Mira danced', 'mira danced', ['Mira'], [1, 1, [], []]], ['both in small letters', 'mira danced', 'mira danced', ['Mira'], [1, 1, [], []]], ['Hindi letters', 'मीरा नाची', 'मीरा नाची', ['Mira'], [1, 1, [], []]],
    ['typed in English letters, heard in Hindi ones', 'Mira nachi', 'मीरा नाची', ['Mira'], [1, 1, [], []]], ['with an ending written onto it', 'मीराको दो', 'मीरा को दो', ['Mira'], [1, 1, [], []]], ["Mira's", "Mira's turn", 'miras turn', ['Mira'], [1, 1, [], []]],
    ['a name that is a word too', 'May danced well', 'May danced well', ['May'], [1, 1, [], []]], ['and heard in small letters', 'May danced well', 'may danced well', ['May'], [1, 1, [], []]], ['the word is not the name', 'it may rain', 'it may rain', ['May'], null],
    ['two like names, one said', 'Arav jumped', 'Arav jumped', ['Arav', 'Aarav'], [1, 1, [], []]], ['the other of the two', 'Aarav jumped', 'aarav jumped', ['Arav', 'Aarav'], [1, 1, [], []]], ['both said', 'Arav and Aarav', 'Arav and Aarav', ['Arav', 'Aarav'], [2, 2, [], []]],
    ['the wrong one of two heard', 'Arav jumped', 'Aarav jumped', ['Arav', 'Aarav'], [0, 1, [], ['Arav']]], ['another spelling', 'Mira danced', 'Meera danced', ['Mira'], [0, 1, [], ['Mira']]], ['one letter for both in Hindi', 'आरव कूदा', 'आरव कूदा', ['Arav', 'Aarav'], [1, 1, [], []]],
    ['another word', 'Mira danced', 'mirror danced', ['Mira'], [0, 1, ['Mira'], []]], ['left out', 'Mira danced', 'danced', ['Mira'], [0, 1, ['Mira'], []]], ['said twice, lost once', 'Mira ran and Mira sang', 'Mira ran and mirror sang', ['Mira'], [1, 2, ['Mira'], []]],
    ['two words', 'Mira Shah ran', 'mira shah ran', ['Mira Shah'], [1, 1, [], []]], ['only the first of two words', 'Mira ran', 'mira ran', ['Mira Shah'], [1, 1, [], []]], ['two children with one first name', 'Mira Shah ran', 'mira shah ran', ['Mira Shah', 'Mira Iyer'], [1, 1, [], []]],
    ['the family name heard wrong', 'Mira Shah ran', 'Mira shop ran', ['Mira Shah'], [0, 1, ['Mira Shah'], []]], ['typed twice on the list', 'Mira ran', 'mira ran', ['Mira', 'mira '], [1, 1, [], []]], ['a name inside a word', 'the miracle', 'the miracle', ['Mira'], null], ['another name that only ends like it', 'Vikas ran', 'Vika ran', ['Vikas'], [0, 1, ['Vikas'], []]], ['another usual way to write it', 'लक्ष्मी नाची', 'लक्ष्मी नाची', ['Laxmi'], [1, 1, [], []]], ['changed places', 'Mira and Kabir ran', 'Mira and Neha ran Kabir', ['Mira', 'Kabir'], [2, 2, [], []]],
    ['nobody', 'they ran', 'Mira ran', ['Mira', ' '], null],
  ] as [string, string, string, string[], unknown][])('%s', (_, truth, heard, list, want) => { expect(names(truth, heard, list)).toEqual(want); });
});
