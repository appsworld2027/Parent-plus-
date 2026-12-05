// L1 (P57 hook): the Today row shows the voice Needs-you line and the coach-only safety glance; counts only, never child names or note text.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { VoiceDraftsRow } from '../../src/today/VoiceDraftsRow';
import type { PendingDraft } from '../../src/voice/service';
vi.mock('../../src/auth/client', () => ({ supabase: null }));

const draft = (flag: string | null): PendingDraft => ({ draftId: 'd1', noteId: 'n1', academyId: 'a1', batchId: 'b1', createdAt: '2026-12-05T00:00:00Z',
  items: [{ id: 'i1', studentId: 'kid-1', text: 'Asha fell and hurt her knee', nameUnclear: false, flag }] });
describe('VoiceDraftsRow', () => {
  it('a safety-flagged item shows the glance row with a count and the follow-up action, and no child text', () => {
    const h = renderToStaticMarkup(<VoiceDraftsRow drafts={[draft('injury')]} onOpen={() => {}} />);
    expect(h).toContain('1 safety note from a voice note'); expect(h).toContain('Open and follow up yourself');
    expect(h).not.toContain('Asha'); expect(h).not.toContain('knee');
  });
  it('drafts with no flag show only the Needs-you row, no safety row', () => {
    const h = renderToStaticMarkup(<VoiceDraftsRow drafts={[draft(null)]} onOpen={() => {}} />);
    expect(h).not.toContain('safety note'); expect(h).toContain('1 voice note draft to review');
  });
  it('no drafts shows nothing', () => { expect(renderToStaticMarkup(<VoiceDraftsRow drafts={[]} onOpen={() => {}} />)).toBe(''); });
});
