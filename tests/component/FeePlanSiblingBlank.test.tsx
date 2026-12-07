// @vitest-environment happy-dom
// QA-DEF-3302 (TEST_DATA D-46), PROVISIONAL decision by P28 (6 Dec 2026): a blank sibling discount is refused with a clear message, not read as 0. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FeePlanCard, SIBLING_BLANK } from '../../src/fees/FeePlanCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const LABEL = 'Sibling discount percent (second child onward, 0 to 50)';
async function type(v: string) { const e = host.querySelector(`[aria-label="${LABEL}"]`) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); }
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('FeePlanCard sibling discount blank (QA-DEF-3302)', () => {
  it('blank is refused with a clear message and no proposal is shown', async () => {
    await act(async () => { root.render(<FeePlanCard defaultOpen defaultAmount="1500" />); });
    expect(host.querySelector('[data-testid="fee-plan-result"]')).not.toBeNull();
    await type('');
    expect(host.querySelector('[data-testid="fee-plan-result"]')).toBeNull();
    expect(host.querySelector('[data-testid="fee-plan-error"]')?.textContent).toBe(SIBLING_BLANK);
    expect(SIBLING_BLANK).toBe('Enter a sibling discount from 0 to 50. Use 0 for no discount.');
  });
  it('0 and 10 still work', async () => {
    await act(async () => { root.render(<FeePlanCard defaultOpen defaultAmount="1500" />); });
    await type('0'); expect(host.textContent).toContain('First child: ₹1,500'); expect(host.textContent).not.toContain('Second child onward');
    await type('10'); expect(host.textContent).toContain('Second child onward: ₹1,350');
  });
});
