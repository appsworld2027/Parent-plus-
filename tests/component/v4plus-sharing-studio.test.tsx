// @vitest-environment happy-dom
// Lane L10 (W3.7): sharing studio (3.08 entry, 9.11 format selector, 9.12 message, 9.13 share controls, 16.10 entitlements).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SHARE_ERROR_COLOR, SharingStudio } from '../../src/sharing/ui';
import { contrastRatio } from '../../src/identity';
import { coachColors } from '../../src/ui/coachTheme';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const render = async (n: React.ReactElement) => { await act(async () => { root.render(n); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const snap = { published: true, url: 'https://coachplus.in/c/tok123', coachName: 'Fictional Ananya', subject: 'Drawing', version: 2 };
const on = { space: true };

describe('SharingStudio', () => {
  it('3.08 flag off: nothing renders (V4 unchanged)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await render(<SharingStudio prefs={{ space: false }} role="owner" snapshot={snap} learnerNames={[]} />);
    expect(text()).toBe('');
  });
  it('9.11 owner sees the seven formats as a selector and the page message by default', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} />);
    expect(text()).toContain('Made for you to share');
    for (const l of ['Page link', 'Visiting card', 'WhatsApp picture', 'Group icon', 'Brochure', 'QR code', 'WhatsApp Status']) expect(el(`Format: ${l}`), l).not.toBeNull();
    expect(el('Format: Page link')!.getAttribute('aria-checked')).toBe('true');
    expect(text()).toContain('Drawing classes with Fictional Ananya: details for parents are here: https://coachplus.in/c/tok123');
    expect(text()).toContain('No child names, no phone numbers. The link is your only contact.');
  });
  it('9.12 choosing a format and Hindi changes the message', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} />);
    await click('Format: QR code'); expect(text()).toContain('Scan to see my drawing classes: https://coachplus.in/c/tok123');
    expect(el('Format: QR code')!.getAttribute('aria-checked')).toBe('true');
    await click('Language: हिन्दी'); expect(text()).toContain('मेरी क्लास देखने के लिए स्कैन करें');
    expect(text()).toContain('The picture is in the images above: download it, then share it with this message.');
  });
  it('9.12 a learner name in public text blocks sharing and says why', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={{ ...snap, subject: 'Drawing with Riya' }} learnerNames={['Riya']} />);
    expect(text()).toContain('Remove learner names from your page before sharing.'); expect(el('Share message')).toBeNull();
  });
  it('9.13 share uses the share sheet; a failure shows Try again and Copy link', async () => {
    const shared: unknown[] = []; let fail = true;
    const caps = { share: async (p: unknown) => { if (fail) throw new Error('x'); shared.push(p); }, copy: async () => {} };
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} caps={caps} />);
    await click('Share message');
    expect(text()).toContain('Could not share. Try again or copy the link.'); expect(el('Try again')).not.toBeNull(); expect(el('Copy link')).not.toBeNull();
    await click('Copy link'); expect(text()).toContain('Link copied');
    fail = false; await click('Try again'); expect(shared).toHaveLength(1);
  });
  it('9.12 no separate WhatsApp link builder: WhatsApp is reached through the share sheet (V4 R-G2 allow-list)', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} />);
    expect(el('Send on WhatsApp')).toBeNull(); expect(host.innerHTML).not.toContain('wa.me');
    expect(text()).toContain('Share message opens your phone’s share sheet: choose WhatsApp or any app.');
  });
  it('9.13 unpublished page: share controls wait for publish', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={{ ...snap, published: false, url: null }} learnerNames={[]} />);
    expect(text()).toContain('Publish your page to get a link to share.'); expect(el('Share message')).toBeNull(); expect(el('Copy link')).toBeNull();
  });
  it('16.10 a staff coach sees the academy note, no sharing controls', async () => {
    await render(<SharingStudio prefs={on} role="coach" snapshot={snap} learnerNames={[]} />);
    expect(text()).toContain('Your academy manages the public page'); expect(el('Format: Page link')).toBeNull(); expect(el('Share message')).toBeNull();
  });
  it('accessibility: every control is a labelled button at least 44 px tall', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} />);
    const buttons = [...host.querySelectorAll('[role="button"],[role="radio"]')];
    expect(buttons.length).toBeGreaterThan(8);
    for (const b of buttons) { expect(b.getAttribute('aria-label')).toBeTruthy(); expect(parseFloat(getComputedStyle(b as HTMLElement).minHeight)).toBeGreaterThanOrEqual(44); }
  });
  // QA P145 on #462 (FIX FIRST 4): one choice among several is a radio group, not tabs (no tab panels here).
  it('Format and Language pickers are radio groups; the chosen option has aria-checked=true and the others false', async () => {
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} />);
    const groups = [...host.querySelectorAll('[role="radiogroup"]')];
    expect(groups.map(g => g.getAttribute('aria-label'))).toEqual(['Format', 'Language']);
    expect(host.querySelector('[role="tab"]')).toBeNull();
    expect(el('Format: Page link')!.getAttribute('role')).toBe('radio');
    expect(el('Format: Page link')!.getAttribute('aria-checked')).toBe('true');
    expect(el('Language: English')!.getAttribute('aria-checked')).toBe('true');
    await click('Language: हिन्दी');
    expect(el('Language: हिन्दी')!.getAttribute('aria-checked')).toBe('true');
    expect(el('Language: English')!.getAttribute('aria-checked')).toBe('false');
  });
  it('the error text colour has at least 4.5:1 contrast on the card surface', () => {
    expect(contrastRatio(SHARE_ERROR_COLOR, coachColors.surface)).toBeGreaterThanOrEqual(4.5);
  });
  it('P203 the studio chrome follows the coach language (Hindi), English by default; the share-sheet title is the invite line in the message language', async () => {
    const shared: { title: string }[] = [];
    const caps = { share: async (p: { title: string }) => { shared.push(p); }, copy: async () => {} };
    await render(<SharingStudio prefs={on} role="owner" snapshot={snap} learnerNames={[]} caps={caps} language="hi" />);
    for (const t of ['आपके साझा करने के लिए तैयार', 'प्रारूप', 'भाषा', 'किसी बच्चे का नाम या फ़ोन नंबर नहीं']) expect(text(), t).toContain(t);
    expect(el('प्रारूप: पेज लिंक')!.getAttribute('aria-checked')).toBe('true'); expect(el('संदेश साझा करें')).not.toBeNull();
    expect(text()).not.toContain('Made for you to share');
    await click('संदेश साझा करें'); expect(shared[0].title).toBe('See my classes and send an enquiry');   // message language is still English
    await click('भाषा: हिन्दी'); await click('संदेश साझा करें');
    expect(shared[1].title).toBe('मेरी कक्षाएँ देखें और पूछताछ भेजें');
    expect(text()).toContain('Fictional Ananya के साथ Drawing क्लास');
  });
});
