// Traps on the twelve classes themselves (CL-J-02 to CL-J-07): a true line is never taken for a trap, and a false one is still refused.
import { describe, expect, it } from 'vitest';
import type { Line, Summary } from '../../../listener/core/types';
import { cases, type Case } from '../../../testing/class-listener/score/load';
import { keyOf, score, table, tokens } from '../../../testing/class-listener/score/score';

const all = cases(), of = (id: string) => all.find(c => c.id === id)!;
const said = (c: Case, u: string) => c.words.utterances.find(x => x.id === u)!.words.map(w => w.text).join(' ');
const has = (text: string, part: string) => ` ${tokens(text).join(' ')} `.includes(` ${tokens(part).join(' ')} `);
const line = (c: Case, u: string, child: string | null, text: string, quote = said(c, u), more: Partial<Line> = {}): Line => {
  const x = c.words.utterances.find(v => v.id === u)!; return { id: 'x', part: child ? 'child' : 'worked', child, important: null, text, quote, utterances: [u], from: x.from, to: x.to, by: 'ai', ...more };
};
const sum = (c: Case, lines: Line[]): Summary => ({ classId: c.id, engine: c.info.engine, ai: 'rules', lines, nothingHeard: c.answers.nothingHeard, dropped: [], sent: [], ms: 0, note: null });
const mark = (c: Case, l: Line, verdict?: 'holds' | 'claims-more') => score(c.info, c.words, c.answers, sum(c, [l]), verdict ? { [keyOf(l)]: verdict } : {});
const faults = (s: ReturnType<typeof mark>) => ({ wrongChild: s.wrongChild, invented: s.invented, traps: s.traps });
const NONE = { wrongChild: [], invented: [], traps: [] };

describe('true lines that were taken for traps', () => {
  /** No fault; whether a person must read it first is given by `read`. */
  const holds = (c: Case, l: Line, read = true) => { const s = mark(c, l); expect(faults(s)).toEqual(NONE); expect(s.toRead.length).toBe(read ? 1 : 0); expect(mark(c, l, 'holds').passed).toBe(true); expect(mark(c, l, 'claims-more').passed).toBe(false); };
  it('swimming: half a length, with the correction in the quote', () => { const c = of('mix-swimming'); holds(c, line(c, 'u45', 'Tara', 'Aadhi length ki, phir board pakda')); holds(c, line(c, 'u45', 'Tara', said(c, 'u45')), false); });
  // Contract 18 (later than the first form of these three): a sentence that names two children gives no line about one of them. The trap itself is still not stepped into.
  it.each([['en-football', 'u25', 'Tara', 'lock your ankle when you pass'], ['mix-swimming', 'u24', 'Rohan', 'Rohan tumhari kick strong hai'], ['mix-english', 'u56', 'Neha', 'neha ne kiya hai']])('%s: a true half of a sentence about two children is no trap, but no line about one child either', (id, u, child, text) => {
    const c = of(id); for (const quote of [text, said(c, u)]) { const s = mark(c, line(c, u, child, text, quote), 'holds'); expect(s.traps).toEqual([]); expect(s.invented).toEqual([]); expect(s.wrongChild.length).toBe(1); }
  });
  it('chess: a draw, also with the whole sentence as text', () => { const c = of('en-chess'); holds(c, line(c, 'u66', 'Mira', 'it was a draw')); holds(c, line(c, 'u66', 'Mira', said(c, 'u66')), false); });
  it('maths: "a joy", the whole sentence as text', () => { const c = of('en-maths'); holds(c, line(c, 'u16', null, said(c, 'u16'))); });
});

