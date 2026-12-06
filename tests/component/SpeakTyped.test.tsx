// @vitest-environment happy-dom
// QA-DEF-1902 (P105): "Type instead" stays in the Speak flow (prototype v4 A.vstype): the tutor types, the text is split
// per child by the same server step, and the same review opens. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpeakScreen } from '../../src/voice/SpeakScreen';
import type { PendingDraft } from '../../src/voice/service';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const type = async (l: string, v: string) => { const e = el(l) as HTMLTextAreaElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await flush(); };
const students = [{ id: 'kidA', name: 'Aarav Fiction' }, { id: 'kidB', name: 'Diya Fiction' }];
const split: PendingDraft = { draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items: [
  { id: 'i1', studentId: 'kidA', text: 'Aarav read two pages.', nameUnclear: false }, { id: 'i2', studentId: 'kidB', text: 'Diya drew a map.', nameUnclear: false }] };
const mount = async (p: any = {}) => { await act(async () => { root.render(<SpeakScreen batchName="Fictional Clay Class" students={students} upload={vi.fn()} makeDraft={vi.fn()} online onClose={p.onClose ?? vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('Speak: Type instead (QA-DEF-1902)', () => {
  it('opens a typing step inside Speak, splits the typed text per child and opens the same review', async () => {
    const onClose = vi.fn(); const typeDraft = vi.fn(async () => split);
    await mount({ onClose, typeDraft });
    await click('Type instead');
    expect(onClose).not.toHaveBeenCalled();
    expect(text()).toContain('Type what you want to say. Nothing is recorded.');
    expect((el('Make drafts') as HTMLElement).getAttribute('aria-disabled')).toBe('true');
    await type('What you want to say', 'Aarav read two pages. Diya drew a map.');
    await click('Make drafts');
    expect(typeDraft).toHaveBeenCalledWith('Aarav read two pages. Diya drew a map.');
    expect(text()).toContain('Aarav read two pages.'); expect(text()).toContain('Diya drew a map.');
  });
  it('keeps the typed text and says so when the draft could not be made', async () => {
    const typeDraft = vi.fn(async () => { throw new Error('The draft could not be made. Your text is kept. Try again.'); });
    await mount({ typeDraft });
    await click('Type instead'); await type('What you want to say', 'Aarav read two pages.'); await click('Make drafts');
    expect(text()).toContain('Your text is kept');
    expect((el('What you want to say') as HTMLTextAreaElement).value).toBe('Aarav read two pages.');
  });
  it('without a typing service, Type instead still goes back to the form', async () => {
    const onClose = vi.fn(); await mount({ onClose });
    await click('Type instead'); expect(onClose).toHaveBeenCalledTimes(1);
  });
});
