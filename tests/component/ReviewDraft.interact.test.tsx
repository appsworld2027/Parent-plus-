// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { ReviewDraft } from '../../src/voice/ReviewDraft';
import type { PendingDraft, ReviewClient } from '../../src/voice/service';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const type = async (l: string, value: string) => { await act(async () => { const e = el(l) as HTMLTextAreaElement; const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!; set.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }); await flush(); };
const students = [{ id: 'kidA', name: 'Aarav Fiction' }, { id: 'kidB', name: 'Diya Fiction' }];
const draft = (loose = true): PendingDraft => ({ draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items: [
  { id: 'i1', studentId: 'kidA', text: 'Aarav read two pages.', nameUnclear: false },
  { id: 'i2', studentId: 'kidB', text: 'Diya drew a map.', nameUnclear: false },
  ...(loose ? [{ id: 'i3', studentId: null, text: 'Someone was late.', nameUnclear: true }] : []),
] });
const fake = (over: Partial<ReviewClient> = {}) => { const names: string[] = []; const c: ReviewClient = { pending: vi.fn(async () => []), rpc: vi.fn(async (n: string, a: any) => { names.push(n); return n === 'save_observation' ? { data: { id: a.target_observation, revision: 1, status: 'recorded' }, error: null } : n === 'queue_parent_feedback' ? { data: ['h'], error: null } : { data: null, error: null }; }), ...over }; return { c, names }; };
const mount = async (p: any) => { await act(async () => { root.render(<ReviewDraft students={students} onFinished={vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('ReviewDraft', () => {
  it('RD-01 shows one note per child with the child name and the in-app promise, no WhatsApp action', async () => {
    await mount({ draft: draft(false), client: fake().c });
    expect(text()).toContain('Aarav Fiction'); expect(text()).toContain('Diya Fiction');
    expect(text()).toContain('Nothing is sent by WhatsApp');
    expect(host.querySelector('a[href*="wa.me"]')).toBeNull();
  });
  it('RD-02 unassigned text blocks sending until a child is chosen or it is skipped', async () => {
    const f = fake(); await mount({ draft: draft(), client: f.c });
    expect((el('Send to parents') as any).disabled || el('Send to parents')!.getAttribute('aria-disabled') === 'true').toBe(true);
    await click('Send to parents'); expect(f.names).toEqual([]);
    await click('Skip Unassigned note 3');
    expect(el('Send to parents')!.getAttribute('aria-disabled')).not.toBe('true');
  });
  it('RD-03 assigning the unassigned text to a child includes it and sends three notes', async () => {
    const f = fake(); const done = vi.fn(); await mount({ draft: draft(), client: f.c, onFinished: done });
    await click('Assign note 3 to Diya Fiction');
    expect(text()).toContain('Send 3 notes to parents');
    await click('Send to parents');
    expect(f.names.filter(n => n === 'save_observation')).toHaveLength(3);
    expect(f.names.indexOf('assign_voice_draft_item')).toBeGreaterThanOrEqual(0);
    expect(f.names.indexOf('assign_voice_draft_item')).toBeLessThan(f.names.indexOf('save_observation'));
    expect(done).toHaveBeenCalledWith('sent');
  });
  it('RD-04 edited text is what is sent', async () => {
    const f = fake(); await mount({ draft: draft(false), client: f.c });
    await type('Note for Aarav Fiction', 'Aarav read two pages and asked why.');
    await click('Send to parents');
    const call = (f.c.rpc as any).mock.calls.find((x: any[]) => x[0] === 'save_observation' && x[1].target_observation === 'i1');
    expect(call[1].note_text).toBe('Aarav read two pages and asked why.');
  });
  it('RD-05 skipping a child removes it from the count and it is not saved', async () => {
    const f = fake(); await mount({ draft: draft(false), client: f.c });
    await click('Skip Diya Fiction'); expect(text()).toContain('Send 1 note to parents');
    await click('Send to parents');
    expect(f.names.filter(n => n === 'save_observation')).toHaveLength(1);
  });
  it('RD-06 a failed send shows a plain message, keeps the screen open and can be retried', async () => {
    let fail = true;
    const f = fake({ rpc: vi.fn(async (n: string, a: any) => n === 'save_observation' ? (fail ? { data: null, error: new Error('x') } : { data: { id: a.target_observation, revision: 1, status: 'recorded' }, error: null }) : n === 'queue_parent_feedback' ? { data: ['h'], error: null } : { data: null, error: null }) });
    const done = vi.fn(); await mount({ draft: draft(false), client: f.c, onFinished: done });
    await click('Send to parents'); expect(text()).toContain('so nothing was sent just now. Try again.'); expect(done).not.toHaveBeenCalled();
    fail = false; await click('Send to parents'); expect(done).toHaveBeenCalledWith('sent');
  });
  it('RD-07 discard removes the recording and the draft and reports discarded', async () => {
    const f = fake(); const done = vi.fn(); await mount({ draft: draft(), client: f.c, onFinished: done });
    await click('Discard recording and draft');
    expect(f.names).toEqual(['discard_voice_note']); expect(done).toHaveBeenCalledWith('discarded');
  });
  it('RD-08 a failed discard shows a message and does not report discarded', async () => {
    const f = fake({ rpc: vi.fn(async () => ({ data: null, error: new Error('x') })) }); const done = vi.fn(); await mount({ draft: draft(), client: f.c, onFinished: done });
    await click('Discard recording and draft'); expect(text()).toContain('Could not discard the recording'); expect(done).not.toHaveBeenCalled();
  });
  it('RD-09 an empty draft says so and cannot be sent', async () => {
    await mount({ draft: { ...draft(false), items: [] }, client: fake().c });
    expect(text()).toContain('No notes were found'); expect(el('Send to parents')!.getAttribute('aria-disabled')).toBe('true');
  });
});
