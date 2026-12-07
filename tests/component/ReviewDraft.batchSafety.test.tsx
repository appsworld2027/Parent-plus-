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
const students = [{ id: 'kidA', name: 'Aarav Fiction' }, { id: 'kidB', name: 'Diya Fiction' }];
const draft: PendingDraft = { draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items: [
  { id: 'i1', studentId: 'kidA', text: 'Aarav read two pages.', nameUnclear: false, scope: 'student', flag: null },
  { id: 'i2', studentId: 'kidB', text: 'Diya fell and hurt her knee.', nameUnclear: false, scope: 'student', flag: 'injury' },
  { id: 'i3', studentId: null, text: 'Everyone worked hard today.', nameUnclear: false, scope: 'batch', flag: null },
] };
const fake = () => { const names: string[] = []; const c: ReviewClient = { pending: vi.fn(async () => []), rpc: vi.fn(async (n: string, a: any) => { names.push(n); return n === 'save_observation' ? { data: { id: a.target_observation, revision: 1, status: 'recorded' }, error: null } : n === 'queue_parent_feedback' ? { data: a.selected_students, error: null } : { data: null, error: null }; }) }; return { c, names }; };
const mount = async (p: any) => { await act(async () => { root.render(<ReviewDraft students={students} onFinished={vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('ReviewDraft batch note and safety flags', () => {
  it('RDB-01 a group note is shown as a note to every family with no child name or assign chips', async () => {
    await mount({ draft, client: fake().c });
    expect(text()).toContain('Whole class'); expect(text()).toMatch(/every family/i);
    expect(el('Assign note 3 to Aarav Fiction')).toBeNull();
  });
  it('RDB-02 a safety-flagged note is marked for the tutor only, starts skipped, has no Include action, and is not counted as sent', async () => {
    await mount({ draft, client: fake().c });
    expect(text()).toMatch(/Safety note/i); expect(text()).toMatch(/not sent to parents/i);
    expect(el('Include Diya Fiction')).toBeNull();
    expect(text()).toContain('Send 2 notes to parents');
  });
  it('RDB-03 sending creates the child note and the group note but nothing for the safety note; the group note reaches both children', async () => {
    const f = fake(); await mount({ draft, client: f.c });
    await click('Send to parents');
    expect(f.names.filter(n => n === 'save_observation')).toHaveLength(2);
    const calls = (f.c.rpc as any).mock.calls as [string, any][];
    expect(calls.find(([n, a]) => n === 'queue_parent_feedback' && a.target_request === 'i3')![1].selected_students).toEqual(['kidA', 'kidB']);
    expect(calls.some(([, a]) => a?.target_observation === 'i2')).toBe(false);
  });
  it('RDB-04 a flagged unassigned note offers no assign chips and stays skipped, so the screen cannot get stuck', async () => {
    const d: PendingDraft = { ...draft, items: [{ id: 'z1', studentId: null, text: 'Someone fell.', nameUnclear: true, scope: 'student', flag: 'injury' }, draft.items[0]] };
    await mount({ draft: d, client: fake().c });
    expect(el('Assign note 1 to Aarav Fiction')).toBeNull();
    expect(el('Send to parents')!.getAttribute('aria-disabled')).not.toBe('true');
  });
});
