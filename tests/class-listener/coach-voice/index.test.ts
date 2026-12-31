// listener/modules/coach-voice/index.ts: the shape CoachVoice over the native module.
import { beforeEach, expect, it, vi } from 'vitest';
const phone = vi.hoisted(() => ({ there: true, calls: [] as unknown[][], gives: {} as Record<string, unknown>, ears: new Set<(v: { part: number }) => void>(), microphone: 'granted' }));
vi.mock('expo-modules-core', () => ({ requireOptionalNativeModule: (name: string) => {
  if (name === 'ListenerRecorder') return { ask: async () => phone.microphone };
  expect(name).toBe('ListenerCoachVoice'); if (!phone.there) return null;
  return new Proxy({}, { get: (_t, k: string) => (k === 'addListener' ? (_e: string, f: (v: { part: number }) => void) => { phone.ears.add(f); return { remove: () => phone.ears.delete(f) }; } : async (...a: unknown[]) => { phone.calls.push([k, ...a]); phone.ears.forEach(f => f({ part: 0.5 })); const g = phone.gives[k]; if (g instanceof Error) throw g; return g; }) });
} }));
const load = async () => { vi.resetModules(); return (await import('../../../listener/modules/coach-voice/index.ts')).coachVoice; };
beforeEach(() => { Object.assign(phone, { there: true, calls: [], gives: {}, microphone: 'granted' }); phone.ears.clear(); });

it('on a phone without the native part there is none, and the screens say so', async () => { phone.there = false; expect(await load()).toBeUndefined(); });
it('reading a sentence asks for the microphone first', async () => { const v = (await load())!; expect(await v.enrol(1)).toEqual({ ok: true, why: null }); expect(phone.calls).toEqual([['enrol', 1]]); phone.microphone = 'refused'; const r = await v.enrol(1); expect(r.ok).toBe(false); expect(r.why).toContain('microphone'); expect(phone.calls).toHaveLength(1); });
it('a refusal of the phone is told in its own words', async () => { phone.gives.enrol = new Error('It was too quiet or too short. Hold the phone closer.'); expect(await (await load())!.enrol(0)).toEqual({ ok: false, why: 'It was too quiet or too short. Hold the phone closer.' }); });
it('the download tells how far it is and lets go of the listener, also when it fails', async () => { const v = (await load())!, told: number[] = []; await v.download!(p => told.push(p)); expect(told).toEqual([0.5]); phone.gives.download = new Error('x'); await expect(v.download!(() => undefined)).rejects.toThrow('x'); expect(phone.ears.size).toBe(0); });
it('gives each mark to its own stretch', async () => { phone.gives.mark = ['coach', 'unsure']; expect(await (await load())!.mark!('c-1', [{ id: 'a', from: 1, to: 5 }, { id: 'b', from: 6, to: 7 }])).toEqual({ a: 'coach', b: 'unsure' }); expect(phone.calls).toEqual([['mark', 'c-1', [1, 6], [5, 7]]]); });
it('fewer answers than stretches are no answer', async () => { phone.gives.mark = ['coach']; await expect((await load())!.mark!('c-1', [{ id: 'a', from: 1, to: 5 }, { id: 'b', from: 6, to: 7 }])).rejects.toThrow(); });
it('what Expo puts around the reason is not shown to the coach', async () => {
  const around = (why: string) => new Error(`Call to function 'ListenerCoachVoice.enrol' has been rejected.\n→ Caused by: ${why}`), v = (await load())!;
  phone.gives.enrol = around('It was too quiet or too short. Hold the phone closer.'); expect((await v.enrol(0)).why).toBe('It was too quiet or too short. Hold the phone closer.');
  phone.gives.download = around('The connection broke off. Tap again to go on from here.'); await expect(v.download!(() => undefined)).rejects.toThrow(/^The connection broke off\. Tap again to go on from here\.$/);
});
it('who left the page while the phone asked for the microphone is not listened to', async () => {
  const v = (await load())!; const reading = v.enrol(0); await v.leave!(); const r = await reading; expect(r.ok).toBe(false); expect(phone.calls).toEqual([['leave']]); expect((await v.enrol(0)).ok).toBe(true);
});
