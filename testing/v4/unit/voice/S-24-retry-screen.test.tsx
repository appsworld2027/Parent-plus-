// @vitest-environment happy-dom
// S-24 screen leg: after a failed transcription the coach is offered a retry that re-uses the kept recording; offline shows a wait state; nothing is sent.
// Oracle: prototype v4 `speak` fail: "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent." with Try again; `speak` wait: "You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent."
// The recorder is replaced by a one-button stub that "uploads" a recording; the voice service functions are spies, so the order of calls is the evidence.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
vi.mock('../../../../src/observations/service', () => ({
  loadObservationContext: async () => ({ batches: [{ id: 'b1', name: 'Clay Juniors', room: null, monthly_fee_paise: 0, archived_at: null }], students: [{ id: 's0', name: 'Ria', age_years: 5, archived_at: null }], enrolments: [{ student_id: 's0', batch_id: 'b1', starts_on: '2020-01-01', ends_on: null }], sessions: [] }),
  listObservations: async () => ({ observations: [], more: false }), getObservation: async () => ({}), saveObservation: async () => ({}), observationFailure: (_: unknown, f: string) => f }));
const voice = vi.hoisted(() => ({ create: vi.fn(), draft: vi.fn(), pending: vi.fn() }));
vi.mock('../../../../src/voice/service', async orig => ({ ...(await orig() as object), createAndUploadVoiceNote: voice.create, requestVoiceDraft: voice.draft, loadPendingDrafts: voice.pending }));
// Stand-in recorder: one button that uploads a recording and reports the note id, exactly like the real Recorder does after a successful upload.
vi.mock('../../../../src/voice/Recorder', async () => { const R = await import('react'); return { Recorder: (p: any) => R.createElement('button', { 'aria-label': 'Fake stop recording', onClick: async () => { if ((globalThis as any).navigator?.onLine === false) return; const r = await p.upload({ blob: new Blob(['a']), seconds: 40, mime: 'audio/webm' }); p.onUploaded(r.voiceNoteId); } }, 'stop') }; });
import { ObservationsScreen } from '../../../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../../../src/ui/ActionFeedback';
import { blocked } from '../../helpers';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const btn = (name: string) => [...host.querySelectorAll('[role="button"], button')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const click = async (name: string) => { const n = btn(name); if (!n) throw new Error(`missing button ${name}; screen says: ${text().slice(0, 300)}`); await act(async () => { n.click(); }); await flush(); };
async function chooseBatch() { await act(async () => { const sel = host.querySelector('select[aria-label="Feedback batch"]') as HTMLSelectElement; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, 'b1'); sel.dispatchEvent(new Event('change', { bubbles: true })); }); await flush(); }
async function openRecorderAndRecord() { await chooseBatch(); await click('Speak feedback'); await click('Fake stop recording'); }
beforeEach(async () => {
  voice.create.mockReset().mockResolvedValue({ voiceNoteId: 'note-77' }); voice.draft.mockReset(); voice.pending.mockReset().mockResolvedValue([]);
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata' } as any} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); }); await flush();
});
afterEach(async () => { await act(async () => { root.unmount(); }); Object.defineProperty(globalThis.navigator, 'onLine', { value: true, configurable: true }); });

describe('S-24 screen: failed transcription', () => {
  it('S-24 R1 when the draft cannot be made the coach is told the recording is kept and nothing is sent to parents', async () => {
    voice.draft.mockRejectedValue(new Error('The draft could not be made. Your recording is kept. Try again.'));
    await openRecorderAndRecord();
    expect(text()).toContain('The draft could not be made. Your recording is kept. Try again.');
    expect(voice.create).toHaveBeenCalledTimes(1); expect(voice.draft).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain('Sent to each child');
  });

  blocked('P38', 'S-24 R2 a "Try again" button is offered and re-asks for the draft with the SAME recording (note-77), without recording again', async () => {
    voice.draft.mockRejectedValueOnce(new Error('The draft could not be made. Your recording is kept. Try again.')).mockResolvedValueOnce({ draftId: 'd1' });
    voice.pending.mockResolvedValue([{ draftId: 'd1', noteId: 'note-77', academyId: 'a1', batchId: 'b1', createdAt: 'x', items: [{ id: 'i1', studentId: 's0', text: 'Ria rolled a coil.', nameUnclear: false }] }]);
    await openRecorderAndRecord();
    expect(btn('Try again'), 'a retry control must be on screen after a transcription failure').toBeDefined();
    await click('Try again');
    expect(voice.create).toHaveBeenCalledTimes(1); expect(voice.draft).toHaveBeenCalledTimes(2); expect(voice.draft.mock.calls[1][0]).toBe('note-77');
    expect(text()).toContain('Review your voice note');
  }, 'V2');

  blocked('P38', 'S-24 R3 the failure copy states the retention promise: "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent."', async () => {
    voice.draft.mockRejectedValue(new Error('The draft could not be made. Your recording is kept. Try again.'));
    await openRecorderAndRecord();
    expect(text()).toContain('We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent.');
  }, 'V2');

  blocked('P38', 'S-24 R4 N5 offline: recording is kept and waits - "You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent."', async () => {
    Object.defineProperty(globalThis.navigator, 'onLine', { value: false, configurable: true });
    await chooseBatch(); await click('Speak feedback');
    expect(text(), 'while offline the speak screen must show the wait state before any upload is attempted').toContain('You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent.');
    expect(voice.create).not.toHaveBeenCalled();
  }, 'V2');
});
