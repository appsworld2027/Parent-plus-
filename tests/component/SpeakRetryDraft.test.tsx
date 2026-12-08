// @vitest-environment happy-dom
// QA-PC-002 PROVISIONAL: after a client timeout, "Try again" opens the draft the server already made for that note
// instead of asking the server again (which failed with 502 because the audio was already used and deleted). Fictional data only.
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


describe('QA-PC-002: retry opens the existing draft', () => {
  it('Try again looks up the draft for this note first and opens it, without a second server request', async () => {
    const makeDraft = vi.fn(async () => { throw new Error('The draft is taking longer than expected.'); });
    const findDraft = vi.fn(async (id: string) => id === 'n1' ? happy : null);
    await mount({ makeDraft, findDraft }); await upload();
    expect(text()).toContain('The draft is taking longer than expected.');
    await click('Try again');
    expect(findDraft).toHaveBeenCalledWith('n1');
    expect(makeDraft).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Notes by child'); expect(text()).toContain('Aarav read two pages.');
  });
  it('no draft yet: Try again asks the server again with the same note id', async () => {
    let n = 0; const makeDraft = vi.fn(async () => { if (n++ === 0) throw new Error('Could not make it.'); return happy; });
    const findDraft = vi.fn(async () => null);
    await mount({ makeDraft, findDraft }); await upload();
    await click('Try again');
    expect(makeDraft).toHaveBeenCalledTimes(2); expect(makeDraft).toHaveBeenLastCalledWith('n1');
    expect(text()).toContain('Notes by child');
  });
  it('a failed lookup is not fatal: it falls back to asking the server again; a second failure keeps the recording and says so', async () => {
    const makeDraft = vi.fn(async () => { throw new Error('The draft could not be made. Your recording is kept. Try again.'); });
    const findDraft = vi.fn(async () => { throw new Error('offline'); });
    await mount({ makeDraft, findDraft }); await upload();
    await click('Try again');
    expect(makeDraft).toHaveBeenCalledTimes(2);
    expect(text()).toContain('The draft could not be made. Your recording is kept. Try again.');
    expect(el('Delete this recording')).not.toBeNull();
  });
});
