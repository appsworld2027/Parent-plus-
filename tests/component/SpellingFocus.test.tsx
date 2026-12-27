// @vitest-environment happy-dom
// QA-DEF-15019: after an answer in the names sheet the focus stands beside the answer, as soon as the sheet has gone and not at a fixed time. The slow phone needs a real browser: testing/v6/leaving.spec.ts. Fictional names only.
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpellingOfChild } from '../../src/v6/names/Spelling';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const kid = { id: 'k1', name: 'Kabir' };
function Part() { const [said, setSaid] = useState([{ student: 'k1', script: 'devanagari', written: 'कबीर' as string | null }]); return <SpellingOfChild child={kid} spelt={{ s: { scripts: ['latin', 'devanagari'], said }, say: async (a: any) => setSaid(all => (a.written ? all.map(x => ({ ...x, written: a.written })) : [])) } as never} />; }
const button = (words: string | RegExp) => [...document.querySelectorAll('[role=button]')].find(b => (typeof words === 'string' ? b.textContent === words : words.test(b.textContent!))) as HTMLElement;
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const sheet = () => document.querySelector('[data-testid=v6-sheet]');
const beside = () => !!document.activeElement?.closest('[data-testid=v6-spelling]');
/** The browser says when the sheet has moved out; nothing else takes it away. */
const closed = () => act(async () => { let el = sheet() as HTMLElement | null; while (el) { el.dispatchEvent(new Event('animationend', { bubbles: true })); if (!sheet()) break; el = el.parentElement; } });
beforeEach(async () => { vi.useFakeTimers(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); await act(async () => { root.render(<Part />); }); const open = button(/^In your language/); open.focus(); await act(async () => { open.click(); }); await wait(500); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); });

it('closed at once: beside the answer too', async () => { const away = button('Take it away'); away.focus(); await act(async () => { away.click(); }); await closed(); await wait(0); expect(sheet()).toBeNull(); expect(beside()).toBe(true); });
