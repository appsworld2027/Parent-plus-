// @vitest-environment happy-dom
// FB18 lane E: feedback sent screen. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/roster/ParentLinkCard', () => ({ ParentLinkCard: (p: { name: string }) => <p>Connect this parent to Parent Plus: {p.name}</p> }));
import { SpeakScreen } from '../../src/voice/SpeakScreen';
import type { PendingDraft, ReviewClient } from '../../src/voice/service';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const students = [{ id: 'kidM', name: 'Manu Fiction' }, { id: 'kidA', name: 'Aarav Fiction' }];
// Two notes for the SAME child (the voice split can produce this): the sent screen must list the child once.
const twice: PendingDraft = { draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items: [
  { id: 'i1', studentId: 'kidM', text: 'Manu balanced well.', nameUnclear: false },
  { id: 'i2', studentId: 'kidM', text: 'Manu landed cleanly.', nameUnclear: false },
  { id: 'i3', studentId: 'kidA', text: 'Aarav stretched.', nameUnclear: false }] };
const fake = () => { const c: ReviewClient = { pending: vi.fn(async () => []), rpc: vi.fn(async (n: string, a: any) => n === 'save_observation' ? { data: { id: a.target_observation, revision: 1, status: 'recorded' }, error: null } : n === 'queue_parent_feedback' ? { data: a.selected_students.map((x: string) => 'h' + x), error: null } : { data: null, error: null }) }; return c; };
const mount = async (p: any = {}) => { await act(async () => { root.render(<SpeakScreen batchName="Gymnastics batch" students={students} upload={vi.fn(async () => ({ voiceNoteId: 'n1' }))} makeDraft={vi.fn(async () => twice)} online onClose={vi.fn()} linkedIds={new Set(['kidA'])} client={fake()} {...p} />); }); await flush(); };
class FakeAudio { duration = 5; onloadedmetadata: (() => void) | null = null; onerror: (() => void) | null = null; set src(_v: string) { queueMicrotask(() => this.onloadedmetadata?.()); } }
(globalThis as any).Audio = FakeAudio;
const upload = async () => { const input = host.querySelector('input[type=file]') as HTMLInputElement; const f = new File(['x'], 'a.wav', { type: 'audio/wav' }); Object.defineProperty(input, 'files', { value: [f], configurable: true }); await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); }); await flush(); };
const sendAll = async () => { await mount(); await upload(); await click('Send to parents'); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

describe('FB18-E feedback sent screen', () => {
  it('E-01 a child with two notes is listed once on the sent screen', async () => {
    await sendAll();
    expect(count(text(), 'Manu Fiction')).toBe(1); expect(count(text(), 'Aarav Fiction')).toBe(1);
  });
  it('E-02 a family not connected gets actions, not the passive held chip', async () => {
    await sendAll();
    expect(text()).not.toContain('Held until they connect');
    expect(el('Connect with parent to share Manu Fiction')).not.toBeNull();
    expect(el('Update student and batch profile')).not.toBeNull();
  });
  it('E-03 a connected family shows the inbox pill and no connect action', async () => {
    await sendAll();
    expect(text()).toContain('In their Parent Plus inbox'); expect(el('Connect with parent to share Aarav Fiction')).toBeNull();
  });
  it('E-04 Connect with parent opens the existing invitation card for that child', async () => {
    await sendAll(); await click('Connect with parent to share Manu Fiction');
    expect(text()).toContain('Connect this parent to Parent Plus'); expect(text()).toContain('Manu Fiction');
  });
  it('E-05 Update student and batch profile calls the host handler', async () => {
    const open = vi.fn(); await mount({ onUpdateProfile: open }); await upload(); await click('Send to parents'); await click('Update student and batch profile');
    expect(open).toHaveBeenCalledTimes(1);
  });
  it('E-06 everyone connected: no action buttons at all', async () => {
    await mount({ linkedIds: new Set(['kidA', 'kidM']) }); await upload(); await click('Send to parents');
    expect(el('Update student and batch profile')).toBeNull(); expect(text()).not.toContain('Connect with parent');
  });
  it('E-07 the held-update note stays one line and child content stays in the app', async () => {
    await sendAll(); expect(text()).toContain('Nothing went to WhatsApp.');
  });
});

describe('FB18-E feedback first (D7)', () => {
  it('E-08 start step: the recorder comes before the class switch, and the class is pre-selected', async () => {
    await mount({ batches: [{ id: 'ba', name: 'Gymnastics batch' }, { id: 'bb', name: 'Art batch' }], batchId: 'ba', onBatch: vi.fn() });
    const t = text(); expect(t.indexOf('Just talk')).toBeGreaterThan(-1); expect(t.indexOf('Just talk')).toBeLessThan(t.indexOf('Art batch'));
    expect(el('Speak about Gymnastics batch')!.getAttribute('aria-pressed')).toBe('true');
  });
});

import { ReviewDraft } from '../../src/voice/ReviewDraft';
import { feedbackDate, feedbackDateProblem, stampForDate } from '../../src/voice/service';
const typeInto = async (label: string, v: string) => { const e = el(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await flush(); };
describe('FB18-E date on the review (founder step 3)', () => {
  it('E-09 date is filled in with today and is editable', async () => {
    await mount(); await upload();
    expect((el('Feedback date') as HTMLInputElement).value).toBe(feedbackDate());
    await typeInto('Feedback date', '2026-12-10'); expect((el('Feedback date') as HTMLInputElement).value).toBe('2026-12-10');
    expect(el('Send to parents')!.getAttribute('aria-disabled')).not.toBe('true');
  });
  it('E-10 a future or malformed date blocks Send and says why', async () => {
    await mount(); await upload();
    await typeInto('Feedback date', '2999-01-01'); expect(text()).toContain('The date cannot be in the future.'); expect(el('Send to parents')!.getAttribute('aria-disabled')).toBe('true');
    await typeInto('Feedback date', 'tomorrow'); expect(text()).toContain('Enter the date as YYYY-MM-DD.'); expect(el('Send to parents')!.getAttribute('aria-disabled')).toBe('true');
  });
  it('E-11 the chosen date reaches the send (host is told which date)', async () => {
    const onSent = vi.fn(); await act(async () => { root.render(<ReviewDraft draft={twice} students={students} client={fake()} linkedIds={new Set()} onSent={onSent} onFinished={() => {}} />); }); await flush();
    await typeInto('Feedback date', '2026-12-10'); await click('Send to parents');
    expect(onSent).toHaveBeenCalledTimes(1); expect(onSent.mock.calls[0][1]).toEqual({ date: '2026-12-10' });
  });
  it('E-12 date helpers: today keeps the real time, a past date is a valid day, bad input is refused', () => {
    const now = new Date(2026, 11, 18, 9, 30); expect(feedbackDate(now)).toBe('2026-12-18');
    expect(stampForDate('2026-12-18', now)).toBe(now.toISOString()); expect(stampForDate('2026-12-10', now).slice(0, 10)).toMatch(/^2026-12-(09|10)$/);
    expect(feedbackDateProblem('2026-02-30', now)).toBe('Enter the date as YYYY-MM-DD.'); expect(feedbackDateProblem('2026-12-19', now)).toBe('The date cannot be in the future.'); expect(feedbackDateProblem('2026-12-18', now)).toBeNull();
  });
});
