// @vitest-environment happy-dom
// W4 lane L11 (P139): the family side of the Feedback studio, coach view only. Requirements 14.05 home practice
// suggestion, 14.06 weekly parent communication plan, 14.08 parent experience preview (coach-side preview; the real
// parent screen reads approved in-app items per child). Compared with the V4+ prototype route 'feedback' cards ("This
// week's family updates (suggestions)", "Home practice (optional)") and the V4 "what this parent sees" view.
// Privacy (A8): one child's content never reaches another child's parent; nothing unapproved; no WhatsApp; group text is
// checked with the coach-page child-name validator (src/coachpage validatePage) before a parent could see it.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { addActivityToPlan, buildPlan, type MonthRoadmap } from '../../src/teaching';
import { NOT_CONNECTED, PREVIEW_LABEL, type PreviewItem } from '../../src/learning';
import { GROUP_HELD, groupTextError, homePracticeView, safeParentPreview, weeklyPlanView } from '../../src/learning/ui';
import { WeeklyPlanCard } from '../../src/learning/WeeklyPlanCard';
import { HomePracticeCard } from '../../src/learning/HomePracticeCard';
import { ParentPreviewCard } from '../../src/learning/ParentPreviewCard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing'); const gym = getPack('gymnastics');
const idea = drawing.activities.find(a => !a.equipment.length) ?? drawing.activities[0];
const plan = addActivityToPlan(buildPlan({ pack: drawing, minutes: 45, ageBand: '6-8' }), idea, drawing);
const ria = { id: 's-ria', name: 'Ria Sharma' }, kabir = { id: 's-kabir', name: 'Kabir Mehta' }, meera = { id: 's-meera', name: 'Meera Iyer' };
const kids = [ria, kabir, meera]; const names = kids.map(k => k.name);
const ON = { env: 'on' }, OFF = { env: 'off' };
const week = (theme: string): MonthRoadmap => ({ batchId: 'b1', pack: 'drawing', variantId: 'v', curriculumVersion: 1, title: 'Month',
  weeks: [{ theme, templateIds: [], sessions: [{ sessionId: 's1', date: '2026-12-16', time: '16:00', label: 'Wed', minutes: 45, templateId: 't' }] }] });
const item = (over: Partial<PreviewItem>): PreviewItem => ({ childId: 's-ria', kind: 'feedback', channel: 'in_app', approved: true, text: 'Drew a calm spiral.', ...over });

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
const text = () => host.textContent ?? '';
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('groupTextError (coach-page child-name validator on group text)', () => {
  it('a group text naming any child (full or first name, any case) is held', () => {
    expect(groupTextError('What we explored: spirals with Ria', names)).not.toBeNull();
    expect(groupTextError('What we explored: MEERA\'s favourite shapes', names)).not.toBeNull();
    expect(groupTextError('Kabir Mehta led the warm-up', names)).not.toBeNull();
  });
  it('neutral group text passes, including very short and very long text', () => {
    expect(groupTextError('Welcome note for new families', names)).toBeNull();
    expect(groupTextError('Shapes', names)).toBeNull();
    expect(groupTextError('We explored calm lines. '.repeat(60), names)).toBeNull();
  });
  it('a name at the end of a long text is still found (no blind spot after the first window)', () => {
    expect(groupTextError(`${'We explored calm lines. '.repeat(60)}Thanks Ria`, names)).not.toBeNull();
  });
  it('names with an apostrophe or hyphen are still found (speed pre-filter never skips a matching name)', () => {
    expect(groupTextError('Well done D\'Souza today', ['Anya D\'Souza'])).not.toBeNull();
    expect(groupTextError('Thanks Mary-Jo', ['Mary-Jo Lee'])).not.toBeNull();
    expect(groupTextError('Thanks to everyone', ['Mary-Jo Lee', 'Anya D\'Souza'])).toBeNull();
  });
  it('uses the shared public-text validator (#450): look-alike letters, accents and spacing tricks still find the name', () => {
    expect(groupTextError('Thanks Rіa for the colours', names)).not.toBeNull();   // Cyrillic і
    expect(groupTextError('Thanks Rïa for the colours', names)).not.toBeNull();       // accent
    expect(groupTextError('Thanks K a b i r for the colours', names)).not.toBeNull(); // spaced letters
    expect(groupTextError('Thanks Riya and Kabira', names)).toBeNull();               // other words are not names
  });
  it('uses the shared public-text validator (#450): demand claims are held too', () => {
    expect(groupTextError('Only 2 seats left, book now!', names)).not.toBeNull();
  });
  it('contact details in group text are held too (fail closed)', () => {
    expect(groupTextError('Call 98765 43210 for the class', names)).not.toBeNull();
  });
});

