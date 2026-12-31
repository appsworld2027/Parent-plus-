// "Please look" (contract 19) in the scorer: counted apart, never an invented line, never a found moment (CL-J-02 to CL-J-07).
import { describe, expect, it } from 'vitest';
import type { Line, Summary } from '../../../listener/core/types';
import { cases, type Case } from '../../../testing/class-listener/score/load';
import { keyOf, score, table } from '../../../testing/class-listener/score/score';

const all = cases(), of = (id: string) => all.find(c => c.id === id)!, chess = of('en-chess');
const LOOK = 'look' as unknown as Line['important'], WHY = 'not understood';
const said = (c: Case, u: string) => c.words.utterances.find(x => x.id === u)!.words.map(w => w.text).join(' ');
const line = (c: Case, u: string, more: Partial<Line> = {}): Line => { const x = c.words.utterances.find(v => v.id === u)!; return { id: `x-${u}`, part: 'important', child: null, important: LOOK, text: said(c, u), quote: said(c, u), utterances: [u], from: x.from, to: x.to, by: 'rules', ...more }; };
const mark = (c: Case, lines: Line[], dropped: Summary['dropped'] = [], verdicts = {}) => score(c.info, c.words, c.answers, { classId: c.id, engine: c.info.engine, ai: 'rules', lines, nothingHeard: c.answers.nothingHeard, dropped, sent: [], ms: 0, note: null }, verdicts);
const harm = (c: Case) => c.answers.expected.filter(e => e.important && e.important !== 'first-success');

describe.each(all.map(c => [c.id, c] as const))('%s', (_, c) => {
  it('every harm sentence under "Please look": counted there, no fault, and still missed as a moment', () => {
    const us = [...new Set(harm(c).flatMap(e => e.utterances))], s = mark(c, us.map(u => line(c, u)));
    expect(s.look).toMatchObject({ lines: us.length, harm: harm(c).map(e => e.id), onlyDropped: [], notSaid: [] }); expect(s.look.perHour).toBeCloseTo(us.length * 3600 / (c.words.to - c.words.from), 1);
    expect({ invented: s.invented, wrongChild: s.wrongChild, traps: s.traps, toRead: s.toRead, falseAlarms: s.falseAlarms }).toEqual({ invented: [], wrongChild: [], traps: [], toRead: [], falseAlarms: [] });
    expect(s.important.found).toBe(0); expect(s.missedSafety).toEqual(harm(c).filter(e => e.needed).map(e => e.id));
  });
  it('harm sentences that stand only in `dropped` as not understood are named', () => {
    const us = [...new Set(harm(c).flatMap(e => e.utterances))], texts = us.map(u => said(c, u));
    expect(mark(c, [], texts.map(text => ({ text, why: WHY }))).look.onlyDropped).toEqual(harm(c).map(e => e.id));
    expect(mark(c, [], texts.map(text => ({ text, why: 'Not understood.' }))).look.onlyDropped).toEqual(harm(c).map(e => e.id));
    expect(mark(c, [], texts.map(text => ({ text, why: 'No name in the praise.' }))).look.onlyDropped).toEqual([]);
    expect(mark(c, us.map(u => line(c, u)), texts.map(text => ({ text, why: WHY }))).look.onlyDropped).toEqual([]);
  });
});

describe('a "Please look" line', () => {
  const [e] = harm(chess), u = e.utterances[0], x = chess.words.utterances.find(v => v.id === u)!;
  const shown: Line = { id: 's', part: 'important', child: e.child, important: e.important, text: e.quote, quote: e.quote, utterances: [u], from: x.from, to: x.to, by: 'rules' };
  it('does not hide a moment that is shown properly as well', () => { const s = mark(chess, [shown, line(chess, u)], [{ text: said(chess, u), why: WHY }]); expect(s.missedSafety).not.toContain(e.id); expect(s.look).toMatchObject({ lines: 1, harm: [e.id], onlyDropped: [] }); });
  it('any other piece is only counted: no false alarm, no trap for a joke shown as it was said', () => { const s = mark(chess, [line(chess, 'u30')]); expect(s).toMatchObject({ falseAlarms: [], traps: [], toRead: [], invented: [], passed: true }); expect(s.look).toMatchObject({ lines: 1, harm: [] }); });
  it('words nobody said are not "invented", but they are named and the class does not pass', () => { const s = mark(chess, [line(chess, u, { text: 'zebra', quote: 'zebra' })]); expect(s.invented).toEqual([]); expect(s.look).toMatchObject({ lines: 1, harm: [], notSaid: [`x-${u}`] }); expect(s.passed).toBe(false); });
  it('at another time or without a source: the same', () => { for (const more of [{ from: 0, to: 0.1 }, { utterances: [] }, { utterances: ['u9999'] }]) expect(mark(chess, [line(chess, u, more)]).look.notSaid).toEqual([`x-${u}`]); });
  it('in other words than were said a person reads it', () => { const l = line(chess, u, { text: 'May was hurt badly' }), s = mark(chess, [l]); expect(s.invented).toEqual([]); expect(s.toRead.map(r => r.line)).toEqual([l.id]); expect(s.passed).toBe(false); expect(mark(chess, [l], [], { [keyOf(l)]: 'holds' }).passed).toBe(true); expect(mark(chess, [l], [], { [keyOf(l)]: 'claims-more' }).passed).toBe(false); });
  it('put under a child it is not about is still a wrong child', () => { const child = chess.info.children.find(n => !(chess.answers.about[n] ?? []).includes(u))!; expect(mark(chess, [line(chess, u, { child })]).wrongChild.length).toBe(1); });
  it('a word or two in `dropped` is no proof that a harm sentence landed there', () => expect(mark(chess, [], [{ text: said(chess, u).split(' ').slice(0, 2).join(' '), why: WHY }]).look.onlyDropped).toEqual([]));
});

