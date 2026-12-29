// @vitest-environment happy-dom
// Feedback, To parents, by voice (P399): a recording goes only when its words are with the coach, or when the coach removes it; an empty part is told. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
const pieces = vi.hoisted(() => ({ n: 1 }));
vi.mock('../../src/v6/review/sound', async real => ({ ...await real<object>(), partsOf: async (sound: Blob) => Array.from({ length: pieces.n }, (_, i) => ({ at: i * 60, sound })) }));
const toast = vi.hoisted(() => vi.fn());
vi.mock('../../src/v6/shell/context', async real => ({ ...await real<object>(), useShell: () => ({ toast }) }));
import { VoicePanel } from '../../src/v6/students/VoicePanel';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root;
beforeEach(() => { pieces.n = 1; toast.mockClear(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const none = () => { throw Object.assign(new Error(), { code: 'NO_WORDS' }); }, part = (text: string, more = {}) => ({ text, parts: [{ at: 0, text, ...more }] });
async function panel(answers: (() => object)[]) {
  let i = 0; const words = vi.fn(async () => answers[i++]()), start = vi.fn(async () => {}), onVoice = vi.fn(), engine = { start, stop: async () => ({ blob: new Blob(['x']), seconds: 3 }), cancel() {} };
  await act(async () => { root.render(<VoicePanel academy="a1" batch="b1" kids={[{ id: 'k', name: 'Kiran' }]} shown={() => 'Kiran'} chosen="" voice={undefined} onVoice={onVoice} onLate={() => {}} engine={engine as never} services={{ online: () => true, words } as never} />); });
  const buttons = () => [...host.querySelectorAll('[role=button],button')] as HTMLElement[], tap = async (b: HTMLElement) => { await act(async () => { b.click(); }); await act(async () => { await new Promise(r => setTimeout(r, 30)); }); };
  return { words, start, onVoice, mic: () => tap(buttons()[0]), remove: () => tap(buttons().find(b => /Remove this recording/.test(b.textContent ?? ''))!), told: () => JSON.stringify(toast.mock.calls.map(c => c[0])) };
}
it('no words: the recording stays, the truth is said, and the next tap reads the same sound again', async () => {
  const p = await panel([none, () => part('Kiran did not come.')]); await p.mic(); await p.mic(); expect(p.onVoice).not.toHaveBeenCalled(); expect(p.told()).toContain('couldn’t hear any words'); expect(p.told()).not.toContain('Record what you saw first');
  await p.mic(); expect(p.start).toHaveBeenCalledTimes(1); expect(p.words).toHaveBeenCalledTimes(2); expect(p.onVoice.mock.calls[0][0].transcript).toBe('Kiran did not come.');
});
it('the coach removes it, and only then the next tap records anew', async () => { const p = await panel([none]); await p.mic(); await p.mic(); await p.remove(); await p.mic(); expect(p.start).toHaveBeenCalledTimes(2); expect(p.words).toHaveBeenCalledTimes(1); });
it('one part of a long recording is empty: the words come, and it is told', async () => { pieces.n = 2; const p = await panel([() => part('Kiran did not come.'), none]); await p.mic(); await p.mic(); expect(p.onVoice).toHaveBeenCalledTimes(1); expect(p.told()).toContain('no words in part of your recording'); });
