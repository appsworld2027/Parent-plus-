// The one place where corrections of a transcript live, for the tabs Review and Doubtful words. A lost correction is a blocking fault, so saving is tried here with a slow, a failing and a changing store.
import { describe, expect, it } from 'vitest';
import type { KeptRecording, KeptTranscript, Lab, Store } from '../../admin/voice-lab/tab';
import { accept, textOf, undo, write } from '../../admin/voice-lab/review/corrections';
import { deskOf, type Row } from '../../admin/voice-lab/review/desk';

const row = (id: string, text: string, o: Partial<KeptTranscript> = {}): KeptTranscript => ({ id, at: '2026-12-30T10:00:00Z', recording: 'r1', engine: 'one', is: null, note: '', truth: null, corrected: null, changed: 0, live: false, marked: [],
  result: { ok: true, engine: o.engine ?? 'one', text, pieces: [], words: text.split(' ').map((t, i) => ({ text: t, from: i, to: i + 1, timed: 'engine', score: null })), ms: 1, firstMs: null, lagMs: null }, ...o });
const copy = <T,>(x: T): T => structuredClone(x);
function room(rows: KeptTranscript[], chosen: string | null = rows[0]?.id ?? null) {
  const table = new Map(rows.map(r => [r.id, copy(r)])), told: (() => void)[] = [], said: string[] = [], o = { fail: false, wait: null as Promise<void> | null, chosen, names: ['Mira'], second: null as string | null, puts: 0 };
  const recording: KeptRecording = { id: 'r1', at: '', recorder: 'raw', whole: true, quality: null };
  const store = {
    async put(_: string, r: Row) { o.puts++; if (o.wait) await o.wait; if (o.fail) throw new Error('QuotaExceededError'); table.set(r.id, copy(r)); told.forEach(f => f()); },
    async change(_: string, id: string, to: (r: Row) => Row) { o.puts++; if (o.wait) await o.wait; if (o.fail) throw new Error('QuotaExceededError'); const now = table.get(id); if (!now) return null; const row = to(copy(now) as Row); table.set(id, copy(row)); told.forEach(f => f()); return row; },
    async get(t: string, id: string) { return t === 'recordings' ? recording : copy(table.get(id) ?? null); }, async all(t: string) { return t === 'transcripts' ? [...table.values()].map(copy) : []; },
    async sound() { return new Uint8Array(); }, async remove() {}, async clear() {},
  } as unknown as Store;
  const lab = { inputs: () => ({ subject: '', className: '', ages: '', names: o.names, skills: [], language: 'auto' }), store, left: () => null, online: () => true, ask: async () => ({ ok: false, code: 'OFFLINE' }), transcript: () => copy(table.get(o.chosen ?? '') ?? null), say: (t: string) => { said.push(t); }, choose() {}, choice: () => ({ second: o.second }), changed: (f: () => void) => { told.push(f); } } as unknown as Lab;
  return { lab, o, said, kept: (id = 't1') => table.get(id) as Row, set: (r: KeptTranscript) => { table.set(r.id, r); told.forEach(f => f()); }, drop: (id: string) => { table.delete(id); told.forEach(f => f()); }, tell: () => told.forEach(f => f()) };
}
const text = (d: ReturnType<typeof deskOf>) => textOf(d.sheet()!.now);

