// @vitest-environment happy-dom
// Add students: a spelling that was typed and not saved is never dropped in silence (QA-DEF-13775). Fictional names only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { saved: [] as unknown[] }; });
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: async (name: string, a: any) => { if (name === 'v6_save_child_spelling') h.saved.push([a.was, a.written_in]); return { data: name === 'v6_child_spellings' ? { scripts: ['latin', 'devanagari'], said: [] } : null, error: null }; } } }));
import { useSpellingsOfNew } from '../../src/v6/names/Spelling';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, now: ReturnType<typeof useSpellingsOfNew>;
const Part = ({ names }: { names: string[] }) => { now = useSpellingsOfNew('a1', names); return <>{now.row}</>; };
const draw = async (names: string[]) => { await act(async () => { root.render(<Part names={names} />); }); await act(async () => { await vi.advanceTimersByTimeAsync(1000); }); };
const press = (words: string) => act(async () => { ([...host.querySelectorAll('[role=button]')].find(b => b.textContent === words) as HTMLElement).click(); });
const type = (text: string) => act(async () => { const f = host.querySelector('input')!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(f, text); f.dispatchEvent(new Event('input', { bubbles: true })); });
beforeEach(() => { vi.useFakeTimers(); h.saved = []; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); });
const kids = [{ id: 'k1', name: 'Nandni' }];

it('one that does not sound like the name, or has other letters, is told, and not saved', async () => {
  await draw(['Nandni']); await press('Another way'); for (const word of ['और', 'Nandini', 'न']) { await type(word); expect(now.unsaved).toEqual({ name: 'Nandni', word }); }
  await act(async () => { await now.save(kids); }); expect(h.saved).toEqual([]);
});
it('one that fits goes with the child, and nothing is told; so an empty field', async () => {
  await draw(['Nandni']); await press('Another way'); await type(' '); expect(now.unsaved).toBeNull(); await type('नन्दनी'); expect(now.unsaved).toBeNull(); await act(async () => { await now.save(kids); }); expect(h.saved).toEqual([['Nandni', 'नन्दनी']]);
});
it('also when another name was typed just before the button was pressed', async () => {
  await draw(['Nandni']); await press('Another way'); await type('नन्दनी'); await act(async () => { root.render(<Part names={['Nandni', 'Ved']} />); }); await act(async () => { await now.save([...kids, { id: 'k2', name: 'Ved' }]); }); expect(h.saved).toEqual([['Nandni', 'नन्दनी']]);
});
it('a name that was taken out of the list takes its spelling with it', async () => { await draw(['Nandni']); await press('Another way'); await type('और'); await act(async () => { root.render(<Part names={['Ved']} />); }); expect(now.unsaved).toBeNull(); });
it('skipped: nothing is told', async () => { await draw(['Nandni']); await press('Another way'); await type('और'); await press('Skip'); expect(now.unsaved).toBeNull(); });
