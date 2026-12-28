// V6.6-CHG-34, 4.7: one Save. The sound first, then the words; nothing half saved; without a connection the words wait and go once. The stand-in for save_capture keeps the rules of the database.
import { describe, expect, it, vi } from 'vitest';
import type { CaptureIn } from '../src/contracts/classReview';
import { createOutbox, type Sender } from '../src/v6/outbox/outbox';
import { captureItem, createCaptureSender, onlyWords, withoutChild, type CaptureData } from '../src/v6/outbox/capture';
import { saveCheck, type SaveIO } from '../src/v6/record/check/save';

const capture = (more: Partial<CaptureIn> = {}): CaptureIn => ({ id: 'c1', academy: 'a1', session: 's1', students: ['k1'], mode: 'video', purpose: 'class', title: 'Video, Beginners', words: 'Good', points: [], seconds: 12, activity_key: null, activity_name: null, has_sound: true, from_file: false, ...more });
const data = (more: Partial<CaptureIn> = {}): CaptureData => ({ capture: capture(more), lines: [], skills: [], reflections: [], shown: { batch: 'b1', className: 'Beginners', startsAt: '2026-12-21T10:30:00Z', children: { k1: 'Aarav' }, at: '2026-12-21T11:40:00Z' } });
const refusal = (code: string, hint = '') => Object.assign(new Error('no'), { code, hint });
const sound = new Blob(['s']);
const io = (more: Partial<SaveIO> = {}) => { const log: string[] = []; const made: SaveIO = { keepSound: vi.fn(async id => { log.push(`sound ${id}`); }), removeSound: vi.fn(async id => { log.push(`gone ${id}`); }), save: vi.fn(async () => { log.push('saved'); return { how: 'saved' as const, state: 'joined' as const }; }), ...more }; return { ...made, log }; };

describe('one Save', () => {
  it('the sound is kept first, then the words are saved', async () => { const i = io(); expect(await saveCheck(data(), sound, i, 'mine.pdf')).toEqual({ how: 'saved', state: 'joined' }); expect(i.log).toEqual(['sound c1', 'saved']); expect(i.keepSound).toHaveBeenCalledWith('c1', sound, { seconds: 12, name: 'mine.pdf' }); });
  it('no sound to keep: the store is not touched', async () => { const i = io(); await saveCheck(data({ has_sound: false }), sound, i); expect(i.log).toEqual(['saved']); });
  it('the phone cannot store it: nothing is saved and it says so', async () => { const i = io({ keepSound: async () => { throw new Error('full'); } }); expect(await saveCheck(data(), sound, i)).toEqual({ problem: 'check.not-stored-sound' }); expect(i.log).toEqual([]); expect(await saveCheck(data({ mode: 'audio' }), sound, i)).toEqual({ problem: 'check.not-stored' }); });
  it('the server says no: the sound is taken out again and the coach reads why', async () => {
    for (const [e, problem] of [[refusal('22023', 'child'), 'check.not-saved-child'], [refusal('PGRST202'), 'check.not-saved'], [new Error('odd'), 'check.not-saved']] as const) { const i = io({ save: async () => { throw e; } }); expect(await saveCheck(data(), sound, i)).toEqual({ problem }); expect(i.log).toEqual(['sound c1', 'gone c1']); }
  });
  it('saved already under that number, from another tab: the sound that is kept stays; refused for an agreement it goes', async () => { const after = async (hint: string) => { const i = io({ save: async () => { throw refusal('P0409', hint); } }); expect(await saveCheck(data(), sound, i)).toHaveProperty('problem'); return i.log; }; expect(await after('different')).toEqual(['sound c1']); expect(await after('agreement')).toEqual(['sound c1', 'gone c1']); });
  it('refused for an agreement: it is known for whom', async () => { const e = Object.assign(refusal('42501', 'agreement'), { details: 'k1' }); expect(await saveCheck(data({ has_sound: false }), null, io({ save: async () => { throw e; } }))).toEqual({ problem: 'check.not-saved-agreement', who: 'k1' }); });
});

