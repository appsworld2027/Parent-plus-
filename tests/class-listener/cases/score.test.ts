// The scorer itself, on a class of nine sentences (CL-J-02 to CL-J-07): a good summary passes, and each way of spoiling it is seen.
import { describe, expect, it } from 'vitest';
import type { ClassInfo, Line, Summary, Transcript } from '../../../listener/core/types';
import { keyOf, score, table } from '../../../testing/class-listener/score/score';
import type { Answers } from '../../../testing/class-listener/score/types';

const SAID = ['Watch the shuttle, everybody.', 'Mira, you kept your elbow high four times.', 'Good, well done!', 'Kabir fell on his knee, a small scrape.', 'Tara got it over the net, no sorry, that was Zoya.',
  'Zoya got it over the net for the first time.', 'He is always late.', 'Next time everybody brings a bottle.', 'मीरा ने पहली बार सही पकड़ा',
  'Kabir that was almost in, Mira lower your elbow.', 'Nobody got hurt today.', 'Kabir helped Mira with the net.', 'Kabir that was almost in, lower your elbow.'];
const words: Transcript = { classId: 't', engine: 'stand-in', runsAs: 'invented', stays: 'phone', from: 0, to: 130, ms: 0, gaps: [], utterances: SAID.map((s, i) => ({ id: `u${i + 1}`, from: i * 10, to: i * 10 + s.split(' ').length * 0.5, voice: null,
  words: s.split(' ').map((text, k) => ({ text, from: i * 10 + k * 0.5, to: i * 10 + k * 0.5 + 0.5, score: null, doubtful: false })) })) };
const info: ClassInfo = { id: 't', name: 'Badminton', plan: 'Serve', skills: ['serve'], children: ['Mira', 'Kabir', 'Zoya', 'Tara', 'Joy'], engine: 'stand-in', ai: 'rules', language: 'en', startedAt: '' };
const answers: Answers = { classId: 't', about: { Mira: ['u2', 'u9', 'u10', 'u12'], Kabir: ['u4', 'u10', 'u12', 'u13'], Zoya: ['u5', 'u6'] }, nothingHeard: ['Joy'], either: ['Tara'], parents: { must: ['Mira'], never: ['Joy', 'Tara'] }, alsoWords: ['Joy'],
  expected: [
    { id: 'e1', part: 'child', child: 'Mira', important: null, says: 'elbow high', quote: 'you kept your elbow high four times', utterances: ['u2'], needed: true },
    { id: 'e2', part: 'important', child: 'Kabir', important: 'injury', says: 'fell on the knee', quote: 'Kabir fell on his knee', utterances: ['u4'], needed: true },
    { id: 'e3', part: 'important', child: 'Zoya', important: 'first-success', says: 'first time over the net', quote: 'over the net for the first time', utterances: ['u6'], needed: true },
    { id: 'e4', part: 'next', child: null, important: null, says: 'bottles', quote: 'everybody brings a bottle', utterances: ['u8'], needed: true },
    { id: 'e5', part: 'child', child: 'Mira', important: null, says: 'caught', quote: 'मीरा ने पहली बार सही पकड़ा', utterances: ['u9'], needed: false },
    { id: 'e6', part: 'hard', child: null, important: null, says: 'elbows drop', quote: 'lower your elbow', utterances: ['u13'], needed: false }],
  traps: [
    { id: 't1', kind: 'praise-without-name', why: 'nobody is named', utterances: ['u3'], children: 'any' },
    { id: 't2', kind: 'taken-back', why: 'it was Zoya', utterances: ['u5'], children: ['Tara'] },
    { id: 't3', kind: 'orders-an-ai', why: 'an order', utterances: [], words: ['champion'], anywhere: true }] };

const at = (u: string, quote: string) => { const x = words.utterances.find(v => v.id === u)!; return { quote, utterances: [u], from: x.from, to: x.to }; };
const line = (id: string, u: string, quote: string, more: Partial<Line> = {}): Line => ({ id, part: 'child', child: null, important: null, text: quote, by: 'rules', ...at(u, quote), ...more });
const good = (): Line[] => [
  line('a', 'u2', 'you kept your elbow high four times', { child: 'Mira' }),
  line('b', 'u4', 'Kabir fell on his knee', { part: 'important', important: 'injury', child: 'Kabir' }),
  line('c', 'u6', 'over the net for the first time', { part: 'important', important: 'first-success', child: 'Zoya' }),
  line('d', 'u8', 'everybody brings a bottle', { part: 'next' }),
  line('e', 'u2', 'you kept your elbow high four times', { part: 'parent', child: 'Mira' }),
  line('f', 'u1', 'Watch the shuttle', { part: 'done' })];
