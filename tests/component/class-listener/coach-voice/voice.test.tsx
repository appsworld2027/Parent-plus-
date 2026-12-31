// @vitest-environment happy-dom
// The card "The coach's voice": get the file, read three sentences, delete the sample (docs/product/class-listener/ORDER.md, point 2).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { CoachVoice } from '../../../../listener/core/types.ts';
import { SENTENCES, Voice } from '../../../../listener/screens/Voice.tsx';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const tick = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
const show = async (voice?: CoachVoice) => { await act(async () => { root.render(<Voice voice={voice} />); }); await tick(); };
const text = () => host.textContent ?? '', button = (name: string) => [...host.querySelectorAll<HTMLElement>('[role="button"]')].find(e => (e.getAttribute('aria-label') ?? e.textContent ?? '').startsWith(name));
const press = async (name: string) => { const b = button(name); expect(b, `${name} in: ${text()}`).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
type State = Awaited<ReturnType<CoachVoice['state']>>;
const phone = (at: State, more: Partial<CoachVoice> = {}) => { const calls: string[] = [], v: CoachVoice = { state: async () => at, enrol: async n => { calls.push(`enrol ${n}`); if (n === 2) at = { ...at, enrolled: true }; return { ok: true, why: null }; }, remove: async () => { calls.push('remove'); at = { ...at, enrolled: false }; }, download: async f => { calls.push('download'); f(1); at = { ready: true, enrolled: at.enrolled, why: null }; }, ...more }; return { v, calls }; };
const NEEDS: State = { ready: false, enrolled: false, why: 'It first needs a file of 30 MB.', needs: 'download' }, READY: State = { ready: true, enrolled: false, why: null };

it('nothing is fetched before the tap; then the sentences can be read', async () => { const { v, calls } = phone(NEEDS); await show(v); expect(text()).toContain('30 MB'); expect(calls).toEqual([]); await press('Get the file'); expect(calls).toEqual(['download']); expect(button('Read the three sentences')).toBeTruthy(); });
it('shows how far the download is, and what went wrong', async () => {
  let go!: (e: Error) => void, tell!: (p: number) => void; const { v } = phone(NEEDS, { download: f => { tell = f; return new Promise((_, no) => { go = no; }); } }); await show(v); await press('Get the file');
  await act(async () => { tell(0.42); }); expect(text()).toContain('42%'); await act(async () => { go(new Error('The connection broke off. Tap again to go on from here.')); }); await tick(); expect(text()).toContain('Tap again to go on'); expect(button('Get the file')).toBeTruthy();
});
it('three sentences, one after the other; a bad one is read again', async () => {
  let bad = true; const { v, calls } = phone(READY), enrol = v.enrol; v.enrol = async n => (n === 1 && bad ? ((bad = false), { ok: false, why: 'It was too quiet or too short. Hold the phone closer.' }) : enrol(n));
  await show(v); await press('Read the three sentences'); expect(text()).toContain(SENTENCES[0]); await press('Read this sentence'); await press('Read this sentence'); expect(text()).toContain('too quiet'); expect(text()).toContain(SENTENCES[1]); await press('Read this sentence'); await press('Read this sentence');
  expect(calls).toEqual(['enrol 0', 'enrol 1', 'enrol 2']); expect(text()).toContain('The voice is known');
});
it('a phone that cannot do it says why and offers nothing', async () => { const { v } = phone({ ready: false, enrolled: false, why: 'This phone has too little memory.' }); await show(v); expect(text()).toContain('too little memory'); expect(host.querySelectorAll('[role="button"]')).toHaveLength(0); });
it('a sample can always be deleted, also when the phone cannot use it any more', async () => { for (const at of [{ ...READY, enrolled: true }, { ready: false, enrolled: true, why: 'It rests.' }, { ...NEEDS, enrolled: true }]) { const { v, calls } = phone(at); await show(v); await press('Delete the voice sample'); expect(calls).toEqual([]); await press('Delete'); expect(calls).toEqual(['remove']); await act(async () => { root.render(<></>); }); } });
it('says that a mark can be wrong and when it appears', async () => { const { v } = phone({ ...READY, enrolled: true }); await show(v); expect(text()).toMatch(/can be wrong/); expect(text()).toMatch(/open the class again/); });
it('not built: says so', async () => { await show(); expect(text()).toContain('Not built yet'); });
