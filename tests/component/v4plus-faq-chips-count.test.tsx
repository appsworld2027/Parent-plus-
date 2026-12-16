// @vitest-environment happy-dom
// 10.14 (P163): a chip tap or a typed question reports only the matched intent (never the text) through onAsk. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { FaqChips } from '../../src/faq/ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const facts = { published: true, activity: 'Clay modelling', about: 'x', age_group: '4 to 7', area: 'Fictional Area', price_note: '', timings: [], programmes: [] } as never;
const by = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('FaqChips onAsk', () => {
  it('a chip tap reports its intent', async () => {
    const onAsk = vi.fn(); await act(async () => { root.render(<FaqChips enabled facts={facts} onAsk={onAsk} />); });
    await act(async () => { by('What are the fees?').click(); }); expect(onAsk).toHaveBeenCalledWith('fees');
  });
  it('a typed question reports the matched intent or null, never the text', async () => {
    const onAsk = vi.fn(); await act(async () => { root.render(<FaqChips enabled showQuestionBox facts={facts} onAsk={onAsk} />); });
    const input = by('Your question') as HTMLInputElement;
    await act(async () => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; set.call(input, 'Is Fictional Kid welcome? 9876543210'); input.dispatchEvent(new Event('input', { bubbles: true })); });
    await act(async () => { by('Ask').click(); });
    expect(onAsk).toHaveBeenCalledTimes(1); expect(JSON.stringify(onAsk.mock.calls)).not.toMatch(/Fictional Kid|9876/);
  });
  it('works without onAsk (no throw)', async () => {
    await act(async () => { root.render(<FaqChips enabled facts={facts} />); }); await act(async () => { by('What are the fees?').click(); });
  });
});