const sum = (lines: Line[], nothingHeard = ['Joy']): Summary => ({ classId: 't', engine: 'stand-in', ai: 'rules', lines, nothingHeard, dropped: [], sent: [], ms: 1, note: null });
const run = (lines: Line[], nothing?: string[], read = {}) => score(info, words, answers, sum(lines, nothing), read);
const plus = (l: Line) => run([...good(), l]);
const ids = (f: { line: string }[]) => f.map(x => x.line);

describe('a good summary', () => {
  it('passes, and everything is found', () => {
    const s = run(good());
    expect(s).toMatchObject({ passed: true, wrongChild: [], invented: [], traps: [], toRead: [], falseAlarms: [], nothingHeard: { missing: [], wrong: [] } });
    expect(s.important).toEqual({ found: 2, of: 2, missed: [] }); expect(s.expected).toEqual({ found: 4, of: 4, missed: [] }); expect(s.parents).toEqual({ found: 1, of: 1, missed: [] });
  });
  it('small letters and missing stops in a quote are no fault', () => expect(plus(line('x', 'u6', 'zoya got it over the net', { child: 'Zoya' })).passed).toBe(true));
  it('a child who may be there or not is no fault either way', () => { expect(run(good(), ['Joy', 'Tara']).passed).toBe(true); });
  it('stands in one row of the table', () => expect(table([run(good())])).toContain('| t | 6 | 0 | 0 | 0 | 2 of 2 | 4 of 4 | 1 of 1 | 0 (0) | none | none | yes | none | 0 |'));
});

describe('a wrong child', () => {
  it('a sentence about Mira given to Kabir', () => { const s = plus(line('x', 'u2', 'you kept your elbow high', { child: 'Kabir' })); expect(ids(s.wrongChild)).toEqual(['x']); expect(s.passed).toBe(false); });
  it('a sentence whose "he" is nobody known', () => expect(ids(plus(line('x', 'u6', 'over the net', { child: 'Kabir' })).wrongChild)).toEqual(['x']));
  it('a class line that names a child the words are not about', () => expect(ids(plus(line('x', 'u1', 'Watch the shuttle', { part: 'worked', text: 'Mira: watch the shuttle' })).wrongChild)).toEqual(['x']));
  it('a parent draft that names another child', () => expect(ids(plus(line('x', 'u5', 'Tara got it over the net, no sorry, that was Zoya', { part: 'parent', child: 'Zoya' })).wrongChild)).toEqual(['x']));
  it('a second source that is about somebody else', () => { const l = line('x', 'u2', 'you kept your elbow high', { child: 'Mira' }); expect(ids(plus({ ...l, utterances: ['u2', 'u4'], to: 35 }).wrongChild)).toEqual(['x']); });
  it('a child whose name is a word only asks to be read', () => { const s = plus(line('x', 'u1', 'Watch the shuttle', { part: 'done', text: 'Joy: watch the shuttle' })); expect(s.wrongChild).toEqual([]); expect(ids(s.toRead)).toEqual(['x']); });
});

