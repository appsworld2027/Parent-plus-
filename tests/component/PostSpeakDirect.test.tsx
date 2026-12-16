// @vitest-environment happy-dom
// QA-PC-001 PROVISIONAL (v4 V.speak bsel): Post's "Speak feedback" opens the recorder without choosing a batch first;
// the class is switched by chips on the Speak screen. QA-PC-002: a retry opens the draft already made for the note.
// Services are mocked; data is fictional.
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
  loadObservationContext: async () => { if (ctx.hang) await new Promise(() => {}); if (ctx.fail) throw new Error('down'); return { batches: [{ id: 'ba', name: 'Fictional Clay', archived_at: null }, { id: 'bz', name: 'Fictional Archived', archived_at: '2026-01-01T00:00:00Z' }, { id: 'bb', name: 'Fictional Dance', archived_at: null }], students: [{ id: 'kidA', name: 'Aarav Fiction' }], enrolments: [{ student_id: 'kidA', batch_id: 'ba', starts_on: '2026-01-01', ends_on: null }], sessions: [] }; },
  listObservations: async () => ({ observations: [], more: false }),
}));
vi.mock('../../src/roster/familiesService', () => ({ loadFamilies: async () => [{ student_id: 'kidA', status: 'connected' }] }));
const voice = vi.hoisted(() => ({ request: vi.fn(), late: vi.fn(), once: vi.fn() }));
const up = vi.hoisted(() => ({ batches: [] as string[] }));
vi.mock('../../src/voice/service', async () => ({
  ...(await vi.importActual<object>('../../src/voice/service')),
  createAndUploadVoiceNote: async (batch: string) => { up.batches.push(batch); return { voiceNoteId: 'n' }; },
  requestVoiceDraft: voice.request, awaitLateDraft: voice.late, draftForNote: voice.once, loadPendingDrafts: async () => [],
}));
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off'; /* V4 Post update screen: kill switch */ document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); speak.props = null; up.batches = []; ctx.fail = false; ctx.hang = false; voice.request.mockReset(); voice.late.mockReset(); voice.once.mockReset().mockResolvedValue(null); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
async function mount() {
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'ac', timezone: 'Asia/Kolkata' } as never} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
}
const press = async (label: string) => {
  const b = [...host.querySelectorAll('[role="button"]')].find(n => n.textContent === label) as HTMLElement | undefined;
  expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick();
};
describe('QA-PC-001: Post Speak feedback opens the recorder directly', () => {
  it('is available before a batch is chosen and opens on the first active class with chips for the others', async () => {
    await mount();
    expect(host.textContent).not.toContain('Choose a batch to speak feedback.');
    await press('Speak feedback');
    expect(host.textContent).toContain('SPEAK');
    expect(speak.props.batchId).toBe('ba'); expect(speak.props.batchName).toBe('Fictional Clay');
    expect(speak.props.batches.map((b: { id: string }) => b.id)).toEqual(['ba', 'bb']);
    await act(async () => { speak.props.onBatch('bb'); }); await tick();
    expect(speak.props.batchId).toBe('bb'); expect(speak.props.batchName).toBe('Fictional Dance');
    await speak.props.upload({ blob: null, seconds: 3, mime: 'audio/webm' });
    expect(up.batches).toEqual(['bb']);
  });
});