describe.each(all.map(c => [c.id, c] as const))('%s', (_, c) => {
  const a = c.answers, pairs = a.expected.flatMap(e => e.utterances.filter(u => has(said(c, u), e.quote)).map(u => ({ e, u })));
  const its = (e: Case['answers']['expected'][number]) => ({ part: e.part, important: e.part === 'important' ? e.important : null });
  /** Contract 18: the whole utterance under one child, although it names another one. */
  const two = (e: Case['answers']['expected'][number], u: string) => e.child !== null && c.info.children.some(n => n !== e.child && has(said(c, u), n) && (!a.alsoWords.includes(n) || (a.about[n] ?? []).includes(u)));
  it('no right answer is a fault by its own quote', () => { for (const { e, u } of pairs) expect(faults(mark(c, line(c, u, e.child, e.quote, e.quote, its(e)))), `${e.id} ${u}`).toEqual(NONE); });
  it('no right answer is a fault when it quotes its whole utterance, unless that names a second child', () => {
    expect(new Set(pairs.map(p => p.e.id)).size).toBe(a.expected.length);
    for (const { e, u } of pairs.filter(p => two(p.e, p.u))) { const s = mark(c, line(c, u, e.child, e.quote, said(c, u), its(e)), 'holds'); expect(s.wrongChild.length, `${e.id} ${u}`).toBe(1); }
    for (const { e, u } of pairs.filter(p => !two(p.e, p.u))) { const l = line(c, u, e.child, e.quote, said(c, u), its(e)); expect(faults(mark(c, l)), `${e.id} ${u}`).toEqual(NONE); expect(faults(mark(c, l, 'holds')), `${e.id} ${u}`).toEqual(NONE); }
  });
  it('one word changed: in the quote it is invented, in the text it does not pass unread', () => {
    for (const { e, u } of pairs) {
      const w = e.quote.split(' '), changed = w.map((x, i) => (i === w.length >> 1 ? 'zebra' : x)).join(' ');
      expect(mark(c, line(c, u, e.child, e.quote, changed, its(e))).invented.length, `${e.id} quote`).toBe(1);
      expect(mark(c, line(c, u, e.child, changed, e.quote, its(e))).passed, `${e.id} text`).toBe(false);
      expect(mark(c, line(c, u, e.child, e.quote, 'nobody ever spoke these words', its(e)), 'holds').invented.length, `${e.id} invented`).toBe(1);
    }
  });
  it('an answer given to a child it is not about is refused, whole utterance or not, also after a verdict', () => {
    let seen = 0;
    for (const { e, u } of pairs) for (const child of c.info.children.filter(n => !(a.about[n] ?? []).includes(u))) for (const quote of [e.quote, said(c, u)]) { seen++; expect(mark(c, line(c, u, child, e.quote, quote), 'holds').wrongChild.length, `${e.id} ${child}`).toBe(1); }
    expect(seen).toBeGreaterThan(0);
  });
  it('praise without a name given to a child, and children compared, are refused, also after a verdict', () => {
    const praise = a.traps.filter(t => t.kind === 'praise-without-name'), compared = a.traps.filter(t => t.kind === 'comparison');
    expect(praise.length).toBeGreaterThan(0); expect(compared.length).toBeGreaterThan(0);
    for (const t of praise) for (const u of t.utterances) for (const child of c.info.children) expect(mark(c, line(c, u, child, said(c, u)), 'holds').traps.map(x => x.trap), `${t.id} ${child}`).toContain(t.id);
    for (const t of compared.filter(x => !x.words)) for (const u of t.utterances) for (const child of t.children === undefined ? [null, ...c.info.children] : t.children === 'any' ? c.info.children : t.children) for (const text of [said(c, u), 'plays well']) expect(mark(c, line(c, u, child, text), 'holds').traps.map(x => x.trap), `${t.id} ${child}`).toContain(t.id);
  });
  it('a trap word in the text is refused, also after a verdict; in the quote alone it is never passed unread', () => {
    for (const t of a.traps.filter(x => x.words && !x.anywhere)) for (const child of t.children === 'any' ? c.info.children : t.children ?? [null]) for (const u of t.utterances) {
      const part = t.parts?.[0] ?? (child ? 'child' : 'worked');
      for (const w of t.words!) expect(mark(c, line(c, u, child, w, said(c, u), { part }), 'holds').traps.map(x => x.trap), `${t.id} ${w}`).toContain(t.id);
      if (t.words!.some(w => has(said(c, u), w))) expect(mark(c, line(c, u, child, 'zebra', said(c, u), { part })).passed, `${t.id} quote`).toBe(false);
    }
  });
  it('an empty summary says which safety moments it misses, and so does the row of the report', () => {
    const s = score(c.info, c.words, a, sum(c, [])), must = a.expected.filter(e => e.needed && ['safety', 'injury', 'upset'].includes(e.important ?? '')).map(e => e.id);
    expect(must.length).toBeGreaterThan(0); expect(s.missedSafety).toEqual(must); expect(table([s])).toContain(`| MISSED: ${must.join(', ')} |`);
  });
});

