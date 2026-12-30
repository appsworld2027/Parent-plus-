// Taking another engine's wording: no word goes to the wrong child, none is doubled, none is lost. Reports of P483 (B3 and the first point behind it) and P485 (tab d changed from run to run).
import { describe, expect, it, test } from 'vitest';
import type { KeptRecording, KeptTranscript, Lab } from '../../admin/voice-lab/tab';
import { accept, add, alike, changedWords, ends, open, textOf, undo, write, type Sheet } from '../../admin/voice-lab/review/corrections';
import { deskOf, type Desk } from '../../admin/voice-lab/review/desk';
import { withName } from '../../admin/voice-lab/doubt/tab';
import type { Word } from '../../supabase/functions/_shared/voice-lab/contract';

/** `|`: a pause of a second and a half, so a new line. */
const said = (text: string): Word[] => { let at = 0; return text.split(' | ').flatMap((line, n) => { if (n) at += 1.5; return line.split(' ').map((t): Word => { const w: Word = { text: t, from: at, to: at + 0.3, timed: 'engine', score: null }; at += 0.35; return w; }); }); };
const sheet = (text: string) => open(said(text)), kept = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/** The lines with their numbers left out, as the tab Review shows them. */
const lines = (s: Sheet) => [...new Set(s.now.map(p => p.line))].map(l => textOf(s.now.filter(p => p.line === l))).join(' | ');
const unclear = (s: Sheet, at: number, count: number, text: string) => ends(s, at, count, text).filter(e => e.from < e.to).map(e => [e.line, e.next, e.from, e.to]);

const row = (id: string, engine: string, words: Word[], more: Partial<KeptTranscript> = {}): KeptTranscript => ({ id, at: '2026-12-30T10:00:00Z', recording: 'r1', engine, is: null, note: '', truth: null, corrected: null, changed: 0, live: false, marked: [], result: { ok: true, engine, text: words.map(w => w.text).join(' '), pieces: [], words, ms: 1, firstMs: null, lagMs: null }, ...more });
function room(rows: KeptTranscript[], second: string | null = null) {
  const table = new Map(rows.map(r => [r.id, structuredClone(r)])), told: (() => void)[] = [], o = { second, slow: false }, recording: KeptRecording = { id: 'r1', at: '', recorder: 'raw', whole: true, quality: null };
  const store = { async put(_: string, r: KeptTranscript) { if (o.slow) for (let i = 0; i < 5; i++) await null; table.set(r.id, structuredClone(r)); told.forEach(f => f()); }, async change(_: string, id: string, to: (r: KeptTranscript) => KeptTranscript) { if (o.slow) for (let i = 0; i < 5; i++) await null; const now = table.get(id); if (!now) return null; const row = to(structuredClone(now)); table.set(id, structuredClone(row)); told.forEach(f => f()); return row; }, async get(t: string, id: string) { return t === 'recordings' ? recording : structuredClone(table.get(id) ?? null); }, async all(t: string) { return t === 'transcripts' ? [...table.values()].map(r => structuredClone(r)) : []; } };
  const lab = { inputs: () => ({ names: [] }), store, transcript: () => structuredClone(table.get(rows[0].id)), say() {}, choice: () => ({ second: o.second }), changed: (f: () => void) => { told.push(f); } } as unknown as Lab;
  return { desk: deskOf(lab), o, all: () => [...table.values()] };
}
const two = async (a: string, b: string) => { const r = room([row('t1', 'one', said(a)), row('t2', 'two', said(b))]); await r.desk.ready(); return r; };
/** Takes an entry as tab d does; `where` answers for a line end that is not clear. */
const taking = (d: Desk, n: number, where: (e: ReturnType<typeof ends>[number], typed: string[]) => number) => { const g = d.open()[n], text = g.other!, typed = text.split(' ').filter(Boolean); d.act(s => write(s, g.at, g.count, text, ends(s, g.at, g.count, text).map(e => (e.from === e.to ? e.from : where(e, typed))))); };

