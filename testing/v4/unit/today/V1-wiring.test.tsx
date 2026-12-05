// V1 wiring: voice-drafts Needs-you row (counts only, no child text) and the online-state helper behind OfflineNote.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { VoiceDraftsRow } from '../../../../src/today/VoiceDraftsRow';
import { isOnline } from '../../../../src/ui/useOnline';

const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
describe('V1 wiring', () => {
  it('shows nothing when there are no drafts', () => {
    expect(renderToStaticMarkup(<VoiceDraftsRow drafts={[]} onOpen={() => {}} />)).toBe('');
  });
  it('shows a count and the next action, never child text', () => {
    const drafts = [{ draftId: 'd1', noteId: 'n', academyId: 'a', createdAt: 'x', batchId: 'b', items: [{ id: 'i', studentId: 's', text: 'Asha drew a clay bowl', nameUnclear: false }] }];
    const t = text(renderToStaticMarkup(<VoiceDraftsRow drafts={drafts} onOpen={() => {}} />));
    expect(t).toContain('1 voice note draft to review'); expect(t).toContain('Review and send to parents'); expect(t).not.toContain('Asha');
  });
  it('plural wording', () => {
    const d = (id: string) => ({ draftId: id, noteId: 'n', academyId: 'a', createdAt: 'x', batchId: 'b', items: [] });
    expect(text(renderToStaticMarkup(<VoiceDraftsRow drafts={[d('1'), d('2')]} onOpen={() => {}} />))).toContain('2 voice note drafts to review');
  });
  it('isOnline defaults to true when the platform cannot say', () => {
    expect(isOnline(undefined)).toBe(true); expect(isOnline({ onLine: false })).toBe(false); expect(isOnline({ onLine: true })).toBe(true);
  });
});
