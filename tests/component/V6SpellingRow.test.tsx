// @vitest-environment happy-dom
// "How do you write Riya in your language?": the suggestion with one tap, the coach's own spelling, or neither. Fictional names only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpellingRow } from '../../src/v6/names/Spelling';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement; const answer = vi.fn();
const press = (words: string) => act(async () => { ([...host.querySelectorAll('[role=button]')].find(b => b.textContent === words) as HTMLElement).click(); });
const show = (suggestion: string) => act(async () => { root.render(<SpellingRow name="Riya" script="devanagari" suggestion={suggestion} onAnswer={answer} />); });
beforeEach(() => { answer.mockReset().mockResolvedValue(undefined); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

it('one tap takes the suggestion', async () => { await show('रिया'); expect(host.textContent).toContain('How do you write Riya in your language?'); await press('रिया'); expect(answer.mock.calls).toEqual([['रिया']]); });
it('"Another way" starts from the suggestion; without one the coach writes it', async () => {
  await show('रिया'); await press('Another way'); expect((host.querySelector('input') as HTMLInputElement).value).toBe('रिया');
  await act(async () => { root.unmount(); }); root = createRoot(host); await show(''); await press('Write it'); expect((host.querySelector('input') as HTMLInputElement).value).toBe('');
});
it('"Skip" says so, and an answer that is not saved can be given again', async () => { await show('रिया'); answer.mockRejectedValueOnce(new Error('x')); await press('Skip'); expect(host.textContent).toContain('That could not be saved. Try again.'); await press('Skip'); expect(answer.mock.calls).toEqual([[null], [null]]); expect(host.textContent).not.toContain('could not be saved'); });
