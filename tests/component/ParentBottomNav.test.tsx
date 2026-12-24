// @vitest-environment happy-dom
// Batch B (P108): Parent bottom nav. Fictional data only.
// QA-DEF-503: the tablist holds only the four tabs; the capture button "Log a family moment" is outside it,
//   yet sits between Week and Together in DOM and keyboard focus order.
// QA-DEF-2209: at 200% zoom (195 CSS px) labels cannot fit beside the capture ring, so the tabs show icons only
//   (full accessible names kept); at phone width the full labels show with no ellipsis or clipping.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ParentBottomNav, compactParentNav, labelsFit } from '../../src/parent/ParentBottomNav';
import { Text } from '../../src/ui/Typography';
const CLIP = /r-textOverflow|r-overflow-hidden|-webkit-line-clamp|r-whiteSpace/;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const TABS = ['Parent Home', 'Parent Week', 'Parent Together', 'Parent Explore'];
const render = async (width: number, extra: Partial<React.ComponentProps<typeof ParentBottomNav>> = {}) => {
  await act(async () => { root.render(<ParentBottomNav tab="Home" onTab={() => {}} onCapture={() => {}} width={width} {...extra} />); });
};
/** Elements in DOM (= tab) order that can take keyboard focus. */
const focusables = () => Array.from(host.querySelectorAll<HTMLElement>('[tabindex="0"], button, [role=tab], [role=button]'))
  .filter((el, i, all) => all.indexOf(el) === i && el.getAttribute('tabindex') !== '-1');
/** The tablist's tabs as the accessibility tree sees them: DOM descendants plus aria-owns. */
const ownedTabs = (list: Element) => {
  const owned = (list.getAttribute('aria-owns') ?? '').split(/\s+/).filter(Boolean).map(id => document.getElementById(id));
  expect(owned.every(Boolean)).toBe(true);
  return [...Array.from(list.children), ...(owned as Element[])];
};

describe('Parent bottom nav structure (QA-DEF-503)', () => {
  it('exactly one tablist; it owns only the four tabs, never the capture button', async () => {
    await render(390);
    const lists = host.querySelectorAll('[role=tablist]');
    expect(lists.length).toBe(1);
    const kids = ownedTabs(lists[0]);
    expect(kids.map(k => k.getAttribute('role'))).toEqual(['tab', 'tab', 'tab', 'tab']);
    expect(kids.map(k => k.getAttribute('aria-label'))).toEqual(TABS);
    const capture = host.querySelector('[aria-label="Log a family moment"]')!;
    expect(capture).not.toBeNull();
    expect(lists[0].contains(capture)).toBe(false);
    expect(kids).not.toContain(capture);
  });
  it('focus order is Home, Week, Log a family moment, Together, Explore', async () => {
    await render(390);
    expect(focusables().map(el => el.getAttribute('aria-label'))).toEqual(['Parent Home', 'Parent Week', 'Log a family moment', 'Parent Together', 'Parent Explore']);
  });
  it('the selected tab is marked; tapping a tab and the capture button call back', async () => {
    const onTab = vi.fn(), onCapture = vi.fn();
    await render(390, { tab: 'Week', onTab, onCapture });
    expect(host.querySelector('[aria-label="Parent Week"]')!.getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('[aria-label="Parent Home"]')!.getAttribute('aria-selected')).toBe('false');
    await act(async () => { (host.querySelector('[aria-label="Parent Explore"]') as HTMLElement).click(); });
    expect(onTab).toHaveBeenCalledWith('Explore');
    await act(async () => { (host.querySelector('[aria-label="Log a family moment"]') as HTMLElement).click(); });
    expect(onCapture).toHaveBeenCalledTimes(1);
  });
  it('capture is disabled without a child; tabs are disabled while busy', async () => {
    const onCapture = vi.fn();
    await render(390, { captureDisabled: true, onCapture });
    const capture = host.querySelector('[aria-label="Log a family moment"]') as HTMLElement;
    expect(capture.getAttribute('aria-disabled')).toBe('true');
    await act(async () => { capture.click(); });
    expect(onCapture).not.toHaveBeenCalled();
    await render(390, { busy: true });
    expect(host.querySelector('[aria-label="Parent Week"]')!.getAttribute('aria-disabled')).toBe('true');
  });
});

describe('Parent bottom nav at 200% zoom (QA-DEF-2209)', () => {
  it('at 195 px every tab shows its icon only, keeps its full name, and no label text is rendered', async () => {
    await render(195);
    const tabs = Array.from(host.querySelectorAll('[role=tab]'));
    expect(tabs.map(t => t.getAttribute('aria-label'))).toEqual(TABS);
    for (const t of tabs) expect((t.textContent ?? '').trim()).toBe('');
    expect(host.querySelector('svg')).not.toBeNull(); // icons still drawn
  });
  it('at 195 px the capture button narrows (50 px, ring scaled 0.6) so four icon tabs fit beside it; at 390 px it is 70 px', async () => {
    const capture = () => host.querySelector('[aria-label="Log a family moment"]') as HTMLElement;
    await render(195);
    expect(getComputedStyle(capture()).width).toBe('50px');
    expect(getComputedStyle(capture().firstElementChild as HTMLElement).transform).toContain('scale(0.6)');
    await render(390);
    expect(getComputedStyle(capture()).width).toBe('70px');
    expect(getComputedStyle(capture().firstElementChild as HTMLElement).transform).not.toContain('scale');
  });
  it('at phone width the four labels show in full, never clipped or truncated', () => {
    const html = renderToStaticMarkup(<ParentBottomNav tab="Home" onTab={() => {}} onCapture={() => {}} width={390} />);
    for (const label of ['Home', 'Week', 'Together', 'Explore']) expect(html).toContain(`>${label}<`);
    expect(html).not.toContain('…');
    // RN-web emits atomic classes for clipping styles: none may appear on the labels.
    expect(html).not.toMatch(CLIP);
  });
  it('the clipping check is not vacuous: a one-line label does emit those classes', () => {
    expect(renderToStaticMarkup(<Text numberOfLines={1}>Together</Text>)).toMatch(CLIP);
  });
  it('compactParentNav switches below 320 px (0 = unknown size: show labels)', () => {
    expect(compactParentNav(0)).toBe(false); expect(compactParentNav(195)).toBe(true); expect(compactParentNav(319)).toBe(true);
    expect(compactParentNav(300)).toBe(true); expect(compactParentNav(320)).toBe(false); expect(compactParentNav(390)).toBe(false);
  });
});
it('larger text: the words give way when the longest has no room, and not before (QA-DEF-13745)', () => {
  for (const [bar, longest, fits] of [[300, 52, true], [300, 60, false], [370, 52, true], [370, 104, false], [600, 104, true], [0, 104, true]] as const) expect(labelsFit(bar, longest), `${longest} in ${bar}`).toBe(fits);
});
