// @vitest-environment happy-dom
// QA-PC-005 (founder decision "A", 7 Dec 2026): the Feedback screen has ONE "Save" button, then "Review and share".
// A note the coach leaves without saving is kept as a workspace DRAFT automatically, so Needs you still lists the child.
// Nothing reaches a parent until the coach reviews and shares (a draft is never shared).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const store = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: {
  getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); }, removeItem: async (k: string) => { store.delete(k); } } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => <div role="button" aria-label="Review and share to Parent">Review and share to Parent</div> }));
const saveObservation = vi.hoisted(() => vi.fn());
const listObservations = vi.hoisted(() => vi.fn());
vi.mock('../../src/observations/service', () => ({
  loadObservationContext: async () => ({ batches: [{ id: 'b1', name: 'Clay Club', archived_at: null }],
    students: [{ id: 's1', name: 'Fictional Ria', archived_at: null }],
    enrolments: [{ batch_id: 'b1', student_id: 's1', starts_on: '2000-01-01', ends_on: null }], sessions: [] }),
  listObservations: (...args: unknown[]) => listObservations(...args),
  getObservation: async () => ({ observation: null, recipients: [], versions: [] }),
  saveObservation, observationFailure: (_: unknown, f: string) => f }));
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const buttons = () => [...host.querySelectorAll('[role="button"]')].map(n => n.getAttribute('aria-label') ?? n.textContent ?? '');
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const click = async (name: string) => { const n = button(name); if (!n) throw new Error(`missing ${name}`); await act(async () => { n.click(); }); await tick(); };
const type = async (value: string) => {
  const node = host.querySelector('[aria-label="Observation text"]') as HTMLTextAreaElement;
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(node, value); node.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
};
const waitDeviceSave = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(700); }); await tick(); }; // the clock runs as usual and is moved on here
// In-app navigation (tab or Back): App marks the leave intent before the screen unmounts.
const leave = async () => { intent.current = true; await act(async () => { root.unmount(); }); await tick(); };
// Session end (M18 / SIGNED_OUT), sign-out and academy switch unmount the screen WITHOUT a leave intent.
const unmountWithoutIntent = async () => { await act(async () => { root.unmount(); }); await tick(); };
const render = async (owner = 'o1') => {
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata' } as any} owner={owner} leaveIntent={intent} onKeepFailed={onKeepFailed} onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); }); await tick();
};
let intent: { current: boolean };
const onKeepFailed = vi.fn();
const confirmed = (draft: any, status: 'draft' | 'recorded') => ({ id: draft.id, academy_id: 'a1', batch_id: draft.batch, session_id: null, note: draft.note, status,
  audience: draft.audience, revision: draft.revision + 1, author_id: 'o1', created_at: '2026-12-07T00:00:00Z', updated_at: '2026-12-07T00:00:00Z', recorded_at: null });
let mounted = false;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
  intent = { current: false }; onKeepFailed.mockReset(); listObservations.mockReset(); listObservations.mockImplementation(async () => ({ observations: [], more: false }));
  store.clear(); saveObservation.mockReset(); saveObservation.mockImplementation(async (_a: string, draft: any, status: 'draft' | 'recorded') => confirmed(draft, status));
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); mounted = true;
  await render();
  await act(async () => { const sel = host.querySelector('select[aria-label="Feedback batch"]') as HTMLSelectElement; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, 'b1'); sel.dispatchEvent(new Event('change', { bubbles: true })); }); await tick();
});
afterEach(async () => { if (mounted) await act(async () => { try { root.unmount(); } catch { /* already left */ } }); vi.useRealTimers(); });