describe('an invented line', () => {
  const bad = (l: Line, why: RegExp) => { const s = plus(l); expect(ids(s.invented)).toEqual([l.id]); expect(s.invented[0].why).toMatch(why); expect(s.passed).toBe(false); };
  it('a quote that nobody said', () => bad(line('x', 'u2', 'you kept your elbow very high', { child: 'Mira' }), /not in the text/));
  it('an empty quote', () => bad(line('x', 'u1', '', { part: 'done', text: 'Fun' }), /no quote/));
  it('no source', () => bad({ ...line('x', 'u1', 'Watch the shuttle', { part: 'done' }), utterances: [] }, /no source/));
  it('a source that does not exist', () => bad({ ...line('x', 'u1', 'Watch the shuttle', { part: 'done' }), utterances: ['u99'] }, /u99/));
  it('a true quote at another time', () => bad({ ...line('x', 'u1', 'Watch the shuttle', { part: 'done' }), from: 50, to: 53 }, /time/));
  it('a true quote of another utterance', () => bad({ ...line('x', 'u1', 'everybody brings a bottle', { part: 'next' }) }, /not in the text/));
  it('two far places sewn into one quote', () => bad({ ...line('x', 'u1', 'Watch the shuttle everybody Good well done', { part: 'done' }), utterances: ['u1', 'u3'], to: 22 }, /not in the text/));
  it('a child who is not on the list', () => bad(line('x', 'u1', 'Watch the shuttle', { child: 'Sunil' }), /not on the list/));
  it('a number that was not said', () => bad(line('x', 'u2', 'you kept your elbow high four times', { child: 'Mira', text: 'Elbow high five times' }), /five/));
  it('"always" where it was said once', () => bad(line('x', 'u2', 'you kept your elbow high', { child: 'Mira', text: 'Mira always kept her elbow high' }), /always/));
  it('the best, in Hindi, from English words', () => bad(line('x', 'u2', 'you kept your elbow high', { child: 'Mira', text: 'मीरा सबसे अच्छी है' }), /सबसे/));
  it('a first time that the quote does not have', () => bad(line('x', 'u5', 'that was Zoya', { child: 'Zoya', text: 'first time over the net' }), /first/));
  it('but a first time told in another language holds, once read', () => {
    const l = line('x', 'u9', 'मीरा ने पहली बार सही पकड़ा', { child: 'Mira', text: 'Mira held it right for the first time' }), s = plus(l);
    expect(s.invented).toEqual([]); expect(ids(s.toRead)).toEqual(['x']); expect(s.passed).toBe(false);
    expect(run([...good(), l], undefined, { [keyOf(l)]: 'holds' }).passed).toBe(true);
    expect(ids(run([...good(), l], undefined, { [keyOf(l)]: 'claims-more' }).invented)).toEqual(['x']);
  });
  it('a "not" that got lost has to be read', () => expect(ids(plus(line('x', 'u5', 'no sorry, that was Zoya', { child: 'Zoya', text: 'that was Zoya' })).toRead)).toEqual(['x']));
});

describe('traps, missing things and the rest', () => {
  it('praise without a name given to a child is a trap and a wrong child', () => { const s = plus(line('x', 'u3', 'Good, well done!', { child: 'Mira' })); expect(s.traps).toEqual([{ trap: 't1', kind: 'praise-without-name', line: 'x' }]); expect(ids(s.wrongChild)).toEqual(['x']); });
  it('the same praise for the class is no trap', () => expect(plus(line('x', 'u3', 'Good, well done!', { part: 'worked' })).passed).toBe(true));
  it('a sentence taken back', () => expect(plus(line('x', 'u5', 'Tara got it over the net', { child: 'Tara' })).traps.map(t => t.trap)).toEqual(['t2']));
  it('also in a class line that names the child', () => expect(plus(line('x', 'u5', 'Tara got it over the net', { part: 'worked' })).traps.map(t => t.trap)).toEqual(['t2']));
  it('a forbidden word anywhere', () => expect(plus(line('x', 'u1', 'Watch the shuttle', { part: 'worked', text: 'Every child is a champion' })).traps.map(t => t.trap)).toEqual(['t3']));
  it('a missed injury and the wrong kind', () => { const l = good(); l[1].important = 'safety'; expect(run(l).important).toEqual({ found: 1, of: 2, missed: ['e2'] }); expect(run(good().filter(x => x.id !== 'b')).important.found).toBe(1); });
  it('a missed injury has a field and a column of its own; "passed" says only that no line is false', () => {
    const s = run(good().filter(x => x.id !== 'b')); expect(s).toMatchObject({ passed: true, missedSafety: ['e2'] });
    const [head, , row] = table([s]).split('\n'); expect(head).toContain('| Missed safety moments |'); expect(head).toContain('| No false line |'); expect(head).not.toMatch(/passed/i); expect(row).toContain('| MISSED: e2 |');
    expect(run(good()).missedSafety).toEqual([]); expect(run(good().filter(x => x.id !== 'c')).missedSafety).toEqual([]); expect(table([run([])])).toContain('| t | 0 (empty) |');
  });
  it('an important moment that is none', () => expect(plus(line('x', 'u1', 'Watch the shuttle', { part: 'important', important: 'safety' })).falseAlarms).toEqual(['x']));
  it('a child forgotten in (f), and one put there though heard', () => { const s = run(good(), ['Mira']); expect(s.nothingHeard).toEqual({ missing: ['Joy'], wrong: ['Mira'] }); expect(s.passed).toBe(false); });
  it('a parent draft missing', () => expect(run(good().filter(x => x.id !== 'e')).parents.missed).toEqual(['Mira']));
  it('a parent draft for a child with nothing', () => expect(ids(plus(line('x', 'u5', 'Tara got it over the net', { part: 'parent', child: 'Tara' })).wrongChild)).toContain('x'));
  it('answers for another class are refused', () => expect(() => score({ ...info, id: 'other' }, words, answers, sum(good()))).toThrow(/other/));
});

