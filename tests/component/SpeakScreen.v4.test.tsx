// @vitest-environment happy-dom
// V2 G2d: the dedicated v4 Speak screen (prototype V.speak). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpeakScreen } from '../../src/voice/SpeakScreen';
import type { PendingDraft, ReviewClient } from '../../src/voice/service';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const students = [{ id: 'kidA', name: 'Aarav Fiction' }, { id: 'kidB', name: 'Diya Fiction' }, { id: 'kidC', name: 'Kiara Fiction' }];
const draft = (items: PendingDraft['items']): PendingDraft => ({ draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items });
const happy = draft([
  { id: 'i1', studentId: 'kidA', text: 'Aarav read two pages.', nameUnclear: false },
  { id: 'i2', studentId: 'kidB', text: 'Diya drew a map.', nameUnclear: false },
  { id: 'i3', studentId: null, text: 'Everyone worked hard today.', nameUnclear: false, scope: 'batch' },
]);
const loose = draft([...happy.items, { id: 'i4', studentId: null, text: 'Someone was late.', nameUnclear: true }]);
const fake = () => { const names: string[] = []; const c: ReviewClient = { pending: vi.fn(async () => []), rpc: vi.fn(async (n: string, a: any) => { names.push(n); return n === 'save_observation' ? { data: { id: a.target_observation, revision: 1, status: 'recorded' }, error: null } : n === 'queue_parent_feedback' ? { data: a.selected_students.map((x: string) => 'h' + x), error: null } : { data: null, error: null }; }) }; return { c, names }; };
const mount = async (p: any = {}) => { await act(async () => { root.render(<SpeakScreen batchName="Fictional Clay Class" students={students} upload={vi.fn(async () => ({ voiceNoteId: 'n1' }))} makeDraft={vi.fn(async () => happy)} online onClose={vi.fn()} linkedIds={new Set(['kidA'])} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
class FakeAudio { duration = 5; onloadedmetadata: (() => void) | null = null; onerror: (() => void) | null = null; set src(_v: string) { queueMicrotask(() => this.onloadedmetadata?.()); } }
(globalThis as any).Audio = FakeAudio;
const upload = async (n = 'n1') => { const input = host.querySelector('input[type=file]') as HTMLInputElement; const f = new File(['x'], 'a.wav', { type: 'audio/wav' }); Object.defineProperty(input, 'files', { value: [f], configurable: true }); await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); await flush(); };

describe('V2 G2d Speak screen (v4 V.speak)', () => {
  it('SP-01 start state: header with batch and child count, the promise, Start recording, Type instead', async () => {
    await mount();
    expect(text()).toContain('Speak feedback'); expect(text()).toContain('Fictional Clay Class · 3 children');
    expect(text()).toContain('Just talk. We split it by child.');
    expect(text()).toContain('Up to 180 seconds. Audio is deleted when you approve or discard, and within 24 hours. Nothing reaches a parent until you approve.');
    expect(el('Type instead')).not.toBeNull();
  });
  it('SP-02 offline start shows the wait note and keeps nothing marked as sent', async () => {
    await mount({ online: false });
    expect(text()).toContain('You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent.');
  });
  it('SP-03 review: Notes by child with delivery pill per child, Group note card, Not mentioned today, v4 buttons', async () => {
    await mount(); await upload();
    expect(text()).toContain('Notes by child');
    expect(text()).toContain('In their Parent Plus inbox'); expect(text()).toContain('Held until they connect');
    expect(text()).toContain('Group note'); expect(text()).toContain('No child names');
    expect(text()).toContain('Not mentioned today'); expect(text()).toContain('Kiara Fiction');
    expect(text()).toContain('Approve and send in app'); expect(text()).toContain('Discard all');
    expect(text()).toContain('Approving sends one update per child, inside Parent Plus only. Parents see only their own child. Audio is deleted.');
    expect(el('Send to parents')).not.toBeNull(); expect(el('Skip Aarav Fiction')).not.toBeNull(); expect((el('Note for Aarav Fiction') as any).value).toBe('Aarav read two pages.');
  });
  it('SP-04 Needs assigning card: quoted sentence, reason, Send to select with Group note and Discard, Assign button, old chip control kept', async () => {
    await mount({ makeDraft: vi.fn(async () => loose) }); await upload();
    expect(text()).toContain('Needs assigning (1)'); expect(text()).toContain('Which child is this for?');
    const select = host.querySelector('select[aria-label="Send to"]') as HTMLSelectElement; expect(select).not.toBeNull();
    expect([...select.options].map(o => o.text)).toEqual(['Group note (no names)', 'Aarav Fiction', 'Diya Fiction', 'Kiara Fiction', 'Discard']);
    expect(el('Assign note 4 to Kiara Fiction')).not.toBeNull();
    expect(host.textContent).toContain('Assign');
  });
  it('SP-05 choosing a child in Send to and pressing Assign includes the note; Discard skips it', async () => {
    const f = fake(); await mount({ makeDraft: vi.fn(async () => loose), client: f.c }); await upload();
    const select = () => host.querySelector('select[aria-label="Send to"]') as HTMLSelectElement;
    const choose = async (v: string) => { await act(async () => { const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!; set.call(select(), v); select().dispatchEvent(new Event('change', { bubbles: true })); }); await flush(); };
    await choose('kidC'); await click('Assign selection for note 4');
    expect(text()).not.toContain('Needs assigning'); expect((el('Note for Kiara Fiction') as any).value).toBe('Someone was late.');
  });
  it('SP-06 Discard in Send to skips the unassigned note, so sending is allowed', async () => {
    await mount({ makeDraft: vi.fn(async () => loose) }); await upload();
    const s = host.querySelector('select[aria-label="Send to"]') as HTMLSelectElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(s, 'discard'); s.dispatchEvent(new Event('change', { bubbles: true })); }); await flush();
    await click('Assign selection for note 4');
    expect(text()).not.toContain('Needs assigning'); expect(el('Send to parents')!.getAttribute('aria-disabled')).not.toBe('true');
  });
  it('SP-07 done: one update per child with its pill, the held note, audio deleted, Nothing went to WhatsApp, and the sent line', async () => {
    const f = fake(); await mount({ client: f.c }); await upload(); await click('Send to parents');
    expect(text()).toContain('Approved. The audio was deleted. Nothing went to WhatsApp.');
    expect(text()).toContain("Sent to each child's parent in the app.");
    expect(text()).toContain('Aarav Fiction'); expect(text()).toContain('One update, in the app');
    expect(text()).toContain('In their Parent Plus inbox'); expect(text()).toContain('Connect with parent to share'); expect(text()).not.toContain('Held until they connect');
    expect(text()).toContain('Held updates are delivered when the family connects, for up to 30 days.');
  });
  it('SP-08 discard all shows Discarded. The audio was deleted. and the old discarded line', async () => {
    const f = fake(); await mount({ client: f.c }); await upload(); await click('Discard recording and draft');
    expect(text()).toContain('Discarded. The audio was deleted.'); expect(text()).toContain('Recording and draft discarded.');
  });
  it('SP-09 failed draft: red note, Try again, Type instead, Delete this recording; nothing sent', async () => {
    await mount({ makeDraft: vi.fn(async () => { throw new Error('The draft could not be made. Your recording is kept. Try again.'); }) }); await upload();
    expect(text()).toContain('We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent.');
    expect(el('Try again')).not.toBeNull(); expect(el('Type instead')).not.toBeNull(); expect(el('Delete this recording')).not.toBeNull();
  });
  it('SP-10 the 180 second cap note shows in review when the recording hit the cap', async () => {
    await mount({ initialCapped: true }); await upload();
    expect(text()).toContain('Reached 180 seconds. We used what was said.');
  });
  it('SP-11 Type instead closes the Speak screen', async () => {
    const onClose = vi.fn(); await mount({ onClose }); await click('Type instead'); expect(onClose).toHaveBeenCalled();
  });
  // P28 review of #392 (medium): switching class while a recording is uploading would re-key the screen and lose or mis-file the note.
  it('SP-CHIPS-BUSY class chips are disabled while a recording uploads, and enabled again when it fails', async () => {
    let fail!: (e: Error) => void; const onBatch = vi.fn();
    const batches = [{ id: 'b1', name: 'Fictional Clay Class' }, { id: 'b2', name: 'Fictional Dance Class' }];
    await mount({ batches, batchId: 'b1', onBatch, upload: vi.fn(() => new Promise((_r, j) => { fail = j; })) });
    expect(el('Speak about Fictional Dance Class')!.getAttribute('aria-disabled')).not.toBe('true');
    await upload();
    expect(el('Speak about Fictional Dance Class')!.getAttribute('aria-disabled')).toBe('true');
    await click('Speak about Fictional Dance Class'); expect(onBatch).not.toHaveBeenCalled();
    await act(async () => { fail(new Error('Upload failed. Try again.')); }); await flush();
    expect(el('Speak about Fictional Dance Class')!.getAttribute('aria-disabled')).not.toBe('true');
    await click('Speak about Fictional Dance Class'); expect(onBatch).toHaveBeenCalledWith('b2');
  });
});

