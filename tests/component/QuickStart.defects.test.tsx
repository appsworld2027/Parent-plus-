// @vitest-environment happy-dom
// QA-DEF-2401 (second tab refused with the duplicate copy, nothing else saved), QA-DEF-2415 (same-first-name warning
// is visible while typing and survives Create), QA-DEF-2512 (accessible names start with the visible labels). Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
let n = 0;
vi.mock('expo-crypto', () => ({ randomUUID: () => `id-${++n}` }));
import { QuickStart } from '../../src/quickstart/QuickStart';
import { pendingStore, type Deps } from '../../src/quickstart/plan';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement; let calls: string[]; let ready: string[];
const dupError = () => Object.assign(new Error('An active batch with this name already exists'), { code: '23505' });
function deps(batchFails?: () => unknown): Deps {
  return {
    saveBatch: async id => { calls.push(`batch:${id}`); if (batchFails) throw batchFails(); },
    saveChild: async id => { calls.push(`child:${id}`); },
    saveClass: async id => { calls.push(`class:${id}`); },
  };
}
const field = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement | HTMLTextAreaElement;
async function type(label: string, value: string) {
  const el = field(label); const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => { Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); });
}
const create = async () => { await act(async () => { (host.querySelector('[aria-label="Create my class"]') as HTMLElement).click(); }); for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const TIME = 'Start time today (24-hour)'; const NAMES = 'First names, one per line';
async function mount(d: Deps) { await act(async () => { root.render(<QuickStart deps={d} storeKey="academy-1" onReady={id => ready.push(id)} />); }); }

beforeEach(() => { calls = []; ready = []; n = 0; pendingStore.clear('academy-1'); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('QuickStart defects', () => {
  it('QA-DEF-2512 each input accessible name equals its visible label', async () => {
    await mount(deps());
    for (const label of ['Class name', TIME, NAMES]) { expect(host.textContent).toContain(label); expect(field(label)).not.toBeNull(); }
  });
  it('QA-DEF-2415 the same-first-name warning shows while typing, before Create', async () => {
    await mount(deps());
    await type(NAMES, 'Ria\nAarav\nria');
    expect(host.textContent).toContain('Two children are called "Ria"');
    await type(NAMES, 'Ria\nAarav');
    expect(host.textContent).not.toContain('Two children are called');
  });
  it('QA-DEF-2401 a duplicate class name refused by the server stops quick start with the duplicate copy', async () => {
    await mount(deps(dupError));
    await type('Class name', 'Clay Twins'); await type(TIME, '17:00'); await type(NAMES, 'Ria\nAarav');
    await create();
    expect(host.textContent).toContain('A class with this name already exists.');
    expect(host.textContent).not.toContain('tap again to continue');
    expect(calls.filter(c => !c.startsWith('batch:'))).toEqual([]);
    expect(ready).toEqual([]);
  });
  it('other batch failures keep the retry copy', async () => {
    await mount(deps(() => new Error('network')));
    await type('Class name', 'Clay Twins'); await type(TIME, '17:00'); await type(NAMES, 'Ria');
    await create();
    expect(host.textContent).toContain('The class could not be created. Nothing is lost; tap again to continue.');
  });
});
