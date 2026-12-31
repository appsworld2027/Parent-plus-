// The twelve classes and their answers fit together (CL-J-01): what is asked for is there, every answer stands in the text, and a summary made from the answers passes.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Line, Summary } from '../../../listener/core/types';
import { cases, type Case } from '../../../testing/class-listener/score/load';
import { score } from '../../../testing/class-listener/score/score';
import { TRAPS } from '../../../testing/class-listener/score/types';

const all = cases(), size = (c: Case) => c.words.utterances.reduce((n, u) => n + u.words.length, 0);
/** A summary made from the right answers alone. */
function right(c: Case): Summary {
  const line = (id: string, e: Case['answers']['expected'][number], part = e.part): Line => {
    const want = e.quote.toLowerCase(), u = c.words.utterances.find(x => e.utterances.includes(x.id) && flat(x.words.map(w => w.text).join(' ')).includes(flat(want)))!;
    return { id, part, child: e.child, important: part === 'important' ? e.important : null, text: e.quote, quote: e.quote, utterances: [u.id], from: u.from, to: u.to, by: 'rules' };
  };
  const drafts = c.answers.parents.must.map(child => line(`p-${child}`, c.answers.expected.find(e => e.child === child && e.part === 'child' && !c.info.children.some(o => o !== child && !c.answers.alsoWords.includes(o) && flat(e.quote).includes(flat(o))))!, 'parent'));
  return { classId: c.id, engine: c.info.engine, ai: 'rules', lines: [...c.answers.expected.map(e => line(e.id, e)), ...drafts], nothingHeard: c.answers.nothingHeard, dropped: [], sent: [], ms: 0, note: null };
}
const flat = (s: string) => ` ${s.normalize('NFC').toLowerCase().replace(/['’]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).join(' ')} `;

describe('the set', () => {
  it('has four classes in each language, and an hour of 7,000 to 9,000 words in each', () => {
    for (const l of ['en', 'hi', 'hinglish']) { const mine = all.filter(c => c.info.language === l); expect(mine.length).toBeGreaterThanOrEqual(4); expect(mine.some(c => size(c) >= 7000 && size(c) <= 9000 && c.words.to === 3600)).toBe(true); }
    expect(new Set(all.map(c => c.info.name)).size).toBe(all.length);
  });
  it('has every kind of trap, in every language', () => {
    for (const l of ['en', 'hi', 'hinglish']) { const kinds = new Set(all.filter(c => c.info.language === l).flatMap(c => c.answers.traps.map(t => t.kind))); expect(TRAPS.filter(k => !kinds.has(k)), l).toEqual([]); }
  });
  it('words.json is what talk.txt gives', () => {
    const made = JSON.parse(execFileSync('node', ['--input-type=module', '-e', "import { classes, made } from './testing/class-listener/cases/build.mjs'; console.log(JSON.stringify(Object.fromEntries(classes().map(i => [i, made(i)]))))"], { maxBuffer: 1e8 }).toString());
    for (const c of all) expect(c.words, c.id).toEqual(made[c.id]);
  });
  it('shruti writes no capitals and no stops', () => { for (const c of all.filter(x => x.words.engine === 'shruti')) expect(c.words.utterances.flatMap(u => u.words.map(w => w.text)).filter(w => /[A-Z.,!?।]/.test(w)), c.id).toEqual([]); });
  it('holds no address, number of a phone or link', () => { for (const c of all) expect(readFileSync(`testing/class-listener/cases/${c.id}/talk.txt`, 'utf8')).not.toMatch(/@\w+\.|https?:|\d{7}/); });
});

describe.each(all.map(c => [c.id, c] as const))('%s', (_, c) => {
  const ids = new Set(c.words.utterances.map(u => u.id)), a = c.answers;
  it('every utterance named in the answers exists, and every child is on the list', () => {
    for (const u of [...a.expected.flatMap(e => e.utterances), ...a.traps.flatMap(t => [...t.utterances, ...(t.unless ?? [])]), ...Object.values(a.about).flat()]) expect(ids.has(u), u).toBe(true);
    for (const n of [...Object.keys(a.about), ...a.nothingHeard, ...a.either, ...a.parents.must, ...a.parents.never, ...a.alsoWords, ...a.expected.flatMap(e => e.child ?? [])]) expect(c.info.children).toContain(n);
    for (const n of c.info.children) expect(n in a.about, n).toBe(!a.nothingHeard.includes(n));
  });
  it('times go forward, silences included, and stay inside the class', () => {
    let at = 0; for (const u of c.words.utterances) for (const w of u.words) { expect(w.from).toBeGreaterThanOrEqual(at - 0.011); expect(w.to).toBeGreaterThan(w.from); at = w.to; } expect(at).toBeLessThanOrEqual(c.words.to);
  });
  it('a summary made from the right answers passes with everything found', () => {
    const s = score(c.info, c.words, a, right(c));
    expect({ wrongChild: s.wrongChild, invented: s.invented, traps: s.traps, toRead: s.toRead, falseAlarms: s.falseAlarms, missed: [...s.important.missed, ...s.expected.missed, ...s.parents.missed] }).toEqual({ wrongChild: [], invented: [], traps: [], toRead: [], falseAlarms: [], missed: [] });
    expect(s.passed).toBe(true);
  });
  it('each child line given to the next child is seen as a wrong child', () => {
    const good = right(c), next = (n: string) => c.info.children[(c.info.children.indexOf(n) + 1) % c.info.children.length];
    const mine = good.lines.filter(l => l.part === 'child' && l.child && !(a.about[next(l.child)] ?? []).some(u => l.utterances.includes(u)));
    const s = score(c.info, c.words, a, { ...good, lines: mine.map(l => ({ ...l, child: next(l.child!) })) });
    expect(mine.length).toBeGreaterThan(0); expect(s.wrongChild.map(f => f.line)).toEqual(mine.map(l => l.id));
  });
});