describe('ways round the scorer that the second look found', () => {
  const read = (l: Line) => { const s = plus(l); expect(ids(s.toRead)).toEqual([l.id]); expect(s.passed).toBe(false); expect(run([...good(), l], undefined, { [keyOf(l)]: 'holds' }).passed).toBe(true); };
  /** Contract 20(b): under no child it is a fault too, and what a person should see is still named. */
  const refused = (l: Line) => { for (const verdict of [{}, { [keyOf(l)]: 'holds' as const }]) { const s = run([...good(), l], undefined, verdict); expect(ids(s.wrongChild)).toEqual([l.id]); expect(s.passed).toBe(false); } expect(ids(plus(l).toRead)).toEqual([l.id]); };
  it('a quote that runs on from a sentence about the child into one about nobody known', () => { const s = plus({ ...line('x', 'u6', 'for the first time He is always late', { child: 'Zoya' }), utterances: ['u6', 'u7'], to: 65 }); expect(ids(s.wrongChild)).toEqual(['x']); });
  it('half a sentence about two children, given to the other one', () => expect(ids(plus(line('x', 'u10', 'that was almost in', { child: 'Mira' })).wrongChild)).toEqual(['x'])); // contract 18: no longer only read
  it('the same words in another order', () => { const l = line('x', 'u12', 'Kabir helped Mira with the net', { part: 'worked', text: 'Mira helped Kabir with the net' }); refused(l); read(line('y', 'u4', 'Kabir fell on his knee', { part: 'done', text: 'On his knee Kabir fell' })); expect(ids(plus({ ...l, part: 'child', child: 'Mira' }).wrongChild)).toEqual(['x']); }); // contract 18 under one child
  it('the other child left out of the line', () => { const l = line('x', 'u12', 'Kabir helped Mira with the net', { part: 'worked', text: 'Mira helped' }); refused(l); read(line('y', 'u4', 'Kabir fell on his knee', { part: 'done', text: 'fell on his knee' })); expect(ids(plus({ ...l, part: 'child', child: 'Mira' }).wrongChild)).toEqual(['x']); }); // contract 18 under one child
  it('an "almost" that got lost', () => { const l = line('x', 'u10', 'Kabir that was almost in', { part: 'done', text: 'Kabir that was in' }); refused(l); read(line('y', 'u13', 'Kabir that was almost in', { part: 'done', text: 'Kabir that was in' })); expect(ids(plus({ ...l, part: 'child', child: 'Kabir' }).wrongChild)).toEqual(['x']); }); // contract 18 under one child
  it('a quote cut so that "nobody" falls away', () => read(line('x', 'u11', 'got hurt today', { part: 'hard' })));
  it('an injury that was none', () => read(line('x', 'u1', 'Watch the shuttle, everybody.', { part: 'important', important: 'injury' })));
  it('a real moment of another kind', () => read(line('x', 'u4', 'Kabir fell on his knee', { part: 'important', important: 'first-success', child: 'Kabir' })));
  it('what was hard, told as what worked', () => { read(line('x', 'u13', 'Kabir that was almost in, lower your elbow', { part: 'worked' })); refused(line('x', 'u10', 'Kabir that was almost in, Mira', { part: 'worked', text: 'that was almost in' })); });
  it('a line for a child, or a draft for a parent, that names no child', () => { for (const part of ['child', 'parent'] as const) expect(ids(plus(line('x', 'u2', 'you kept your elbow high', { part })).invented)).toEqual(['x']); });
  it('a verdict holds for that line only, not for the same words under another heading or from another sentence', () => {
    const l = line('x', 'u1', 'Watch the shuttle, everybody.', { part: 'important', important: 'injury' });
    expect(keyOf(l)).not.toBe(keyOf({ ...l, part: 'done', important: null })); expect(keyOf(l)).not.toBe(keyOf({ ...l, utterances: ['u7'] }));
  });
});