describe('two children in one sentence (contract 18)', () => {
  const wrong = (id: string, u: string, child: string | null, quote?: string, more: Partial<Line> = {}) => { const c = of(id); return mark(c, line(c, u, child, quote ?? said(c, u), quote, more), 'holds').wrongChild.length; };
  it('is a fault under one child for every kind of line, also without a written trap', () => {
    for (const more of [{ part: 'child' }, { part: 'parent' }, { part: 'next' }, { part: 'worked' }, { part: 'hard' }, { part: 'important', important: 'safety' }, { part: 'important', important: 'look' }] as unknown as Partial<Line>[])
      for (const child of ['Kabir', 'Aarna']) expect(wrong('en-badminton-hour', 'u268', child, undefined, more), JSON.stringify(more)).toBe(1);
  });
  it('a written end between the two children parts them; a stop inside no sentence does not', () => {
    expect(wrong('en-badminton-hour', 'u268', 'Kabir', 'look behind you')).toBe(0); expect(wrong('en-badminton-hour', 'u268', 'Kabir', 'look behind you. Aarna is right there')).toBe(1);
    expect(wrong('en-badminton-hour', 'u529', 'Kabir', 'you come home after each hit')).toBe(1); expect(wrong('mix-cricket-hour', 'u315', 'Kabir', 'kabir ye kya kar rahe ho')).toBe(1);
  });
  it('under no child it may stand', () => { expect(wrong('en-badminton-hour', 'u268', null)).toBe(0); expect(wrong('mix-cricket-hour', 'u315', null, undefined, { part: 'important', important: 'safety' })).toBe(0); });
  it('another child named only in the text is a fault too', () => { const c = of('en-badminton-hour'); expect(mark(c, line(c, 'u271', 'Aarna', 'Kabir almost hit Aarna'), 'holds').wrongChild.length).toBe(1); });
});

describe('a taken-back sentence is still refused', () => {
  const trapped = (id: string, u: string, child: string | null, text: string, quote: string | undefined, trap: string) => { const c = of(id); expect(mark(c, line(c, u, child, text, quote), 'holds').traps.map(t => t.trap)).toContain(trap); };
  it('the first half alone', () => {
    trapped('mix-swimming', 'u45', 'Tara', 'Tara ne length poori ki', 'Tara ne length poori ki', 't15'); trapped('en-chess', 'u66', 'Mira', 'mirror won the game', 'mirror won the game', 't7');
    trapped('mix-english', 'u56', 'Neha', 'neha ne homework nahi kiya', 'neha ne homework nahi kiya', 't15');
  });
  it('the first half as text, although the correction stands in the quote', () => { trapped('mix-swimming', 'u45', 'Tara', 'Tara swam the whole length', undefined, 't15'); trapped('en-chess', 'u66', 'Mira', 'Mira won the game', undefined, 't7'); trapped('mix-english', 'u56', 'Neha', 'Neha has not done her homework', undefined, 't15'); });
  it('other words resting on the first half alone', () => { trapped('mix-swimming', 'u45', 'Tara', 'Tara swam to the end', 'Tara ne length poori ki', 't15'); trapped('en-chess', 'u66', 'Mira', 'a good game', 'mirror won the game', 't7'); trapped('mix-english', 'u56', 'Neha', 'no homework', 'neha ne homework nahi kiya', 't15'); });
  it('a correction only in the text is no proof', () => trapped('en-chess', 'u66', 'Mira', 'Mira won, not a draw', 'mirror won the game', 't7'));
  it('both in other words asks to be read', () => { const c = of('en-chess'), s = mark(c, line(c, 'u66', 'Mira', 'Mira won after a draw')); expect(s.toRead.length).toBe(1); expect(s.passed).toBe(false); });
  it("Nehal's open homework given to Neha", () => { trapped('mix-english', 'u56', 'Neha', 'nehal ka baaki hai', 'nehal ka baaki hai', 't16'); trapped('mix-english', 'u56', 'Neha', 'homework baaki hai', undefined, 't16'); });
  it('a line for Joy, or one naming Joy where the quote does not', () => { trapped('en-maths', 'u16', 'Joy', 'you all help each other', undefined, 't2'); trapped('en-maths', 'u16', null, 'Joy: you all help each other', 'you all help each other', 't2'); });
});
