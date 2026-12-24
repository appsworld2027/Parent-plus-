// @vitest-environment happy-dom
// W4 lane L11 (P139): the coach's Feedback studio (requirements 14.02 quick chips, 14.03 session prompts, 15.03 preconfigured
// workspace, 14.04 assistant inside the coach's draft) and the progress report preview (14.07). Compared with the V4+
// prototype route 'feedback' ("Make progress visible.", For, Feedback draft, chips, "Prepare from my note", "Review
// before sharing"). Behind the personalisedSpace flag (default off). Privacy (A8): a draft is per child, saved through the
// existing V4 observation draft path (status 'draft'), never sent from here. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildPlan } from '../../src/teaching';
import { FeedbackStudio } from '../../src/observations/FeedbackStudio';
import { ReportPreviewStudio } from '../../src/observations/ReportPreviewStudio';
import { NAMES_OTHER_CHILD, NO_WORDS, prepareFeedback, toObservationDraft } from '../../src/observations/ui';
import type { ObservationDraft } from '../../src/observations/model';
import { contrastRatio } from '../../src/identity/theme';
import { coachColors } from '../../src/ui/coachTheme';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing'); const phonetics = getPack('phonetics');
const plan = buildPlan({ pack: drawing, minutes: 45, ageBand: '6-8' }); // observe: line control, use of shapes, confidence
const ria = { id: 's-ria', name: 'Ria Sharma' }, kabir = { id: 's-kabir', name: 'Kabir Mehta' };
const ON = { env: 'on' }, OFF = { env: 'off' };

let host: HTMLDivElement, root: Root;
const tick = () => act(async () => { await new Promise(r => setTimeout(r, 0)); });
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; if (!el) throw new Error(`No field "${label}"`); await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const text = () => host.textContent ?? '';
let ids = 0;
function studio(over: Partial<React.ComponentProps<typeof FeedbackStudio>> = {}) {
  const saved: ObservationDraft[] = [];
  const props: React.ComponentProps<typeof FeedbackStudio> = { flag: ON, pack: drawing, approvedPlan: plan, students: [ria, kabir], batchId: 'b-4pm', sessionId: 'sess-14',
    makeId: () => `obs-${++ids}`, onSaveDraft: async d => { saved.push(d); }, ...over };
  return { props, saved, mount: async () => { await act(async () => { root.render(<FeedbackStudio {...props} />); }); await tick(); } };
}

beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('prepareFeedback and toObservationDraft (14.04, pure)', () => {
  const chips = ['line control', 'use of shapes', 'confidence'];
  it('14.04: keeps the coach\'s words, adds only the neutral areas line, and never adds a judgement or the child\'s name', () => {
    const r = prepareFeedback({ chips, chosen: ['line control'], words: 'drew a calm spiral today', student: ria, others: [kabir] });
    expect(r.canSave).toBe(true);
    expect(r.draft.note).toBe('Drew a calm spiral today.\nWe worked on: line control.');
    expect(r.draft.note).not.toMatch(/great|good|excellent|Ria/i);
    expect(r.draft.status).toBe('draft');
    expect(r.draft.requiresApproval).toBe(true);
  });
  it('14.04: a chosen area that is not one of today\'s chips is ignored (no invented area)', () => {
    expect(prepareFeedback({ chips, chosen: ['talent', 'confidence'], words: 'tried again', student: ria, others: [] }).draft.areas).toEqual(['confidence']);
  });
  it('no coach words → cannot save; nothing is written for the coach (chips alone are not feedback)', () => {
    for (const words of ['', '   ', '​', '...', '👍']) {
      const r = prepareFeedback({ chips, chosen: ['confidence'], words, student: ria, others: [] });
      expect(r.canSave).toBe(false);
      expect(r.message).toBe(NO_WORDS);
    }
  });
  it('privacy: a note that names another child cannot be saved for this child', () => {
    const r = prepareFeedback({ chips, chosen: [], words: 'shared colours with Kabir', student: ria, others: [kabir] });
    expect(r.canSave).toBe(false);
    expect(r.message).toBe(NAMES_OTHER_CHILD);
    expect(prepareFeedback({ chips, chosen: [], words: 'Ria shared colours', student: ria, others: [kabir] }).canSave).toBe(true);
  });
  it('P147 L3: two different children with the same name: the other one (filtered by id) does not block the note', () => {
    expect(prepareFeedback({ chips, chosen: [], words: 'Ria drew a calm spiral', student: ria, others: [ria, { id: 's-ria2', name: 'Ria Sharma' }] }).canSave).toBe(true);
  });
  it('P147 pin: the other child is filtered by id, not by name: a twin sharing name parts is still checked', () => {
    const twin = { id: 's-ria2', name: 'Ria Sharma Iyer' };
    // self (by id) is left out; the twin stays in the list, so its own part "Iyer" still blocks
    expect(prepareFeedback({ chips, chosen: [], words: 'Iyer helped today', student: ria, others: [ria, twin] }).canSave).toBe(false);
    expect(prepareFeedback({ chips, chosen: [], words: 'Ria Sharma drew today', student: ria, others: [ria, twin] }).canSave).toBe(true);
  });
  it('P126 HIGH/MEDIUM: another child named by a 2-letter part, a plural, a hidden character or an accent blocks the save', () => {
    const om = { id: 's-om', name: 'Om Rao' };
    for (const words of ['Om helped today', 'OM helped', 'Kabir Mehta helped', 'shared with Kabirs', 'shared with Kab\u200bir', 'shared with Kábir']) {
      const r = prepareFeedback({ chips, chosen: [], words, student: ria, others: [kabir, om] });
      expect(r.canSave, words).toBe(false);
      expect(r.message).toBe(NAMES_OTHER_CHILD);
    }
    // "Omar" was free until 24 Dec 2026. This earlier screen cannot ask the coach, so it counts as a name, as in the database (P125 on QA-DEF-13580, 05-DECISIONS.md section 18).
    expect(prepareFeedback({ chips, chosen: [], words: 'Ria helped Omar today', student: ria, others: [kabir, om] }).canSave).toBe(false); expect(prepareFeedback({ chips, chosen: [], words: 'Ria helped some more', student: ria, others: [kabir, om] }).canSave).toBe(true);
  });
  it('a name part this child shares with another child does not block their own note (Ria Sharma, Ria Kapoor)', () => {
    const riaK = { id: 's-riak', name: 'Ria Kapoor' };
    expect(prepareFeedback({ chips, chosen: [], words: 'Ria drew a calm spiral', student: ria, others: [riaK] }).canSave).toBe(true);
    expect(prepareFeedback({ chips, chosen: [], words: 'Ria drew with Kapoor', student: ria, others: [riaK] }).canSave).toBe(false);
    const tara = { id: 's-tara', name: 'Tara Sharma' };   // D-V4P-L11-08: shared surname
    expect(prepareFeedback({ chips, chosen: [], words: 'Sharma family practised at home', student: ria, others: [tara] }).canSave).toBe(true);
    expect(prepareFeedback({ chips, chosen: [], words: 'Tara helped today', student: ria, others: [tara] }).canSave).toBe(false);
  });
  it('the saved draft goes to the V4 observation path: one student, status draft, revision 0', () => {
    expect(toObservationDraft({ id: 'obs-1', batch: 'b-4pm', session: 'sess-14', studentId: 's-ria', note: 'Hello.' }))
      .toEqual({ id: 'obs-1', batch: 'b-4pm', session: 'sess-14', audience: 'student', recipients: ['s-ria'], note: 'Hello.', revision: 0, status: 'draft' });
  });
});