describe('saving', () => {
  it('a correction is kept with its count, its steps and the marks', async () => {
    const r = room([row('t1', 'Mira was brave')]), d = deskOf(r.lab); await d.ready(); d.act(s => write(s, 2, 1, 'grave')); expect(d.saving()).toBe('saving'); await d.ready();
    expect(d.saving()).toBe('saved'); expect(r.kept()).toMatchObject({ corrected: 'Mira was grave', changed: 1 }); expect(r.kept().marked).toHaveLength(3); expect(r.kept().marked[0].reasons).toEqual(['ONE_LISTENER']);
  });
  it('after a reload the words and the undo are there again', async () => {
    const r = room([row('t1', 'Mira was brave')]), d = deskOf(r.lab); await d.ready(); d.act(s => write(s, 2, 1, 'grave')); d.act(s => accept(s, [0])); await d.ready();
    const again = room([r.kept()]), e = deskOf(again.lab); await e.ready(); expect(text(e)).toBe('Mira was grave'); expect([...e.sheet()!.accepted]).toEqual([0]); e.act(undo); e.act(undo); await e.ready(); expect(text(e)).toBe('Mira was brave'); expect(again.kept()).toMatchObject({ corrected: null, changed: 0 });
  });
  it('quick changes while the store is slow: the last one is what stays', async () => {
    const r = room([row('t1', 'one two three')]), d = deskOf(r.lab); await d.ready(); let go = () => {}; r.o.wait = new Promise(ok => { go = ok; });
    d.act(s => write(s, 0, 1, 'a')); await Promise.resolve(); d.act(s => write(s, 1, 1, 'b')); d.act(s => write(s, 2, 1, 'c')); r.tell(); expect(text(d)).toBe('a b c'); r.o.wait = null; go(); await d.ready(); expect(r.kept().corrected).toBe('a b c');
  });
  it('no room on the phone: it is said, the words stay on the screen, and trying again keeps them', async () => {
    const r = room([row('t1', 'one two')]), d = deskOf(r.lab); await d.ready(); r.o.fail = true; d.act(s => write(s, 0, 1, 'a')); await d.ready(); expect(d.saving()).toBe('failed'); expect(r.said.join()).toMatch(/not saved/i); expect(text(d)).toBe('a two');
    r.tell(); expect(text(d)).toBe('a two'); r.o.fail = false; d.retry(); await d.ready(); expect(d.saving()).toBe('saved'); expect(r.kept().corrected).toBe('a two');
  });
  it('whoever draws the page is told again once a save has failed, or was done', async () => {
    const r = room([row('t1', 'one two')]), d = deskOf(r.lab), seen: string[] = []; await d.ready(); d.on(() => { seen.push(d.saving()); }); r.o.fail = true; d.act(s => write(s, 0, 1, 'a')); await d.ready(); expect(seen[seen.length - 1]).toBe('failed'); r.o.fail = false; d.retry(); await d.ready(); expect(seen[seen.length - 1]).toBe('saved');
  });
  it('what another tab wrote meanwhile is not lost: the typed truth and the rating stay', async () => {
    const r = room([row('t1', 'one two')]), d = deskOf(r.lab); await d.ready(); r.set({ ...r.kept(), truth: 'one too', is: 'good', note: 'clear' }); d.act(s => write(s, 0, 1, 'a')); await d.ready(); expect(r.kept()).toMatchObject({ truth: 'one too', is: 'good', note: 'clear', corrected: 'a two' }); expect(d.row()!.truth).toBe('one too');
  });
  it('a deleted transcript is not brought back by a late save', async () => { const r = room([row('t1', 'one two')]), d = deskOf(r.lab); await d.ready(); r.drop('t1'); d.act(s => write(s, 0, 1, 'a')); await d.ready(); expect(r.kept()).toBeUndefined(); expect(d.sheet()).toBeNull(); });
  it('another transcript chosen and back again: each keeps its own corrections, also one that could not be saved', async () => {
    const r = room([row('t1', 'one two'), row('t2', 'three four', { recording: 'r2' })]), d = deskOf(r.lab); await d.ready(); r.o.fail = true; d.act(s => write(s, 0, 1, 'a')); await d.ready(); r.o.fail = false;
    r.o.chosen = 't2'; r.tell(); await d.ready(); expect(text(d)).toBe('three four'); d.act(s => write(s, 0, 1, 'c')); await d.ready(); r.o.chosen = 't1'; r.tell(); await d.ready(); expect(text(d)).toBe('a two'); expect(r.kept('t2').corrected).toBe('c four');
  });
  it('nothing changed, nothing is written', async () => { const r = room([row('t1', 'one two')]), d = deskOf(r.lab); await d.ready(); d.act(s => s); await d.ready(); expect(r.o.puts).toBe(0); });
});
describe('what the tabs read', () => {
  it('no transcript, or one that failed: nothing to review', async () => { const r = room([]), d = deskOf(r.lab); await d.ready(); expect(d.sheet()).toBeNull(); const f = room([row('t1', '', { result: { ok: false, code: 'SLOW' } })]), e = deskOf(f.lab); await e.ready(); expect(e.sheet()).toBeNull(); });
  it('both tabs get the same desk', () => { const r = room([row('t1', 'one')]); expect(deskOf(r.lab)).toBe(deskOf(r.lab)); });
  it('a line is given to a child, and to nobody again', async () => { const r = room([row('t1', 'Mira ran. Kabir sang.')]), d = deskOf(r.lab); await d.ready(); d.give(1, 'Mira'); await d.ready(); expect(r.kept().work!.lines).toEqual({ 1: 'Mira' }); expect(r.kept().corrected).toBeNull(); d.give(1, null); await d.ready(); expect(r.kept().work!.lines).toEqual({}); });
});
describe('the second listener', () => {
  it('is another engine on the same recording, the newest run of each', async () => {
    const r = room([row('t1', 'Mira was brave'), row('old', 'x', { engine: 'two', at: '2026-12-30T08:00:00Z' }), row('t2', 'Mira was grave', { engine: 'two', at: '2026-12-30T11:00:00Z' }), row('t3', 'Mira was brave', { engine: 'one', at: '2026-12-30T12:00:00Z' }), row('t4', 'y', { engine: 'three', recording: 'r2' }), row('t5', '', { engine: 'four', result: { ok: false, code: 'SLOW' } })]), d = deskOf(r.lab); await d.ready();
    expect(d.others().map(o => o.id)).toEqual(['t2']); expect(d.marks().map(m => m.state)).toEqual(['sure', 'sure', 'doubtful']);
  });
  it('can be chosen, and the choice and the strictness are kept', async () => {
    const r = room([row('t1', 'the sheep ran'), row('t2', 'the ship ran', { engine: 'two' }), row('t3', 'the goat ran', { engine: 'three' })]), d = deskOf(r.lab); await d.ready(); d.set({ second: 'two', strictness: 3 }); expect(d.marks()[1].state).toBe('sure'); d.set({ strictness: 4 }); expect(d.marks()[1].state).toBe('doubtful'); d.set({ second: 'three' }); expect(d.marks()[1].other).toBe('goat'); await d.ready();
    const again = deskOf(room([r.kept(), r.kept('t2'), r.kept('t3')]).lab); await again.ready(); expect(again.second()?.engine).toBe('three'); expect(again.strictness()).toBe(4);
  });
  it('is never a live run', async () => { const r = room([row('t1', 'Mira was brave'), row('t2', 'Mira was grave', { engine: 'two', live: true })]), d = deskOf(r.lab); await d.ready(); expect(d.others()).toEqual([]); });
  it('is the one chosen in the tab Live transcript, until another is taken here', async () => {
    const r = room([row('t1', 'a'), row('t2', 'b', { engine: 'two' }), row('t3', 'c', { engine: 'three', at: '2026-12-30T11:00:00Z' })]), d = deskOf(r.lab); await d.ready(); expect(d.second()?.engine).toBe('three'); r.o.second = 'two'; expect(d.second()?.engine).toBe('two'); expect(d.others().map(o => o.engine)).toEqual(['two', 'three']); d.set({ second: 'three' }); expect(d.second()?.engine).toBe('three'); await d.ready();
  });
  it('none: no word is sure', async () => { const r = room([row('t1', 'one two')]), d = deskOf(r.lab); await d.ready(); expect(d.second()).toBeNull(); expect(d.marks().every(m => m.state === 'doubtful')).toBe(true); });
  it('the list holds only words that still stand there and were not accepted', async () => {
    const r = room([row('t1', 'the big red ball fell down here'), row('t2', 'the pig red bell fell town here', { engine: 'two' })]), d = deskOf(r.lab); await d.ready(); expect(d.open().map(g => g.ours)).toEqual(['big', 'ball', 'down']); d.act(s => write(s, 1, 1, 'very big')); expect(d.open().map(g => [g.at, g.ours])).toEqual([[4, 'ball'], [6, 'down']]); d.act(s => accept(s, [3])); expect(d.open().map(g => g.ours)).toEqual(['down']); d.act(undo); expect(d.open()).toHaveLength(2);
  });
});
