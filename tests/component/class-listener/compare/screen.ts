// What a person can see and press. Everything is found by its role and its name, as a screen reader finds it.
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { expect } from 'vitest';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | null = null, host: HTMLElement;
export const close = async () => { const old = root; root = null; if (old) await act(async () => { old.unmount(); }); };
/** Lets timers of a few milliseconds and everything that waits on them run. */
export const settle = async (ms = 60) => { await act(async () => { await new Promise(ok => { setTimeout(ok, ms); }); }); };
export const until = async (what: string, is: () => boolean) => { for (let i = 0; i < 100 && !is(); i++) await settle(20); expect(is(), `${what} in: ${text().slice(0, 1500)}`).toBe(true); };
export const show = async (it: ReactNode) => { if (!root) { document.body.innerHTML = ''; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); } await act(async () => { root!.render(it); }); await settle(); };
export const text = () => host.textContent ?? '';
const nameOf = (e: Element) => e.getAttribute('aria-label') ?? e.textContent ?? '';
export const find = (role: string, name: string | RegExp, inside: Element = host) => [...inside.querySelectorAll<HTMLElement>(`[role="${role}"]`)].filter(e => (typeof name === 'string' ? nameOf(e) === name : name.test(nameOf(e))));
export const one = (role: string, name: string | RegExp, inside?: Element) => { const all = find(role, name, inside); expect(all, `${role} ${name} in: ${text().slice(0, 1500)}`).toHaveLength(1); return all[0]; };
export const press = async (role: string, name: string | RegExp, inside?: Element) => { const e = one(role, name, inside); await act(async () => { e.click(); }); await settle(); };
export const type = async (label: RegExp, value: string) => { const e = [...host.querySelectorAll<HTMLInputElement>('input,textarea')].find(x => label.test(x.getAttribute('aria-label') ?? ''))!; expect(e, String(label)).toBeTruthy(); await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(); };
export const off = (e: Element) => e.getAttribute('aria-disabled') === 'true';
