// @vitest-environment happy-dom
// V7 S-28 screen: tick skills for one child; home ideas appear only for ticked skills; ticks persist on the device.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SkillsChecklist } from '../../src/teachingpath/SkillsChecklist';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement; let store: Record<string, string>;
const kv = { getItem: async (k: string) => store[k] ?? null, setItem: async (k: string, v: string) => { store[k] = v; }, removeItem: async (k: string) => { delete store[k]; } };
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const mount = async () => { await act(async () => { root.render(<SkillsChecklist academy="a" student="s" name="Fictional Ria" subject="clay" kv={kv} onIdeas={() => {}} />); }); await tick(); };
beforeEach(() => { store = {}; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('SkillsChecklist', () => {
  it('SK-01 nothing ticked: no home ideas shown', async () => { await mount(); expect(host.textContent).toContain('Rolls a coil'); expect(host.textContent).toContain('Tick a skill to see ideas for home.'); });
  it('SK-02 ticking a skill shows only its idea and saves on the device; unticking removes it', async () => {
    await mount(); await act(async () => { q('Rolls a coil')!.click(); }); await tick();
    expect(host.textContent).toMatch(/Roll playdough snakes/); expect(host.textContent).not.toMatch(/Pinch a small bowl/); expect(Object.values(store)[0]).toContain('Rolls a coil');
    await act(async () => { q('Rolls a coil')!.click(); }); await tick(); expect(host.textContent).not.toMatch(/Roll playdough snakes/);
  });
  it('SK-03 ticks come back after a reload', async () => { await mount(); await act(async () => { q('Pinches a pot')!.click(); }); await tick(); await act(async () => { root.unmount(); }); root = createRoot(host); await mount(); expect(host.textContent).toMatch(/Pinch a small bowl/); });
  it('SK-04 an unreadable store shows an error and does not overwrite', async () => {
    store = {}; const bad = { ...kv, getItem: async () => { throw new Error('x'); } };
    await act(async () => { root.render(<SkillsChecklist academy="a" student="s" name="Fictional Ria" subject="clay" kv={bad} onIdeas={() => {}} />); }); await tick();
    expect(host.textContent).toContain('could not be read'); expect(q('Rolls a coil')).toBeNull();
  });
});