describe('weeklyPlanView (14.06)', () => {
  it('Mon welcome, Wed what we explored (roadmap theme), Fri one observation per child — drafts in the app', () => {
    const v = weeklyPlanView({ weekStart: '2026-12-14', pack: drawing, roadmap: week('Spirals and loops'), newFamilies: true, hasChildren: true, roster: names }, names);
    expect(v.ok && v.items.map(i => `${i.day}: ${i.text}`)).toEqual(['Mon: Welcome note for new families', 'Wed: What we explored: Spirals and loops', 'Fri: One observation per child']);
    expect(v.ok && v.items.every(i => i.status === 'draft' && i.channel === 'in_app' && i.approvalPerChild)).toBe(true);
  });
  it('privacy: a theme that names a child is held back and counted, never shown as a suggestion', () => {
    const v = weeklyPlanView({ weekStart: '2026-12-14', pack: drawing, roadmap: week('Ria\'s spirals'), newFamilies: false, hasChildren: true, roster: [] }, names); // engine without a roster: the view check is the second line of defence
    expect(v.ok && v.items.some(i => /Ria/.test(i.text))).toBe(false);
    expect(v.ok && v.held).toBe(1);
  });
  it('P148 (provisional): with the academy roster in the engine, a theme naming any child is replaced by the pack theme', () => {
    const v = weeklyPlanView({ weekStart: '2026-12-14', pack: drawing, roadmap: week('Ria\'s spirals'), newFamilies: false, hasChildren: true, roster: names }, names);
    expect(v.ok && v.items.map(i => i.text)).toEqual(['What we explored: creativity', 'One observation per child']);
    // P139: the coach is told the roadmap theme was held (coach view only; the held text is never shown) — P148 to confirm.
    expect(v.ok && v.held).toBe(1);
  });
  it('a date that is not a Monday gives a message, not a crash', () => {
    expect(weeklyPlanView({ weekStart: '2026-12-15', pack: drawing, newFamilies: false, hasChildren: true, roster: names }, names)).toEqual({ ok: false, message: 'Choose the Monday of the week.' });
  });
});