const phone = (save: (d: CaptureData) => Promise<unknown>) => {
  let raw: string | null = null, online = true; const box = createOutbox({ store: { read: async () => raw, write: async v => { raw = v; }, remove: async () => { raw = null; } }, lock: (_, work) => work(), user: async () => 'u1', online: () => online, senders: { capture: createCaptureSender(save as never) as Sender } });
  return { box, net: (on: boolean) => { online = on; }, raw: () => raw };
};
describe('without a connection', () => {
  it('the words wait on this phone and go once, with the same ids', async () => {
    const save = vi.fn(async (_: CaptureData) => ({ state: 'waiting' })), p = phone(save), one = data(); p.net(false); expect(await p.box.keep(captureItem({ owner: 'u1', academy: 'a1', ...one }))).toBe('kept'); expect(save).not.toHaveBeenCalled(); p.net(true); await p.box.flush(); await p.box.flush(); expect(save).toHaveBeenCalledTimes(1); expect(save.mock.calls[0][0].capture).toEqual(one.capture); expect(p.raw()).toBeNull();
  });
  it('an answer that was lost: the very same request again', async () => { let n = 0; const sent: string[] = [], p = phone(async d => { sent.push(JSON.stringify([d.capture, d.lines])); if (!n++) throw new TypeError('Failed to fetch'); return {}; }); expect(await p.box.keep(captureItem({ owner: 'u1', academy: 'a1', ...data() }))).toBe('kept'); await p.box.flush(); expect(sent).toHaveLength(2); expect(sent[0]).toBe(sent[1]); expect(p.raw()).toBeNull(); });
  it('two recordings wait beside each other', async () => { const p = phone(async () => ({})); p.net(false); await p.box.keep(captureItem({ owner: 'u1', academy: 'a1', ...data() })); await p.box.keep(captureItem({ owner: 'u1', academy: 'a1', ...data({ id: 'c2' }) })); expect(await p.box.all('capture', 'u1')).toHaveLength(2); });
  it('refused later: it stays for the coach, who can keep only the words; no picture, no sound and no picture’s note goes with them', async () => {
    const p = phone(async () => { throw refusal('42501', 'agreement'); }); p.net(false); await p.box.keep(captureItem({ owner: 'u1', academy: 'a1', ...data() })); p.net(true); await p.box.flush(); const [i] = await p.box.all('capture', 'u1'); expect(i.refused).toBe('42501'); expect((i.data as CaptureData).hint).toBe('agreement');
    const saw = { body: 'She stopped', source: 'ai_saw' as const, quote: null, at_seconds: 6 }, mine = { id: 'l1', section: 'class' as const, body: 'Good', source: 'moment' as const }, only = onlyWords({ ...data({ points: [saw] }), shown: { ...data().shown, mine: { id: 'c9', words: 'Good', title: 'Note' } }, lines: [mine, { id: 'l2', section: 'student', student: 'k1', body: 'She stopped', source: 'ai_saw' }], skills: [{ note: 'l2', pack: 'drawing', skill: 'Confidence', value: 'up' }], hint: 'agreement' });
    expect(only.capture).toMatchObject({ id: 'c9', mode: 'text', has_sound: false, seconds: null, words: 'Good', points: [], students: ['k1'], from_file: false }); expect(only.lines).toEqual([mine]); expect(only.skills).toEqual([]); expect(only.hint).toBeUndefined();
  });
  it('the words alone are the coach’s: what AI wrote stays behind, under one id however often it is asked', () => {
    const d = { ...data({ words: 'Mine\n0:02 The easel is set up.', title: 'A drawing moment', with_ai: true }), hint: 'agreement' }, kept = { ...d, shown: { ...d.shown, mine: { id: 'c7', words: 'Mine', title: 'Note, Beginners' } } };
    expect(onlyWords(kept).capture).toMatchObject({ id: 'c7', words: 'Mine', title: 'Note, Beginners', with_ai: false }); expect(onlyWords(kept)).toEqual(onlyWords(kept));
  });
  it('refused for a child: kept without the class and the child, as it was otherwise', () => { const d = data({ mode: 'audio' }); expect(withoutChild({ ...d, lines: [{ id: 'l', section: 'class', body: 'x', source: 'moment' }], hint: 'child' })).toMatchObject({ capture: { id: 'c1', mode: 'audio', has_sound: true, words: 'Good', session: null, students: [], purpose: 'keep', activity_key: null }, lines: [], skills: [], reflections: [] }); });
  it('no picture, sound, address or transcript is in what waits', async () => { const p = phone(async () => ({})); p.net(false); await p.box.keep(captureItem({ owner: 'u1', academy: 'a1', ...data(), said: 'secret', blob: sound, uri: 'blob:1' } as never)); expect(p.raw()).not.toMatch(/secret|blob:/); });
});
