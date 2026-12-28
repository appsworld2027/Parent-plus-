// The unfinished review on the phone (10-V6.6-CHANGES 5): 24 hours, one coach, one academy; a late write never brings back what was discarded. And a long sound in parts (6.4).
import { describe, expect, it, vi } from 'vitest';
import { createDrafts } from '../src/v6/review/drafts';
import { newDraft } from '../src/v6/review/draft';
import { cuts, partsOf, wav } from '../src/v6/review/sound';
import { memoryShelf } from '../src/v6/record/store/memory';
import { phoneStore } from '../src/v6/record/store/store';
import { prepare } from '../src/v6/review/prepare';

vi.mock('../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: null }) }));
const about = { session: 's1', batch: 'b1', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' }, HOUR = 3_600_000;
function phone() { let now = 1_000_000; const shelf = memoryShelf(), rows = shelf.all, store = phoneStore({ ...shelf, change: async w => { await Promise.resolve(); await shelf.change(w); } }, () => now); return { rows, open: (first?: () => Promise<void>) => createDrafts(first ? { ...store, draft: async (o, s) => { await first(); return store.draft(o, s); } } : store, () => now), pass: (ms: number) => { now += ms; } }; }
const d = { ...newDraft(about), words: 'Good energy', sounds: [{ id: 'x', seconds: 3, fromFile: false }] }, sounds = new Map([['x', new Blob(['s'], { type: 'audio/webm' })]]);

describe('the unfinished review', () => {
  it('is there again after the app was closed, with its sound', async () => { const p = phone(); expect(await p.open().keep('u1', 'a1', d, sounds)).toBe(true); const got = await p.open().load('u1', 'a1'); expect(got?.draft.words).toBe('Good energy'); expect(got?.sounds.get('x')?.size).toBe(1); });
  it('belongs to one coach and one academy', async () => { const p = phone(); await p.open().keep('u1', 'a1', d, sounds); expect(await p.open().load('u2', 'a1')).toBeNull(); expect(await p.open().load('u1', 'a2')).toBeNull(); });
  it('is gone 24 hours after it was begun, however often it was changed', async () => { const p = phone(), one = p.open(); await one.keep('u1', 'a1', d, sounds); p.pass(23 * HOUR); await one.keep('u1', 'a1', { ...d, words: 'more' }, sounds); expect((await p.open().load('u1', 'a1'))?.draft.words).toBe('more'); p.pass(HOUR); expect(one.of('u1', 'a1')).toBeNull(); expect(await p.open().load('u1', 'a1')).toBeNull(); });
  it('another review has its own 24 hours', async () => { const p = phone(), one = p.open(); await one.keep('u1', 'a1', d, sounds); p.pass(23 * HOUR); await one.keep('u1', 'a1', newDraft(about), new Map()); p.pass(2 * HOUR); expect(await p.open().load('u1', 'a1')).not.toBeNull(); });
  it('each academy has its own: beginning one leaves the other', async () => { const p = phone(), one = p.open(); await one.keep('u1', 'a1', d, sounds); await one.keep('u1', 'a2', newDraft(about), new Map()); expect((await one.load('u1', 'a1'))?.draft.words).toBe('Good energy'); expect((await p.open().load('u1', 'a1'))?.sounds.size).toBe(1); await one.discard('u1', 'a1'); expect(p.rows.size).toBe(1); });
  it('discarded while it is being written: it stays gone', async () => { const p = phone(), one = p.open(); const writing = one.keep('u1', 'a1', d, sounds); await one.discard('u1'); await writing; expect(p.rows.size).toBe(0); expect(await one.load('u1', 'a1')).toBeNull(); });
  it('a phone that cannot keep it says so, and has it while it is open', async () => { const one = createDrafts({ saveDraft: async () => { throw new Error('full'); }, dropDraft: async () => undefined, draft: async () => null }); expect(await one.keep('u1', 'a1', d, sounds)).toBe(false); expect(one.of('u1', 'a1')?.draft.words).toBe('Good energy'); });
});
describe('a store that answers late never costs a review the coach has not seen', () => {
  const late = async () => { const p = phone(); await p.open().keep('u1', 'a1', d, sounds); let answer = () => {}; const wait = new Promise<void>(r => { answer = r; }); return { ...p, answer, slow: () => p.open(async () => wait) }; }, fresh = () => ({ ...newDraft(about), words: 'Kabir sang.' });
  it('something new was kept meanwhile: both are there, also after the app was closed; when the new one is gone the first is offered, with its sound', async () => {
    const p = await late(), one = p.slow(), asked = one.load('u1', 'a1'), neu = fresh(), kept = one.keep('u1', 'a1', neu, new Map()); p.answer(); await asked; expect(await kept).toBe(true); expect(one.of('u1', 'a1')?.draft.words).toBe('Kabir sang.');
    const two = p.open(); expect((await two.load('u1', 'a1'))?.draft.words).toBe('Kabir sang.'); await two.discard('u1', 'a1', neu.id); expect(two.of('u1', 'a1')?.draft.words).toBe('Good energy'); const again = await p.open().load('u1', 'a1'); expect([again?.draft.words, again?.sounds.get('x')?.size]).toEqual(['Good energy', 1]); expect(p.rows.size).toBe(1);
  });
  it('saved or discarded before the store answered: only that one goes', async () => { const p = await late(), one = p.slow(), neu = fresh(), kept = one.keep('u1', 'a1', neu, new Map()), gone = one.discard('u1', 'a1', neu.id); p.answer(); await Promise.all([kept, gone]); expect((await one.load('u1', 'a1'))?.draft.words).toBe('Good energy'); expect((await p.open().load('u1', 'a1'))?.draft.words).toBe('Good energy'); });
  it('the store was read between two writes: the one that was read is not dropped by the other', async () => { const p = await late(), one = p.open(); await one.load('u1', 'a1'); const neu = fresh(); await one.discard('u1', 'a1', neu.id); expect(one.of('u1', 'a1')?.draft.words).toBe('Good energy'); await one.keep('u1', 'a1', neu, new Map()); await one.discard('u1', 'a1', neu.id); expect((await p.open().load('u1', 'a1'))?.draft.words).toBe('Good energy'); });
  it('put aside, it still has only its own 24 hours', async () => { const p = await late(), one = p.open(), neu = fresh(); p.pass(20 * HOUR); await one.load('u1', 'a1'); await one.keep('u1', 'a1', neu, new Map()); await one.discard('u1', 'a1', neu.id); expect(await p.open().load('u1', 'a1')).not.toBeNull(); p.pass(5 * HOUR); expect(one.of('u1', 'a1')).toBeNull(); expect(await p.open().load('u1', 'a1')).toBeNull(); });
  it('signed out before it answered: nothing comes back', async () => { const p = await late(), one = p.slow(), asked = one.load('u1', 'a1'); one.forget(); p.answer(); expect(await asked).toBeNull(); expect(one.of('u1', 'a1')).toBeNull(); });
  it('a review that got another id by a save of the other phone is the same one', async () => { const p = phone(), one = p.open(); const mine = newDraft(about); await one.keep('u1', 'a1', { ...mine, words: 'a' }, new Map()); await one.keep('u1', 'a1', { ...mine, id: 'server', words: 'b' }, new Map()); expect(p.rows.size).toBe(1); await one.discard('u1', 'a1'); expect(p.rows.size).toBe(0); });
});
describe('a long sound', () => {
  it('up to 5 MB goes as it is', async () => { const b = new Blob(['s'], { type: 'audio/mpeg' }); expect(await partsOf(b)).toEqual([{ at: 0, sound: b }]); });
  it('is cut into parts the service takes', () => { const all = cuts(new Float32Array(16_000 * 180)); expect(all.map(p => p.at)).toEqual([0, 150]); expect(all.every(p => p.sound.size <= 5 * 1024 * 1024)).toBe(true); expect(wav(new Float32Array(2)).size).toBe(48); });
  it('over 50 MB or unreadable: too long, nothing is sent', async () => { const big = new Blob([new Uint8Array(6 * 1024 * 1024)]); await expect(partsOf(big, async () => { throw new Error('x'); })).rejects.toMatchObject({ code: 'TOO_LARGE' }); await expect(partsOf({ size: 51 * 1024 * 1024 } as Blob)).rejects.toMatchObject({ code: 'TOO_LARGE' }); });
  it('the second of each line counts on over the parts; a second try asks only for what is missing', async () => {
    let n = 0, broken = true; const heard = new Map(), facts = { children: [], everyone: [], activities: [], done: [], skills: [], pack: 'x', topic: null, course: null, month: null, week: null, lesson: null }, two = [{ id: 'a', seconds: 40, sound: new Blob(['a']), fromFile: false }, { id: 'b', seconds: 9, sound: new Blob(['b']), fromFile: false }];
    const services = { online: () => true, sort: async () => { throw new Error('off'); }, words: async () => { n++; if (n === 2 && broken) { broken = false; throw new Error('x'); } return n === 1 ? { text: 'Good energy.', parts: [{ at: 1, text: 'Good energy.' }] } : { text: 'Loud room.', parts: [{ at: 2, text: 'Loud room.' }] }; } }, ask = { academy: 'a1', way: 'said' as const, typed: '', facts, coach: '', heard, sounds: two };
    expect(await prepare(ask, services)).toEqual({ problem: 'error' }); const r = await prepare(ask, services); expect(n).toBe(3); expect('lines' in r && r.lines.map(l => l.at)).toEqual([1, 42]);
  });
  it('no words service, but the browser wrote along: its words are used, also without a connection', async () => {
    const facts = { children: [], everyone: [], activities: [], done: [], skills: [], pack: 'x', topic: null, course: null, month: null, week: null, lesson: null }, sounds = [{ id: 'a', seconds: 9, sound: new Blob(['a']), fromFile: false, own: 'Good energy.' }]; let asked = 0;
    for (const online of [true, false]) { const r = await prepare({ academy: 'a1', way: 'said', typed: '', facts, coach: '', sounds }, { online: () => online, sort: async () => { throw new Error('off'); }, words: async () => { asked++; throw Object.assign(new Error('x'), { code: 'OFF' }); } }); expect('lines' in r && r.lines.map(l => l.quote)).toEqual(['Good energy.']); } expect(asked).toBe(1);
  });
});
