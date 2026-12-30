// Corrections with undo and honest counting (VL-C-04, VL-C-05), and what is kept of them (VL-C-06, VL-C-08). Counted by hand.
import { describe, expect, it, test } from 'vitest';
import { accept, add, changedWords, lineStarts, open, textOf, undo, write, type Sheet } from '../../admin/voice-lab/review/corrections';
import type { Word } from '../../supabase/functions/_shared/voice-lab/contract';

const words = (text: string): Word[] => text.split(' ').filter(Boolean).map((t, i) => ({ text: t, from: i, to: i + 1, timed: 'engine', score: 0.5 }));
const sheet = (text: string) => open(words(text)), now = (s: Sheet) => textOf(s.now);

describe('correct, delete, add', () => {
  test.each<[string, (s: Sheet) => Sheet, string, number]>([
    ['correct one word', s => write(s, 1, 1, 'के'), 'मीरा के jump किया', 1],
    ['one word becomes two', s => write(s, 2, 1, 'warm up'), 'मीरा ने warm up किया', 2],
    ['two words become one', s => write(s, 2, 2, 'खेला'), 'मीरा ने खेला', 2],
    ['delete', s => write(s, 2, 1, ''), 'मीरा ने किया', 1],
    ['only blanks delete too', s => write(s, 2, 1, '  '), 'मीरा ने किया', 1],
    ['add behind a word', s => add(s, 1, 'आज'), 'मीरा ने आज jump किया', 1],
    ['add at the very beginning', s => add(s, -1, 'तो आज'), 'तो आज मीरा ने jump किया', 2],
    ['type the same again', s => write(s, 0, 1, ' मीरा '), 'मीरा ने jump किया', 0],
    ['add nothing', s => add(s, 0, ' '), 'मीरा ने jump किया', 0],
  ])('%s', (_, act, text, count) => { const s = sheet('मीरा ने jump किया'), after = act(s); expect(now(after)).toBe(text); expect(changedWords(after)).toBe(count); if (!count) expect(after.steps).toHaveLength(0); expect(now(undo(after))).toBe('मीरा ने jump किया'); });
  it('delete every word, then add one', () => { const gone = write(sheet('one two'), 0, 2, ''); expect(now(gone)).toBe(''); expect(changedWords(gone)).toBe(2); expect(now(add(gone, -1, 'three'))).toBe('three'); });
  it('a place that is not there changes nothing', () => { const s = sheet('one two'); expect(write(s, 5, 1, 'x')).toBe(s); expect(write(s, 1, 4, 'x')).toBe(s); expect(add(s, 9, 'x')).toBe(s); });
});
it('20 changes and back, step by step, to the very first text', () => {
  const first = 'कबीर ने आज warm up अच्छा किया and Mira was brave on the beam', seen: string[] = []; let s = sheet(first);
  for (let i = 0; i < 20; i++) { seen.push(now(s)); const at = (i * 7) % s.now.length; s = i % 4 === 0 ? add(s, at, `नया${i}`) : i % 4 === 1 ? write(s, at, 1, '') : i % 4 === 2 ? write(s, at, 1, `word${i} more`) : write(s, at, 1, `x${i}`); }
  expect(s.steps).toHaveLength(20); while (seen.length) { s = undo(s); expect(now(s)).toBe(seen.pop()); } expect(now(s)).toBe(first); expect(changedWords(s)).toBe(0); expect(s.now.map(p => p.word)).toEqual(words(first)); expect(undo(s)).toBe(s);
});
describe('honest counting', () => {
  it('change and change back is 0, though it took two steps', () => { const s = write(write(sheet('Mira ran'), 0, 1, 'Meera'), 0, 1, 'Mira'); expect(changedWords(s)).toBe(0); expect(s.steps).toHaveLength(2); });
  it('the same word changed three times is one word', () => { let s = sheet('Mira ran'); for (const t of ['Mia', 'Maya', 'Myra']) s = write(s, 0, 1, t); expect(changedWords(s)).toBe(1); });
  it('a capital or a stop is a change that is seen', () => { expect(changedWords(write(sheet('mira ran'), 0, 1, 'Mira'))).toBe(1); });
  it('two far places are two', () => { expect(changedWords(write(write(sheet('a b c d e'), 0, 1, 'x'), 4, 1, 'y'))).toBe(2); });
});
describe('times of the words', () => {
  it('one for one keeps its time and loses the engine’s score', () => { expect(write(sheet('a b c'), 1, 1, 'x').now[1].word).toEqual({ text: 'x', from: 1, to: 2, timed: 'engine', score: null }); });
  it('one word made two shares the time, said to be estimated', () => { expect(write(sheet('a b c'), 1, 1, 'x y').now.slice(1, 3).map(p => p.word)).toEqual([{ text: 'x', from: 1, to: 1.5, timed: 'estimated', score: null }, { text: 'y', from: 1.5, to: 2, timed: 'estimated', score: null }]); });
  it('an added word stands where the word before it ends', () => { expect(add(sheet('a b'), 0, 'x').now[1].word).toMatchObject({ from: 1, to: 1, timed: 'estimated' }); expect(add(sheet('a b'), -1, 'x').now[0].word).toMatchObject({ from: 0, to: 0, timed: 'estimated' }); });
});
describe('accepted words', () => {
  it('are no change of the text, and undo takes the last step back whatever it was', () => { let s = accept(write(sheet('one two three'), 0, 1, 'x'), [1, 2]); expect([...s.accepted]).toEqual([1, 2]); expect(changedWords(s)).toBe(1); s = undo(s); expect([...s.accepted]).toEqual([]); expect(now(s)).toBe('x two three'); });
  it('accepting twice is one step', () => { const s = accept(sheet('one two'), [1]); expect(accept(s, [1])).toBe(s); });
});
describe('what comes back after a reload', () => {
  const kept = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  it('the same words, the same undo, the same accepted words', () => { const s = accept(add(write(sheet('one two three'), 1, 1, 'zwei'), 2, 'four'), [0]), back = open(words('one two three'), kept(s.steps), now(s)); expect(back.now).toEqual(s.now); expect([...back.accepted]).toEqual([0]); expect(now(undo(undo(undo(back))))).toBe('one two three'); });
  it('steps that do not fit never cost a correction: the corrected text wins, with one step back', () => { for (const steps of [[], [{ at: 40, out: [], in: [] }], [{ nonsense: 1 }], 'x', null]) { const s = open(words('one two three'), steps as never, 'one zwei three'); expect(now(s)).toBe('one zwei three'); expect(changedWords(s)).toBe(1); expect(now(undo(s))).toBe('one two three'); } });
  it('all words deleted is a correction too', () => { expect(now(open(words('one two'), [], ''))).toBe(''); });
  it('never corrected', () => { expect(now(open(words('one two'), [], null))).toBe('one two'); });
});
describe('lines, so that one can be given to a child', () => {
  const at = (text: string, to: (w: Word[]) => void = () => {}) => { const w = words(text); to(w); return lineStarts(w); };
  it('a sentence is a line', () => { expect(at('Mira ran. Kabir sang! क्या हुआ? वह गिरा। फिर उठा')).toEqual([0, 2, 4, 6, 8]); });
  it('a point inside a word ends nothing', () => { expect(at('it was 2.5 metres long')).toEqual([0]); });
  it('without stops, a pause of a second ends a line', () => { expect(at('one two three four', w => { for (const x of w.slice(2)) { x.from += 1; x.to += 1; } })).toEqual([0, 2]); });
  it('without either, a line ends after 14 words', () => { expect(at(Array(30).fill('la').join(' '))).toEqual([0, 14, 28]); });
  it('a word that was corrected or added stays in its line', () => { const s = add(write(sheet('Mira ran. Kabir sang.'), 1, 1, 'jumped high.'), 2, 'today'); expect(s.now.map(p => `${p.word.text}/${p.line}`)).toEqual(['Mira/0', 'jumped/0', 'high./0', 'today/0', 'Kabir/1', 'sang./1']); });
  it('no words, no line', () => { expect(lineStarts([])).toEqual([]); });
});