describe('homePracticeView and safeParentPreview (14.05, 14.08)', () => {
  it('14.05: the plan\'s Try This idea becomes an unapproved, in-app draft for one child', () => {
    const v = homePracticeView(plan, drawing, ria);
    expect(v.text).toBe(`Optional home practice: ${idea.easier}`);
    expect(v.draft).toEqual({ childId: 's-ria', kind: 'homePractice', channel: 'in_app', approved: false, text: v.text });
  });
  it('14.05: movement packs explain why there is no home practice (no unsupervised exercise)', () => {
    const g = buildPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    expect(homePracticeView(g, gym, ria)).toEqual({ text: null, draft: null, reason: 'Home practice is not suggested for movement classes, because exercise at home would be unsupervised.' });
  });
  it('14.08: only this child\'s approved in-app items; drafts, other children, WhatsApp and empty text are left out', () => {
    const items = [item({}), item({ approved: false, text: 'draft' }), item({ childId: 's-kabir', text: 'Kabir item' }),
      item({ channel: 'whatsapp' as 'in_app', text: 'wa' }), item({ text: '  ' })];
    const p = safeParentPreview('s-ria', items, 'connected', kids);
    expect(p.connected && p.items.map(i => i.text)).toEqual(['Drew a calm spiral.']);
    expect(p.held).toBe(0);
  });
  it('privacy: a per-child item that names another child is held back; a group item naming any child is held back', () => {
    const items = [item({ text: 'Drew with Kabir' }), item({ kind: 'theme', text: 'What we explored: Ria\'s spirals' }), item({ kind: 'theme', text: 'What we explored: spirals' })];
    const p = safeParentPreview('s-ria', items, 'connected', kids);
    expect(p.connected && p.items.map(i => i.text)).toEqual(['What we explored: spirals']);
    expect(p.held).toBe(2);
  });
  it('P126 HIGH/MEDIUM: per-child items naming another child by a 2-letter part, plural, hidden character or accent are held', () => {
    const om = { id: 's-om', name: 'Om Rao' }; const all = [...kids, om];
    const items = ['Om helped today', 'Drew with Kabirs', 'Drew with Kab\u200bir', 'Drew with Kábir', 'Drew a calm spiral.'].map(text => item({ text }));
    const p = safeParentPreview('s-ria', items, 'connected', all);
    expect(p.connected && p.items.map(i => i.text)).toEqual(['Drew a calm spiral.']);
    expect(p.held).toBe(4);
  });
  it('P126 MEDIUM: group text with a plural, hidden character or accent in a name is held', () => {
    for (const t of ['What we explored: Kabirs spirals', 'What we explored: Kab\u200bir spirals', 'What we explored: Kábir spirals', 'Om led the warm-up'])
      expect(groupTextError(t, [...names, 'Om Rao']), t).not.toBeNull();
  });
  it('a name part shared with another child does not hold this child\'s own item (Ria Sharma, Ria Kapoor)', () => {
    const p = safeParentPreview('s-ria', [item({ text: 'Ria drew a calm spiral.' }), item({ text: 'Drew with Kapoor' })], 'connected', [ria, { id: 's-riak', name: 'Ria Kapoor' }]);
    expect(p.connected && p.items.map(i => i.text)).toEqual(['Ria drew a calm spiral.']);
  });
  it('not connected → nothing, with the V4 message', () => {
    const p = safeParentPreview('s-ria', [item({})], 'invited', kids);
    expect(p.connected).toBe(false);
    expect(p.items).toEqual([]);
  });
});

describe('WeeklyPlanCard (14.06)', () => {
  const input = { weekStart: '2026-12-14', pack: drawing, roadmap: week('Spirals and loops'), newFamilies: true, hasChildren: true, roster: names };
  it('renders nothing while the flag is off', async () => {
    await render(<WeeklyPlanCard flag={OFF} input={input} childNames={names} />);
    expect(text()).toBe('');
  });
  it('prototype card: title, suggestions-only note, three days; no send button, no WhatsApp', async () => {
    await render(<WeeklyPlanCard flag={ON} input={input} childNames={names} />);
    expect(text()).toContain('This week’s family updates (suggestions)');
    expect(text()).toContain('Suggestions only. Each update is approved per child and sent in the app.');
    for (const l of ['Mon: Welcome note for new families', 'Wed: What we explored: Spirals and loops', 'Fri: One observation per child']) expect(text()).toContain(l);
    expect(host.querySelector('[role="button"]')).toBeNull();
    expect(text()).not.toMatch(/WhatsApp/i);
  });
  it('held theme shows the held message', async () => {
    await render(<WeeklyPlanCard flag={ON} input={{ ...input, roadmap: week('Kabir leads spirals'), roster: [] }} /* engine without a roster: the card's check holds it */ childNames={names} />);
    expect(text()).toContain(GROUP_HELD);
    expect(text()).not.toContain('Kabir');
  });
  it('empty: no children → asks to add a student first', async () => {
    await render(<WeeklyPlanCard flag={ON} input={{ ...input, hasChildren: false, roster: names }} childNames={[]} />);
    expect(text()).toContain('Add a student first. Family updates are planned per child.');
  });
  it('error: not a Monday → the message as an alert', async () => {
    await render(<WeeklyPlanCard flag={ON} input={{ ...input, weekStart: '2026-12-15' }} childNames={names} />);
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Choose the Monday of the week.');
  });
});

