// @vitest-environment happy-dom
// Browserless INTERACTION test for the V3 Post form additions (BUILD_LIST 30-33): snippet chips, "What happened today?",
// Skills worked on, Milestone, Try at home. They edit the observation note, so the existing save path is unchanged.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
vi.mock('../../src/observations/WhatsAppReview', () => ({ WhatsAppReview: () => null }));
vi.mock('../../src/observations/service', () => ({
  loadObservationContext: async () => ({ batches: [], students: [], enrolments: [], sessions: [] }), listObservations: async () => ({ observations: [], more: false }),
  getObservation: async () => ({}), saveObservation: async () => ({}), observationFailure: (_: unknown, f: string) => f }));
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { finalizeNote } from '../../src/observations/postForm';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const click = async (name: string) => { const n = button(name); if (!n) throw new Error(`missing ${name}`); await act(async () => { n.click(); }); await tick(); };
const note = () => (host.querySelector('[aria-label="Observation text"]') as HTMLTextAreaElement).value;
const type = async (label: string, value: string) => {
  const node = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; const proto = node.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => { Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(node, value); node.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
};
beforeEach(async () => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata' } as any} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /><ActionFeedback /></FeedbackProvider>); }); await tick();
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Post form (V3)', () => {
  it('PST-UI-09 the form is open straight away: no Write feedback gate', () => {
    expect(button('Write feedback')).toBeUndefined(); expect(host.querySelector('[aria-label="Observation text"]')).not.toBeNull();
    expect(host.querySelector('select[aria-label="Feedback batch"]')).not.toBeNull(); expect(button('Whole batch · selected')).toBeDefined(); expect(button('One child')).toBeDefined();
  });
  it('PST-UI-01 the form asks "What happened today?" with a placeholder and keeps its accessible name', () => {
    expect(host.textContent).toContain('What happened today?'); const area = host.querySelector('[aria-label="Observation text"]') as HTMLTextAreaElement;
    expect(area.getAttribute('placeholder')).toContain('pinch pots');
  });
  it('PST-UI-02 snippet chips append to the note', async () => {
    expect(host.textContent).toContain('Reusable snippets');
    await click('Effort'); expect(note()).toBe('Kept trying today when'); await click('Try at home snippet'); expect(note()).toBe('Kept trying today when At home you could try');
  });
  it('PST-UI-03 skill chips toggle a Skills line in the note', async () => {
    await click('Focus'); expect(note()).toBe('Skills: Focus'); await click('Sharing'); expect(note()).toBe('Skills: Focus, Sharing'); await click('Focus'); expect(note()).toBe('Skills: Sharing');
  });
  it('PST-UI-04 Milestone and Try at home fields write their lines; clearing a field removes the line', async () => {
    await type('Milestone (optional)', 'Made a bowl'); expect(note()).toBe('Milestone: Made a bowl');
    await type('Try at home (optional)', 'Roll clay'); expect(note()).toBe('Milestone: Made a bowl\nTry at home: Roll clay');
    await type('Milestone (optional)', ''); expect(note()).toBe('Try at home: Roll clay');
  });
  it('PST-UI-06 typing word by word keeps the space after each word (Milestone and Try at home)', async () => {
    const field = (label: string) => (host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement).value;
    for (const label of ['Milestone (optional)', 'Try at home (optional)']) {
      let typed = '';
      for (const piece of ['Made ', 'Made a ', 'Made a small ', 'Made a small bowl']) { await type(label, piece); typed = piece; expect(field(label)).toBe(typed); }
    }
    expect(note()).toBe('Milestone: Made a small bowl\nTry at home: Made a small bowl');
  });
  it('PST-UI-07 a trailing space is trimmed only when saving', async () => {
    await type('Milestone (optional)', 'Made a bowl '); expect(finalizeNote(note())).toBe('Milestone: Made a bowl');
  });
  it('PST-UI-08 a chip that would pass the 10,000 character cap says so instead of doing nothing', async () => {
    await type('Observation text', 'x'.repeat(10_000)); await click('Focus');
    expect(host.textContent).toContain('10,000 character limit'); expect(note()).toBe('x'.repeat(10_000));
  });
  it('PST-UI-05 the audience is reviewed before anything reaches a parent', () => { expect(host.textContent).toContain('Nothing reaches a parent until you review the audience and publish.'); });
});