describe('FeedbackStudio (14.02, 14.03, 15.03, 14.04)', () => {
  it('renders nothing while the personalisedSpace flag is off (V4 unchanged)', async () => {
    await studio({ flag: OFF }).mount();
    expect(text()).toBe('');
    await studio({ flag: { env: 'maybe', prefs: null } }).mount();
    expect(text()).toBe('');
  });
  it('turns on per coach from prefs.space', async () => {
    await studio({ flag: { env: '', prefs: { space: true } } }).mount();
    expect(text()).toContain('Make progress visible.');
  });
  it('15.03 / prototype order: heading, For, prompts, Feedback draft, chips, Prepare from my note', async () => {
    await studio().mount();
    const t = text();
    const order = ['Feedback', 'Make progress visible.', 'For', 'Prompts for this class', 'Quick areas', 'Prepare from my note'].map(x => t.indexOf(x));
    expect(order.every(i => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(q('Feedback draft')).not.toBeNull();
    expect((q('Feedback draft') as HTMLTextAreaElement).placeholder).toBe('Write a helpful observation from this class.');
  });
  it('14.03: with an approved plan its areas come first and prompts name the plan; 14.02 without a plan, pack dimensions', async () => {
    await studio().mount();
    const chipLabels = [...host.querySelectorAll('[aria-label^="Area: "]')].map(e => e.getAttribute('aria-label'));
    expect(chipLabels.slice(0, 3)).toEqual(['Area: line control', 'Area: use of shapes', 'Area: confidence']);
    expect(text()).toContain('From your approved plan');
    expect(text()).toContain(`What did you notice about line control in "${plan.title}"?`);
    await studio({ approvedPlan: null, pack: phonetics }).mount();
    expect([...host.querySelectorAll('[aria-label^="Area: "]')].map(e => e.getAttribute('aria-label')))
      .toEqual(phonetics.observationDimensions.slice(0, 8).map(d => `Area: ${d}`));
    expect(text()).not.toContain('From your approved plan');
    expect(text()).toContain('today?');
  });
  it('chips toggle with aria-pressed; the first student is chosen with aria-pressed', async () => {
    await studio().mount();
    expect(q('Area: confidence')!.getAttribute('aria-pressed')).toBe('false');
    await press('Area: confidence');
    expect(q('Area: confidence')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('For Ria Sharma')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('For Kabir Mehta')!.getAttribute('aria-pressed')).toBe('false');
  });
  it('14.04: Prepare shows a draft that needs approval; Review before sharing saves it as a per-child V4 draft, never sent', async () => {
    const s = studio(); await s.mount();
    await press('Area: line control');
    await typeInto('Feedback draft', 'drew a calm spiral today');
    await press('Prepare from my note');
    expect(text()).toContain('DRAFT · NEEDS YOUR APPROVAL');
    expect(text()).toContain('Drew a calm spiral today.');
    expect(text()).toContain('We worked on: line control.');
    expect(text()).toContain('Only Ria Sharma\'s family sees this, in the app, after you approve it.');
    expect(host.querySelector('[aria-label*="Send"]')).toBeNull();
    expect(text()).not.toMatch(/WhatsApp/i);
    await press('Review before sharing: Ria Sharma');
    expect(s.saved).toEqual([{ id: 'obs-' + ids, batch: 'b-4pm', session: 'sess-14', audience: 'student', recipients: ['s-ria'],
      note: 'Drew a calm spiral today.\nWe worked on: line control.', revision: 0, status: 'draft' }]);
    expect(text()).toContain('Saved as a draft. Approve it in Review before it reaches Ria Sharma\'s family.');
  });
  it('privacy: switching the child after Prepare clears the draft, so one child\'s note is never saved for another', async () => {
    const s = studio(); await s.mount();
    await typeInto('Feedback draft', 'drew a calm spiral today');
    await press('Prepare from my note');
    await press('For Kabir Mehta');
    expect(text()).not.toContain('DRAFT · NEEDS YOUR APPROVAL');
    expect(q('Review before sharing: Kabir Mehta')).toBeNull();
    expect(q('Review before sharing: Ria Sharma')).toBeNull();
    expect(s.saved).toEqual([]);
  });
  it('editing the words after Prepare clears the draft (the saved text is always what was shown)', async () => {
    const s = studio(); await s.mount();
    await typeInto('Feedback draft', 'drew a spiral');
    await press('Prepare from my note');
    await typeInto('Feedback draft', 'drew a square');
    expect(q('Review before sharing: Ria Sharma')).toBeNull();
    expect(s.saved).toEqual([]);
  });
  it('a note naming another child shows the message and offers no save', async () => {
    await studio().mount();
    await typeInto('Feedback draft', 'shared colours with Kabir');
    await press('Prepare from my note');
    expect(text()).toContain(NAMES_OTHER_CHILD);
    expect(q('Review before sharing: Ria Sharma')).toBeNull();
  });
  it('no words: Prepare explains that nothing is written for the coach', async () => {
    await studio().mount();
    await press('Area: confidence');
    await press('Prepare from my note');
    expect(text()).toContain(NO_WORDS);
    expect(q('Review before sharing: Ria Sharma')).toBeNull();
  });
  it('P147 M2: toggling an area after Prepare clears the draft, so stale areas are never saved', async () => {
    const s = studio(); await s.mount();
    await press('Area: line control');
    await typeInto('Feedback draft', 'drew a calm spiral');
    await press('Prepare from my note');
    await press('Area: confidence');
    expect(q('Review before sharing: Ria Sharma')).toBeNull();
    await press('Prepare from my note');
    await press('Review before sharing: Ria Sharma');
    expect((s.saved[0] as ObservationDraft).note).toBe('Drew a calm spiral.\nWe worked on: line control, confidence.');
  });
  it('P147 L3: the note field is capped at 1,000 characters', async () => {
    await studio().mount();
    expect(q('Feedback draft')!.getAttribute('maxlength')).toBe('1000');
  });
  it('P147 L3: a draft prepared for one child is never offered for another, even with the same name (guard by id)', async () => {
    const twin = { id: 's-ria2', name: 'Ria Sharma' };
    const s = studio({ students: [ria, twin] }); await s.mount();
    await typeInto('Feedback draft', 'drew a calm spiral');
    await press('Prepare from my note');
    const before = host.querySelectorAll('[aria-label="Review before sharing: Ria Sharma"]').length;
    expect(before).toBe(1);
    await act(async () => { (host.querySelectorAll('[aria-label="For Ria Sharma"]')[1] as HTMLElement).click(); }); await tick();
    expect(q('Review before sharing: Ria Sharma')).toBeNull();
    expect(s.saved).toEqual([]);
  });
  it('P147 L5: "Saved as a draft" is announced (polite live region); repeated note lines render without key clashes', async () => {
    const errors: unknown[] = []; const orig = console.error; console.error = (...a: unknown[]) => { errors.push(a); };
    try {
      await studio().mount();
      await typeInto('Feedback draft', 'same line');
      await press('Prepare from my note');
      await press('Review before sharing: Ria Sharma');
      const saved = [...host.querySelectorAll('[aria-live="polite"]')].find(e => e.textContent?.startsWith('Saved as a draft'));
      expect(saved).toBeTruthy();
    } finally { console.error = orig; }
    expect(errors.filter(e => String(e).includes('same key'))).toEqual([]);
  });
  it('P147 pin: a prepared draft stays tied to its child id even if the list changes under it (no reset)', async () => {
    const s = studio(); await s.mount();
    await typeInto('Feedback draft', 'drew a calm spiral');
    await press('Prepare from my note');
    expect(q('Review before sharing: Ria Sharma')).not.toBeNull();
    await act(async () => { root.render(<FeedbackStudio {...s.props} students={[kabir]} />); }); await tick();
    expect(q('For Kabir Mehta')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Review before sharing: Kabir Mehta')).toBeNull();
    expect(text()).not.toContain('DRAFT · NEEDS YOUR APPROVAL');
    expect(s.saved).toEqual([]);
  });
  it('P147 pin: repeated draft lines render once each with unique keys (no React key warning)', async () => {
    const errors: string[] = []; const orig = console.error; console.error = (...a: unknown[]) => { errors.push(a.map(String).join(' ')); };
    try {
      await studio().mount();
      await press('Area: line control');
      await typeInto('Feedback draft', 'We worked on: line control.');
      await press('Prepare from my note');
      expect([...host.querySelectorAll('*')].filter(e => e.tagName !== 'TEXTAREA' && e.children.length === 0 && e.textContent === 'We worked on: line control.')).toHaveLength(2);
    } finally { console.error = orig; }
    expect(errors.filter(e => /same key|unique "key"/.test(e))).toEqual([]);
  });
  it('save failure: an alert and the same button to try again; nothing reported as saved', async () => {
    let fail = true; const saved: ObservationDraft[] = [];
    await studio({ onSaveDraft: async d => { if (fail) throw new Error('offline'); saved.push(d); } }).mount();
    await typeInto('Feedback draft', 'drew a calm spiral');
    await press('Prepare from my note');
    await press('Review before sharing: Ria Sharma');
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Could not save the draft. Check your connection and try again.');
    expect(text()).not.toContain('Saved as a draft');
    fail = false;
    await press('Review before sharing: Ria Sharma');
    expect(saved).toHaveLength(1);
    expect(text()).toContain('Saved as a draft.');
  });
  it('empty state: no students → "Start with a student"', async () => {
    await studio({ students: [] }).mount();
    expect(text()).toContain('Start with a student');
    expect(text()).toContain('Add a student to prepare individual feedback');
    expect(q('Feedback draft')).toBeNull();
  });
  it('renders the family cards slot below the draft (weekly plan, home practice)', async () => {
    await studio({ children: <i data-slot="family" /> }).mount();
    expect(host.querySelector('[data-slot="family"]')).not.toBeNull();
  });
  it('accessibility: every button is at least 44 px tall and text colours meet 4.5:1', async () => {
    await studio().mount();
    const buttons = [...host.querySelectorAll('[role="button"]')] as HTMLElement[];
    expect(buttons.length).toBeGreaterThan(4);
    for (const b of buttons) expect(parseFloat(getComputedStyle(b).minHeight || b.style.minHeight)).toBeGreaterThanOrEqual(44);
    expect(contrastRatio(coachColors.text, coachColors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(coachColors.muted, coachColors.surface)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('ReportPreviewStudio (14.07)', () => {
  const props = { flag: ON, month: '2026-12', academy: 'Little Strokes', areas: ['line control'], timezone: 'Asia/Kolkata' };
  it('renders nothing while the flag is off', async () => {
    await act(async () => { root.render(<ReportPreviewStudio {...props} flag={OFF} />); });
    expect(text()).toBe('');
  });
  it('P147 L4: only known areas reach the sample note; a malformed month shows an error, not a crash', async () => {
    await act(async () => { root.render(<ReportPreviewStudio {...props} areas={['line control', 'talent']} known={['line control', 'confidence']} />); }); await tick();
    expect(text()).toContain('Sample note: practised line control with care.');
    expect(text()).not.toContain('talent');
    await act(async () => { root.render(<ReportPreviewStudio {...props} month="2026-13" known={['line control']} />); }); await tick();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('Choose a month (YYYY-MM) for the sample.');
  });
  it('14.07: shows a "Sample" card built from made-up records, says it can never be sent, and offers no approve or send', async () => {
    await act(async () => { root.render(<ReportPreviewStudio {...props} />); }); await tick();
    expect(q('Sample')).not.toBeNull();
    expect(text()).toContain('Progress report preview');
    expect(text()).toContain('Sample child');
    expect(text()).toContain('Made-up records to show the layout. A sample can never be approved or sent to a family.');
    expect(host.querySelector('[role="button"]')).toBeNull();
    expect(text()).not.toMatch(/Approve|Send/);
  });
});
