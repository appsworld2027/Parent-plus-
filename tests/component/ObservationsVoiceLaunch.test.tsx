// @vitest-environment happy-dom
// P28 review of #332 [low]: (a) the Needs-you review path passes linkedIds, so the done screen shows the inbox / held pills;
// (b) the voice launch is cleared when the Post screen fails to load or is left, so Post never later opens a stale draft.
// (c) [medium] makeDraft looks for a late draft before giving up. Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null, save: async () => 'saved', clear: async () => {}, token: () => ({}) } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
const speak = vi.hoisted(() => ({ props: null as any }));
vi.mock('../../src/voice/SpeakScreen', () => ({ SpeakScreen: (p: any) => { speak.props = p; return <p>SPEAK {p.initialDraft?.draftId}</p>; } }));
const ctx = vi.hoisted(() => ({ fail: false, hang: false }));
vi.mock('../../src/observations/service', async () => ({
  ...(await vi.importActual<object>('../../src/observations/service')),
  loadObservationContext: async () => { if (ctx.hang) await new Promise(() => {}); if (ctx.fail) throw new Error('down'); return { batches: [{ id: 'ba', name: 'Fictional Clay' }], students: [{ id: 'kidA', name: 'Aarav Fiction' }], enrolments: [{ student_id: 'kidA', batch_id: 'ba', starts_on: '2026-01-01', ends_on: null }], sessions: [] }; },
  listObservations: async () => ({ observations: [], more: false }),
}));
vi.mock('../../src/roster/familiesService', () => ({ loadFamilies: async () => [{ student_id: 'kidA', status: 'connected' }] }));
const voice = vi.hoisted(() => ({ request: vi.fn(), late: vi.fn(), once: vi.fn() }));
vi.mock('../../src/voice/service', async () => ({
  ...(await vi.importActual<object>('../../src/voice/service')),
  requestVoiceDraft: voice.request, awaitLateDraft: voice.late, draftForNote: voice.once, loadPendingDrafts: async () => [],
}));
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const pending = { draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items: [] };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); speak.props = null; ctx.fail = false; ctx.hang = false; voice.request.mockReset(); voice.late.mockReset(); voice.once.mockReset().mockResolvedValue(null); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
async function mount(handled = vi.fn()) {
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'ac', timezone: 'Asia/Kolkata' } as never} owner="o" voiceDraft={pending} onVoiceDraftHandled={handled} onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
  return handled;
}
describe('Post screen opened from a Needs-you voice draft', () => {
  it('passes the family-link set to the review so the done screen can show inbox / held pills', async () => {
    const handled = await mount();
    expect(host.textContent).toContain('SPEAK d1');
    expect(handled).toHaveBeenCalled();
    expect(speak.props.linkedIds instanceof Set && speak.props.linkedIds.has('kidA')).toBe(true);
  });
  it('clears the launch when the Post screen fails to load', async () => {
    ctx.fail = true;
    const handled = await mount();
    expect(host.textContent).not.toContain('SPEAK');
    expect(handled).toHaveBeenCalled();
  });
  it('clears the launch when the screen is left before it is ready', async () => {
    const handled = vi.fn(); ctx.hang = true;
    await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'ac', timezone: 'Asia/Kolkata' } as never} owner="o" voiceDraft={pending} onVoiceDraftHandled={handled} onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
    expect(handled).not.toHaveBeenCalled();
    await act(async () => { root.unmount(); }); root = createRoot(host);
    expect(handled).toHaveBeenCalled();
  });
  it('makeDraft waits for a late draft before saying the recording is kept, when the app gave up on time', async () => {
    await mount();
    voice.request.mockRejectedValue(Object.assign(new Error('The draft is taking longer than expected.'), { late: true }));
    voice.late.mockResolvedValue({ ...pending, draftId: 'late' });
    await expect(speak.props.makeDraft('n9')).resolves.toMatchObject({ draftId: 'late' });
    expect(voice.late).toHaveBeenCalledWith('n9');
    voice.late.mockResolvedValue(null);
    await expect(speak.props.makeDraft('n9')).rejects.toThrow('The draft is taking longer than expected.');
  });
  it('a draft the server refused is checked once, with no waiting (S-24 failure screen stays immediate)', async () => {
    await mount();
    voice.request.mockRejectedValue(new Error('The draft could not be made. Your recording is kept. Try again.'));
    await expect(speak.props.makeDraft('n9')).rejects.toThrow('The draft could not be made.');
    expect(voice.late).not.toHaveBeenCalled();
    expect(voice.once).toHaveBeenCalledWith('n9');
  });
});