describe('Feedback: one Save (QA-PC-005)', () => {
  it('FSS-01 a new note shows one "Save" button and no separate draft or "Save feedback" button', () => {
    const list = buttons();
    expect(list.filter(n => n === 'Save')).toHaveLength(1);
    expect(list).not.toContain('Save draft to workspace');
    expect(list).not.toContain('Save feedback');
    expect(list).not.toContain('Review and share to Parent'); // only after Save
  });
  it('FSS-02 Save records the note and then shows "Review and share"; still one Save', async () => {
    await type('Fictional note: shaped a clay bowl.');
    await click('Save');
    expect(saveObservation).toHaveBeenCalledTimes(1);
    expect(saveObservation.mock.calls[0][2]).toBe('recorded');
    expect(button('Review and share to Parent')).toBeDefined();
    expect(buttons().filter(n => n === 'Save')).toHaveLength(1);
    expect(buttons()).not.toContain('Save feedback changes');
  });
  it('FSS-03 leaving with an unsaved written note keeps it as a workspace draft (never recorded, never shared)', async () => {
    await type('Fictional note: started a coil pot.');
    await waitDeviceSave();
    await leave(); mounted = false;
    expect(saveObservation).toHaveBeenCalledTimes(1);
    const [academy, draft, status] = saveObservation.mock.calls[0];
    expect(academy).toBe('a1'); expect(status).toBe('draft'); expect(draft.status).toBe('draft');
    expect(draft.note).toContain('Fictional note: started a coil pot.');
    expect(draft.recipients).toEqual(['s1']);
  });
  it('FSS-04 leaving with an empty note saves nothing to the workspace', async () => {
    await leave(); mounted = false;
    expect(saveObservation).not.toHaveBeenCalled();
  });
  it('FSS-05 leaving right after Save does not save again', async () => {
    await type('Fictional note: glazed a tile.');
    await click('Save');
    await leave(); mounted = false;
    expect(saveObservation).toHaveBeenCalledTimes(1);
    expect(saveObservation.mock.calls[0][2]).toBe('recorded');
  });
  it('FSS-06 if keeping the draft fails (offline), the device copy is kept for Resume', async () => {
    saveObservation.mockImplementation(async () => { throw new Error('offline'); });
    await type('Fictional note: rolled clay snakes.');
    await waitDeviceSave();
    await leave(); mounted = false;
    expect(saveObservation).toHaveBeenCalledTimes(1);
    expect([...store.values()].some(v => v.includes('rolled clay snakes'))).toBe(true);
  });
  it('FSS-07 after a kept draft is confirmed, the device copy is still kept, so Resume (which checks the workspace) keeps working', async () => {
    await type('Fictional note: pressed leaves into clay.');
    await waitDeviceSave();
    await leave(); mounted = false;
    expect(saveObservation).toHaveBeenCalledTimes(1);
    expect([...store.values()].some(v => v.includes('pressed leaves'))).toBe(true);
  });
  it('FSS-08 a session end (M18 / SIGNED_OUT) unmounts the screen without saving to the workspace; the device copy stays', async () => {
    await type('Fictional note: painted a clay bowl.');
    await waitDeviceSave();
    await unmountWithoutIntent(); mounted = false;
    expect(saveObservation).not.toHaveBeenCalled();
    expect([...store.values()].some(v => v.includes('painted a clay bowl'))).toBe(true);
  });
  it('FSS-09 sign-out or an academy switch unmounts the screen without saving, even after an earlier in-app visit', async () => {
    await type('Fictional note: smoothed a clay cup.');
    await waitDeviceSave();
    intent.current = false; // App resets the intent after every completed navigation
    await unmountWithoutIntent(); mounted = false;
    expect(saveObservation).not.toHaveBeenCalled();
    expect(onKeepFailed).not.toHaveBeenCalled();
  });
  it('FSS-10 another coach never sees a colleague\'s draft note in Workspace history; recorded notes still list', async () => {
    const row = (id: string, author: string, status: 'draft' | 'recorded', note: string) => ({ id, academy_id: 'a1', batch_id: 'b1', session_id: null, note, status, audience: 'batch',
      revision: 1, author_id: author, created_at: '2026-12-07T00:00:00Z', updated_at: '2026-12-07T00:00:00Z', recorded_at: status === 'recorded' ? '2026-12-07T00:00:00Z' : null });
    listObservations.mockImplementation(async () => ({ observations: [row('x1', 'o1', 'draft', 'Fictional first coach draft text.'), row('x2', 'o1', 'recorded', 'Fictional recorded note.'), row('x3', 'o2', 'draft', 'Fictional own draft.')], more: false }));
    await act(async () => { root.unmount(); }); root = createRoot(host); await render('o2');
    expect(host.textContent).not.toContain('Fictional first coach draft text.');
    expect(host.textContent).toContain('Fictional recorded note.');
    expect(host.textContent).toContain('Fictional own draft.');
  });
  it('FSS-11 if keeping the draft fails, the coach gets a notice with no child content, and the device copy stays', async () => {
    saveObservation.mockImplementation(async () => { throw new Error('offline'); });
    await type('Fictional note: Fictional Ria rolled clay beads.');
    await waitDeviceSave();
    await leave(); mounted = false;
    expect(onKeepFailed).toHaveBeenCalledTimes(1);
    const notice = String(onKeepFailed.mock.calls[0][0]);
    expect(notice.length).toBeGreaterThan(0);
    expect(notice).not.toMatch(/Ria|clay beads|Clay Club/);
    expect([...store.values()].some(v => v.includes('rolled clay beads'))).toBe(true);
  });
});
