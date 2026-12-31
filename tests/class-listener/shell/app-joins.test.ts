// Class listener, track 1: App.tsx joins the parts of CONTRACT.md and runs while some are missing.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error react-native-web brings no types
vi.mock('react-native', async () => await import('react-native-web'));
vi.mock('react-native-safe-area-context', async () => await import('../../support/safeAreaStub'));
import App, { join, PARTS } from '../../../listener/App';

const nothing = Object.fromEntries(PARTS.map(p => [p, () => { throw new Error('no such file'); }])) as Record<(typeof PARTS)[number], () => never>;

describe('the shell', () => {
  it('SHELL-10 starts with no part at all and says which are missing', () => {
    const html = renderToStaticMarkup(createElement(App, { parts: join(nothing) }));
    expect(html).toContain('Coach Plus Preview');
    for (const p of PARTS) expect(html).toContain(p);
    expect(html).toContain('not in this build');
  });
  it('SHELL-11 hands every part to the screens as soon as they are there', () => {
    const recorder = {}, hearing = {}, gate = {}, summarise = () => {}, Compare = () => null, coachVoice = {}, phoneAi = {}; let got: Record<string, unknown> = {};
    const Screens = (p: Record<string, unknown>) => { got = p; return createElement('p', null, 'the screens'); };
    const all = { recorder: () => ({ recorder }), hearing: () => ({ hearing }), gate: () => ({ gate }), summarise: () => ({ summarise }), Compare: () => ({ Compare }), Screens: () => ({ Screens }), coachVoice: () => ({ coachVoice }), phoneAi: () => ({ phoneAi }) };
    expect(renderToStaticMarkup(createElement(App, { parts: join(all) }))).toContain('the screens');
    for (const [k, v] of Object.entries({ recorder, hearing, gate, summarise, Compare, coachVoice, phoneAi })) expect(got[k], k).toBe(v);
    expect(got.app).toMatch(/^\d+\.\d+\.\d+ \(\w+\)$/); // the version, for the report
  });
  it('SHELL-12 a missing part answers in plain words and never as if it had worked', async () => {
    const parts = join(nothing);
    await expect(parts.recorder.start('c1')).rejects.toThrow('recorder is not in this build');
    await expect(parts.hearing.live('c1', 'shruti', [], 'auto')).rejects.toThrow('hearing is not in this build');
    expect([parts.coachVoice, parts.phoneAi]).toEqual([undefined, undefined]); // the screens say "not built yet"
    expect(await parts.hearing.abilities()).toEqual([]); expect(await parts.recorder.classes()).toEqual([]); expect(await parts.recorder.recovered()).toEqual([]);
    expect(parts.recorder.onStatus(() => {})()).toBeUndefined();
    expect(await parts.gate.cloud()).toEqual({ ok: false, code: 'not-in-this-build' });
    expect(await parts.gate.signIn('a', 'b')).toEqual({ ok: false, code: 'not-in-this-build' });
    await expect(parts.summarise({} as never, {} as never, 'rules', parts.gate)).rejects.toThrow('summarise is not in this build');
  });
  it('SHELL-13 a part that is there but breaks while loading is shown with its own reason, not as missing', () => {
    const parts = join({ ...nothing, recorder: () => { throw new Error('Cannot find native module'); } });
    expect(parts.why.recorder).toBe('Cannot find native module');
    expect(renderToStaticMarkup(createElement(App, { parts }))).toContain('Cannot find native module');
  });
});