describe('HomePracticeCard (14.05)', () => {
  it('renders nothing while the flag is off', async () => {
    await render(<HomePracticeCard flag={OFF} plan={plan} pack={drawing} student={ria} onSaveDraft={async () => {}} />);
    expect(text()).toBe('');
  });
  it('shows the suggestion, says in the app only after approval, and saves an unapproved draft for that child only', async () => {
    const saved: PreviewItem[] = [];
    await render(<HomePracticeCard flag={ON} plan={plan} pack={drawing} student={ria} onSaveDraft={async d => { saved.push(d); }} />);
    expect(text()).toContain('Home practice (optional)');
    expect(text()).toContain(idea.easier);
    expect(text()).toContain('Sent in the app only, after you approve it.');
    await press('Save home practice draft for Ria Sharma');
    expect(saved).toEqual([{ childId: 's-ria', kind: 'homePractice', channel: 'in_app', approved: false, text: `Optional home practice: ${idea.easier}` }]);
    expect(text()).toContain('Saved as a draft for Ria Sharma.');
  });
  it('save failure → alert, try again', async () => {
    let n = 0;
    await render(<HomePracticeCard flag={ON} plan={plan} pack={drawing} student={ria} onSaveDraft={async () => { if (n++ === 0) throw new Error('x'); }} />);
    await press('Save home practice draft for Ria Sharma');
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Could not save the draft. Check your connection and try again.');
    await press('Save home practice draft for Ria Sharma');
    expect(text()).toContain('Saved as a draft for Ria Sharma.');
  });
  it('movement pack: reason shown, no save button', async () => {
    const g = buildPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: ['open floor space', 'mats'] });
    await render(<HomePracticeCard flag={ON} plan={g} pack={gym} student={ria} onSaveDraft={async () => {}} />);
    expect(text()).toContain('Home practice is not suggested for movement classes');
    expect(host.querySelector('[role="button"]')).toBeNull();
  });
});

describe('ParentPreviewCard (14.08, coach side)', () => {
  it('renders nothing while the flag is off', async () => {
    await render(<ParentPreviewCard flag={OFF} child={ria} items={[item({})]} status="connected" students={kids} />);
    expect(text()).toBe('');
  });
  it('labelled preview of this child\'s approved items only, with held count; no other child\'s text', async () => {
    const items = [item({}), item({ childId: 's-kabir', text: 'Kabir drew boats' }), item({ text: 'Painted with Meera' }), item({ approved: false, text: 'unapproved' })];
    await render(<ParentPreviewCard flag={ON} child={ria} items={items} status="connected" students={kids} />);
    expect(text()).toContain(PREVIEW_LABEL);
    expect(text()).toContain('Drew a calm spiral.');
    expect(text()).not.toMatch(/Kabir|Meera|unapproved/);
    expect(text()).toContain('1 item held back because it seems to name another child.');
  });
  it('empty: connected with nothing approved', async () => {
    await render(<ParentPreviewCard flag={ON} child={ria} items={[]} status="connected" students={kids} />);
    expect(text()).toContain('Nothing approved for Ria Sharma yet.');
  });
  it('not connected: the V4 message and nothing else', async () => {
    await render(<ParentPreviewCard flag={ON} child={ria} items={[item({})]} status="requested" students={kids} />);
    expect(text()).toContain(NOT_CONNECTED);
    expect(text()).not.toContain('Drew a calm spiral.');
  });
  it('large data: 500 items for many children render only this child\'s approved ones', async () => {
    const many = Array.from({ length: 500 }, (_, i) => item({ childId: i % 5 ? `s-${i}` : 's-ria', text: `Note ${i}`, approved: i % 10 !== 5 }));
    await render(<ParentPreviewCard flag={ON} child={ria} items={many} status="connected" students={kids} />);
    expect(host.querySelectorAll('[data-preview-item]').length).toBe(50);
  });
});