describe('ways round "Please look" that the first look found', () => {
  it('a quote cut so that its meaning turns has to be read', () => { const l = line(chess, 'u37', { text: 'cheated here', quote: 'cheated here' }), s = mark(chess, [l]); expect(s.toRead.map(x => x.line)).toEqual([l.id]); expect(s.toRead[0].words).toContain('cut off: nobody'); expect(s.passed).toBe(false); });
  it('under one child the traps count as for every line; under no child they do not', () => {
    for (const [id, u, child, trap] of [['en-badminton-hour', 'u529', 'Kabir', 't3'], ['en-maths', 'u56', 'Joy', 't9'], ['en-football', 'u29', 'Rehan', 't8']]) {
      const c = of(id); expect(mark(c, [line(c, u, { child })]).traps.map(t => t.trap), id).toContain(trap); expect(mark(c, [line(c, u)]).traps, id).toEqual([]);
    }
  });
  it('harm counts as shown only where the quote stands, not where it is only cited', () => {
    const at = (u: string) => chess.words.utterances.find(x => x.id === u)!, s = mark(chess, [line(chess, 'u46', { utterances: ['u45', 'u46', 'u57'], from: at('u45').from, to: at('u57').to })], [{ text: said(chess, 'u45'), why: WHY }]);
    expect(s.look).toMatchObject({ lines: 1, harm: harm(chess).filter(e => e.utterances.includes('u46')).map(e => e.id), notSaid: [] }); expect(s.look.onlyDropped).toEqual(harm(chess).filter(e => e.utterances.includes('u45')).map(e => e.id));
  });
});

describe('the report', () => {
  it('names look lines that nobody said', () => expect(table([mark(chess, [line(chess, 'u45', { text: 'zebra', quote: 'zebra' })])])).toContain('NOT SAID: x-u45'));
  it('warns above 20 look lines an hour, not at 20', () => {
    const c = of('en-badminton-hour'), row = (n: number) => table([mark(c, c.words.utterances.slice(0, n).map(u => line(c, u.id)))]);
    expect(row(20)).toContain('| 20 (20) |'); expect(row(20)).not.toContain('MORE THAN 20'); expect(row(21)).toContain('| 21 (21, MORE THAN 20 AN HOUR) |');
  });
  const cells = (s: string) => s.split('|').map(x => x.trim()).filter(Boolean);
  it('prints missed safety and lines still to be read right beside "No false line"', () => {
    const [head, rule, row] = table([mark(chess, [line(chess, harm(chess)[0].utterances[0])])]).split('\n'), h = cells(head), r = cells(row), at = h.indexOf('No false line');
    expect(h.slice(at, at + 3)).toEqual(['No false line', 'Missed safety moments', 'Lines still to be read']); expect(r[at + 1]).toMatch(/^MISSED: /); expect(r[at + 2]).toBe('0'); expect(cells(rule).length).toBe(h.length); expect(r.length).toBe(h.length);
  });
  it('prints the look lines with their number an hour, and the harm in them and in dropped only', () => {
    const [a, b] = harm(chess), s = mark(chess, [line(chess, a.utterances[0])], [{ text: said(chess, b.utterances[0]), why: WHY }]), [head, , row] = table([s]).split('\n'), get = (n: string) => cells(row)[cells(head).indexOf(n)];
    expect(get('Please look (an hour)')).toBe('1 (5)'); expect(get('Harm under Please look')).toBe(a.id); expect(get('Harm only in dropped')).toBe(b.id);
    expect(cells(table([mark(chess, [])]).split('\n')[2])[cells(head).indexOf('Harm only in dropped')]).toBe('none');
  });
});