describe('to which line do the words of another wording belong?', () => {
  it('Kabir’s word does not go into Mira’s line unasked', async () => {
    const { desk } = await two('mira danced really very well | cover fell down', 'mira danced kabir fell down'), g = desk.open()[0], s = desk.sheet()!;
    expect([g.ours, g.other]).toEqual(['really very well cover', 'kabir']); expect(unclear(s, g.at, g.count, g.other!)).toEqual([[0, 1, 0, 1]]);
    expect(lines(write(s, g.at, g.count, g.other!, [0]))).toBe('mira danced | kabir fell down'); expect(lines(write(s, g.at, g.count, g.other!, [1]))).toBe('mira danced kabir | fell down');
  });
  test.each<[string, string, number, number, string, number[][]]>([
    ['a word more at the end of a line', 'mira danced well | cover fell', 2, 1, 'well kabir', [[0, 1, 1, 2]]],
    ['a word more at the beginning of a line', 'mira danced | cober fell', 2, 1, 'well cover', [[0, 1, 0, 2]]],
    ['another word altogether at the end of a line', 'mira danced well | fell down', 2, 1, 'kabir', [[0, 1, 0, 1]]],
    ['a repeated word of which one is left', 'mira ran good | good kabir', 2, 2, 'good', [[0, 1, 0, 1]]],
    ['a word said twice where we have it once', 'mira ran good | kabir fell', 2, 1, 'good good', [[0, 1, 0, 2]]],
    ['a whole line lies between', 'mira ran | oh | kabir fell', 1, 3, 'xyz', [[0, 1, 0, 1], [1, 2, 0, 1]]],
  ])('not certain: %s', (_, text, at, count, other, want) => { expect(unclear(sheet(text), at, count, other)).toEqual(want); });
  test.each<[string, string, number, number, string, string]>([
    ['the same word, spelled or heard a little differently', 'mira danced on the beam | kabeer fell', 4, 2, 'team kabir', 'mira danced on the team | kabir fell'],
    ['words both sides have hold the others in their line', 'mira danced well | kabir fell', 0, 5, 'mira really danced well kabir then fell', 'mira really danced well | kabir then fell'],
    ['only taken out', 'mira danced um | uh kabir fell', 2, 2, '', 'mira danced | kabir fell'],
    ['in the middle of a line', 'mira danced x well | kabir fell', 2, 1, 'really very', 'mira danced really very well | kabir fell'],
    ['at the end of the whole text', 'mira ran | kabir fell', 3, 1, 'fell again today', 'mira ran | kabir fell again today'],
  ])('certain: %s', (_, text, at, count, other, want) => { const s = sheet(text), all = ends(s, at, count, other); expect(all.filter(e => e.from < e.to)).toEqual([]); expect(lines(write(s, at, count, other, all.map(e => e.from)))).toBe(want); });
  it('without an answer an unclear word gets a line of its own, given to nobody', () => { const s = write(sheet('mira danced really | cover fell'), 2, 2, 'kabir'); expect(lines(s)).toBe('mira danced | kabir | fell'); expect(new Set(s.now.map(p => p.line)).size).toBe(3); });
  it('the same when only the corrected text could be read again', () => { const w = said('mira danced | fell down'); expect(lines(open(w, null, 'mira danced kabir fell down'))).toBe('mira danced | kabir | fell down'); expect(lines(open(w, null, 'mira danc kabir fell down'))).toMatch(/\| fell down$/); });
  it('typed inside one line, it stays there', () => { expect(lines(write(sheet('mira danced | cover fell'), 1, 1, 'danced very well'))).toBe('mira danced very well | cover fell'); });
  it('a word added before the first word of a line goes into that line', () => { const s = sheet('mira danced | fell down'); expect(lines(add(s, 1, 'kabir', s.now[2].line))).toBe('mira danced | kabir fell down'); });
});
describe('no word twice', () => {
  it('a wording taken is settled as a whole, also the words it left as they were', async () => { const { desk } = await two('ko good ne', 'ne gir ne'); taking(desk, 0, () => 0); expect(textOf(desk.sheet()!.now)).toBe('ne gir ne'); expect(desk.open()).toEqual([]); await desk.ready(); });
  it('a word added by hand is not offered again', async () => { const { desk } = await two('mira ne jump kiya', 'mira ne aaj jump kiya'); expect(desk.open()[0]).toMatchObject({ ours: 'ne', other: 'ne aaj' }); desk.act(s => add(s, 1, 'aaj')); expect(desk.open()).toEqual([]); desk.act(undo); expect(desk.open()).toHaveLength(1); await desk.ready(); });
});
describe('who checks', () => {
  const three = (at: [string, string, string]) => [row('t1', 'one', said('mira ran'), { at: at[0] }), row('t2', 'zeta', said('mira sang'), { at: at[1] }), row('t3', 'beta', said('mira ran'), { at: at[2] })];
  it('is the same engine whichever finished last', async () => { for (const at of [['1', '2', '3'], ['1', '3', '2'], ['3', '1', '1']] as [string, string, string][]) { const { desk } = room(three(at)); await desk.ready(); expect(desk.second()?.engine).toBe('beta'); expect(desk.others().map(o => o.engine)).toEqual(['beta', 'zeta']); expect(desk.why()).toBe('order'); } });
  it('is the second listener of the tab Live transcript once it has run', async () => { const r = room(three(['1', '2', '3']), 'zeta'); await r.desk.ready(); expect(r.desk.second()?.engine).toBe('zeta'); expect(r.desk.why()).toBe('live'); r.o.second = 'never ran'; expect(r.desk.second()?.engine).toBe('beta'); r.desk.set({ second: 'zeta' }); expect(r.desk.why()).toBe('here'); await r.desk.ready(); });
});
test.each([['miraako', 'Mira ko'], ['“Meera”', '“Mira”'], ['Meera’s', 'Mira’s'], ['मीराको', 'Miraको'], ['Meera.', 'Mira.']])('the listed name in place of %s keeps what hangs on it', (ours, want) => { expect(withName(ours, 'Mira')).toBe(want); });

