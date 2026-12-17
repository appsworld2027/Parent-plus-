// @vitest-environment happy-dom
// W3.3 public FAQ chips (10.04 default chips, 10.06 answers from published facts, 10.07 missing → "Ask the coach").
// Compared with the V4+ prototype public page chips and route 'faq' ("Ask about classes"). Behind the personalisedSpace flag
// (default off). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CHIPS, NOT_PUBLISHED_TEXT, type FaqFacts, type FaqRoute } from '../../src/faq';
import { FaqChips } from '../../src/faq/ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const facts: FaqFacts = { published: true, coachName: 'Ananya', subjects: ['Drawing'], days: ['Mon', 'Wed'], times: ['4:00 PM'], feeNote: '₹1,500 a month' };

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const mount = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('FaqChips (public page, guest)', () => {
  it('renders nothing while the personalisedSpace flag is off (V4 unchanged)', () => {
    expect(renderToStaticMarkup(<FaqChips facts={facts} enabled={false} />)).toBe('');
  });
  it('QA #461: with no enabled prop it follows EXPO_PUBLIC_PERSONALISED_SPACE, default on; off or unexpected = off (kill switch)', () => {
    const old = process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
    try {
      for (const v of ['yes', 'OFF']) { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = v;
        expect([v, renderToStaticMarkup(<FaqChips facts={facts} />)]).toEqual([v, '']); }
      for (const v of [undefined, '']) { if (v === undefined) delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; else process.env.EXPO_PUBLIC_PERSONALISED_SPACE = v;
        expect(renderToStaticMarkup(<FaqChips facts={facts} />)).toContain('What are the fees?'); }
      process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
      expect(renderToStaticMarkup(<FaqChips facts={facts} />)).toContain('What are the fees?');
    } finally { if (old === undefined) delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; else process.env.EXPO_PUBLIC_PERSONALISED_SPACE = old; }
  });
  it('QA #461: the question box accepts at most 300 characters', async () => {
    await mount(<FaqChips facts={facts} enabled showQuestionBox />);
    expect(q('Your question')!.getAttribute('maxlength')).toBe('300');
  });
  it('shows the six default chips as 44 px buttons with aria-pressed set explicitly', async () => {
    await mount(<FaqChips facts={facts} enabled />);
    for (const c of DEFAULT_CHIPS) {
      const el = q(c.label)!;
      expect(el).not.toBeNull();
      expect(el.getAttribute('role')).toBe('button');
      expect(el.getAttribute('aria-pressed')).toBe('false');
      expect(getComputedStyle(el).minHeight).toBe('44px');
    }
  });
  it('a chip answers from the published facts and is marked pressed', async () => {
    await mount(<FaqChips facts={facts} enabled />);
    await press('What are the fees?');
    expect(q('What are the fees?')!.getAttribute('aria-pressed')).toBe('true');
    for (const label of ['Ask the coach', 'Express interest']) expect(q(label)).toBeNull();   // a filled answer needs no route button
    expect(q('When are the classes?')!.getAttribute('aria-pressed')).toBe('false');
    expect(host.textContent).toContain('Published fee: ₹1,500 a month.');
    expect(host.querySelector('[aria-live="polite"]')!.textContent).toContain('Published fee');
  });
  it('a missing fact offers "Ask the coach", which reports the askCoach route', async () => {
    const routes: FaqRoute[] = [];
    await mount(<FaqChips facts={facts} enabled onRoute={r => routes.push(r)} />);
    await press('What age group?');
    expect(host.textContent).toContain('Ananya hasn’t added an age group yet.');
    await press('Ask the coach');
    expect(routes).toEqual(['askCoach']);
  });
  it('"How do I join?" offers "Express interest" (in-app request, never a contact detail)', async () => {
    const routes: FaqRoute[] = [];
    await mount(<FaqChips facts={facts} enabled onRoute={r => routes.push(r)} />);
    await press('How do I join?');
    await press('Express interest');
    expect(routes).toEqual(['expressInterest']);
  });
  it('the question box matches free text (Hinglish) and ignores an empty question', async () => {
    await mount(<FaqChips facts={facts} enabled showQuestionBox />);
    await press('Ask');
    expect(host.querySelector('[aria-live="polite"]')).toBeNull();
    await typeInto('Your question', 'Class kab hai?');
    await press('Ask');
    expect(host.textContent).toContain('Days: Mon, Wed. Times: 4:00 PM.');
  });
  it('an unpublished page shows only the not-published line (no chips)', async () => {
    await mount(<FaqChips facts={{ ...facts, published: false }} enabled />);
    expect(host.textContent).toContain(NOT_PUBLISHED_TEXT);
    expect(q('What are the fees?')).toBeNull();
  });
});
