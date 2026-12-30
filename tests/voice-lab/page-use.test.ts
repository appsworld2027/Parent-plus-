// Which recording and transcript all tabs share, and what was chosen on this device (Lab.recording, transcript, use, choice in admin/voice-lab/tab.ts).
import { expect, it } from 'vitest';
import type { KeptRecording, KeptTranscript } from '../../admin/voice-lab/tab.ts';
import { createUse } from '../../admin/voice-lab/use.ts';

const rec = (id: string, minute: number, whole = true): KeptRecording => ({ id, at: `2026-12-30T10:${String(minute).padStart(2, '0')}:00.000Z`, recorder: 'standard', whole, quality: null });
const tr = (id: string, recording: string, minute: number, more: { live?: boolean; ok?: boolean } = {}) => ({ id, recording, at: `2026-12-30T10:${String(minute).padStart(2, '0')}:30.000Z`, live: more.live ?? false, result: more.ok === false ? { ok: false, code: 'FULL' } : { ok: true } }) as unknown as KeptTranscript;
const keep = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), size: () => m.size }; };

it('nothing there: nothing in use', () => { const u = createUse(keep()); expect([u.recording(), u.transcript(), u.choice()]).toEqual([null, null, {}]); });
it('the newest recording, with the first run that succeeded; live and failed runs never', () => {
  const u = createUse(keep()); u.rows([rec('a', 1), rec('b', 5)], [tr('a1', 'a', 2), tr('b3', 'b', 9), tr('b2', 'b', 8), tr('b1', 'b', 7, { live: true }), tr('b0', 'b', 6, { ok: false })]);
  expect(u.recording()?.id).toBe('b'); expect(u.transcript()?.id).toBe('b2');
});
it('a newest recording without a transcript gives null, not the words of an older one', () => { const u = createUse(keep()); u.rows([rec('a', 1), rec('b', 5)], [tr('a1', 'a', 2)]); expect(u.recording()?.id).toBe('b'); expect(u.transcript()).toBeNull(); });
it('a recording that is still running, or was broken off, is used only when somebody says so', () => {
  const u = createUse(keep()); u.rows([rec('a', 1), rec('b', 5, false)], []); expect(u.recording()?.id).toBe('a'); u.use({ recording: 'b' }); expect(u.recording()?.id).toBe('b');
});
it('a transcript brings its recording; a recording takes its own transcript', () => {
  const u = createUse(keep()), all = [tr('a1', 'a', 2), tr('a2', 'a', 3), tr('b1', 'b', 6)]; u.rows([rec('a', 1), rec('b', 5)], all);
  u.use({ transcript: 'a2' }); expect([u.recording()?.id, u.transcript()?.id]).toEqual(['a', 'a2']); u.use({ recording: 'b' }); expect(u.transcript()?.id).toBe('b1'); u.use({ recording: 'a' }); expect(u.transcript()?.id).toBe('a1');
  u.rows([rec('a', 1), rec('b', 5), rec('c', 9)], all); expect(u.recording()?.id).toBe('a');
});
it('a live or failed run cannot be in use, but its recording is', () => { const u = createUse(keep()); u.rows([rec('a', 1), rec('b', 5)], [tr('a0', 'a', 2, { live: true }), tr('a1', 'a', 3)]); u.use({ transcript: 'a0' }); expect([u.recording()?.id, u.transcript()?.id]).toEqual(['a', 'a1']); });
it('deleted: the next one steps in', () => { const u = createUse(keep()); u.rows([rec('a', 1), rec('b', 5)], [tr('a1', 'a', 2), tr('a2', 'a', 3)]); u.use({ transcript: 'a2' }); u.rows([rec('a', 1), rec('b', 5)], [tr('a1', 'a', 2)]); expect(u.transcript()?.id).toBe('a1'); u.rows([rec('b', 5)], []); expect(u.recording()?.id).toBe('b'); });
it('both are kept on the device, and forgotten when asked', () => {
  const k = keep(), rows = [[rec('a', 1), rec('b', 5)], [tr('a1', 'a', 2), tr('a2', 'a', 3)]] as const, u = createUse(k); u.rows(...rows); u.use({ transcript: 'a2' }); u.choose({ recorder: 'raw' }); u.choose({ second: null, prompt: 'x' });
  const again = createUse(k); again.rows(...rows); expect(again.transcript()?.id).toBe('a2'); expect(again.choice()).toEqual({ recorder: 'raw', second: null, prompt: 'x' }); again.forget(); expect(k.size()).toBe(0); expect([again.recording()?.id, again.choice()]).toEqual(['b', {}]);
});
it('broken or strange things on the device, or a device that keeps nothing, do no harm', () => {
  const k = keep(); k.setItem('voice-lab-use', '{'); k.setItem('voice-lab-choice', '{"recorder":5,"feedback":"groq-feedback","evil":"x"}'); const u = createUse(k); expect(u.choice()).toEqual({ feedback: 'groq-feedback' }); expect(u.recording()).toBeNull();
  const no = () => { throw new Error('no room'); }, v = createUse({ getItem: no, setItem: no, removeItem: no }); v.choose({ recorder: 'raw' }); v.rows([rec('a', 1), rec('b', 5)], []); v.use({ recording: 'a' }); expect([v.choice(), v.recording()?.id]).toEqual([{ recorder: 'raw' }, 'a']); v.forget();
});
it('what is given out cannot change what is kept', () => { const u = createUse(keep()); u.choose({ recorder: 'raw' }); u.choice().recorder = 'focus'; expect(u.choice().recorder).toBe('raw'); });
