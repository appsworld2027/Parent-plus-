// @vitest-environment happy-dom
// QA-DEF-1903: "N voice note drafts to review" opens the pending draft's review, not an empty Post form.
// Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpeakScreen } from '../../src/voice/SpeakScreen';
import type { PendingDraft } from '../../src/voice/service';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const students = [{ id: 'kidA', name: 'Aarav Fiction' }];
const pending: PendingDraft = { draftId: 'd1', noteId: 'n1', academyId: 'ac', batchId: 'ba', createdAt: 'x', items: [{ id: 'i1', studentId: 'kidA', text: 'Aarav read two pages.', nameUnclear: false }] };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('Speak screen opened on a pending draft (QA-DEF-1903)', () => {
  it('starts on the review of that draft, not on Start recording', async () => {
    await act(async () => { root.render(<SpeakScreen batchName="Fictional Clay Class" students={students} upload={vi.fn()} makeDraft={vi.fn()} online onClose={vi.fn()} initialDraft={pending} />); });
    expect(host.textContent).toContain('Aarav read two pages.');
    expect(host.querySelector('[aria-label="Start recording"]')).toBeNull();
  });
  it('without a draft it still starts on recording', async () => {
    await act(async () => { root.render(<SpeakScreen batchName="Fictional Clay Class" students={students} upload={vi.fn()} makeDraft={vi.fn()} online onClose={vi.fn()} />); });
    expect(host.textContent).not.toContain('Aarav read two pages.');
  });
});