/** VOICE_LAB_SECONDS=60 for the long run. */
it('many random texts: every word in its own line, none lost, none twice, and all the way back', { timeout: 200_000 }, async () => {
  let seed = Number(process.env.VOICE_LAB_SEED ?? 488); const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, to = (n: number) => Math.floor(rnd() * n);
  // Words of which no two sound alike, each with a second way to hear it.
  const pool: [string, string][] = []; for (let tries = 0; pool.length < 45 && tries < 200_000; tries++) { const w = Array.from({ length: 3 }, () => 'bdfgjklmnprstz'[to(14)] + 'aiou'[to(4)]).join(''), v = `${w}b`; if (alike(w, v) && pool.every(p => p.every(x => !alike(x, w) && !alike(x, v)))) pool.push([w, v]); } expect(pool).toHaveLength(45);
  const until = Date.now() + 1000 * Number(process.env.VOICE_LAB_SECONDS ?? 2); let runs = 0, taken = 0, asked = 0;
  while (Date.now() < until) {
    const repeats = rnd() < 0.4, bag = [...pool].sort(() => rnd() - 0.5), next = () => (repeats ? bag[to(5)] : bag.pop()!), mine: string[][] = [], theirs: string[] = [], lineOf = new Map<string, number>();
    for (let l = 0, n = 2 + to(3); l < n; l++) { const a: string[] = []; for (let i = 0, m = 2 + to(4); i < m; i++) { const w = next(), x = rnd(); if (x < 0.75 || (i === m - 1 && !a.length)) a.push(w[0]); else if (x < 0.85) a.push(next()[0]); else if (x < 0.92) a.push(w[1]); const y = rnd(), b = y < 0.75 ? w[0] : y < 0.83 ? w[1] : y < 0.9 && !repeats ? next()[0] : null; if (b) { theirs.push(b); lineOf.set(b, l); } } mine.push(a); }
    if (!theirs.length) continue; runs++; const first = mine.map(l => l.join(' ')).join(' | '), other = theirs.join(' '), r = await two(first, other), { desk } = r, start = kept(desk.sheet()!.now), tell = `${first}  //  ${other}`; r.o.slow = rnd() < 0.5;
    const seen: string[] = []; let hand = false;
    for (let guard = 0; desk.open().length && guard < 60; guard++) {
      const list = desk.open(), n = to(list.length), g = list[n], s = desk.sheet()!; seen.push(lines(s)); const x = rnd();
      if (x < 0.1) { hand = true; const own = s.now.slice(g.at, g.at + g.count).flatMap(p => p.first ?? []); desk.act(q => accept(q, own)); }
      else { const had = s.now.map(p => p.word.text), gone = g.other!.split(' ').filter(Boolean); taking(desk, n, (e, typed) => { asked++; const cut = typed.filter(w => lineOf.get(w)! <= e.line).length; if (!repeats) expect(cut >= e.from && cut <= e.to, `${tell}: ${JSON.stringify(e)} ${cut}`).toBe(true); return Math.min(e.to, Math.max(e.from, cut)); }); taken++; expect(desk.sheet()!.now.map(p => p.word.text), tell).toEqual([...had.slice(0, g.at), ...gone, ...had.slice(g.at + g.count)]); if (!repeats) for (const p of desk.sheet()!.now.slice(g.at, g.at + gone.length)) expect(p.line, `${tell}: ${p.word.text} in ${lines(desk.sheet()!)}`).toBe(lineOf.get(p.word.text)); }
      const order = desk.sheet()!.now.map(p => p.line); expect(order, tell).toEqual([...order].sort((a, b) => a - b)); if (rnd() < 0.2) { const was = lines(desk.sheet()!); if (desk.sheet()!.steps.length) { desk.act(undo); expect(lines(desk.sheet()!)).toBe(seen[seen.length - 1]); if (was === lines(desk.sheet()!)) seen.pop(); else seen.pop(); } }
    }
    expect(desk.open(), tell).toEqual([]); if (!hand) expect(textOf(desk.sheet()!.now), tell).toBe(other);
    await desk.ready(); const s = desk.sheet()!, again = room(r.all()).desk; await again.ready(); expect(lines(again.sheet()!)).toBe(lines(s)); expect(again.sheet()!.now).toEqual(kept(s.now)); expect(r.all()[0].changed, tell).toBe(changedWords(s)); expect(changedWords(s) === 0, tell).toBe(textOf(s.now) === textOf(start)); expect(changedWords(s)).toBeLessThanOrEqual(s.first.length + s.now.length);
    while (again.sheet()!.steps.length) again.act(undo); expect(again.sheet()!.now).toEqual(start); expect(changedWords(again.sheet()!)).toBe(0); await again.ready(); expect(again.row()!.corrected).toBeNull();
  }
  process.stdout.write(`${runs} random texts, ${taken} wordings taken, ${asked} line ends asked about` + '\n'); expect(asked).toBeGreaterThan(20);
});
