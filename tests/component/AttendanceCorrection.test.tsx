// Browserless render of the correction box (P5-2): empty, change, problem and busy states.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CorrectionBox, HistoryPanel } from '../../src/classes/AttendanceCorrection';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const box = (over: Partial<React.ComponentProps<typeof CorrectionBox>> = {}) => html(<CorrectionBox count={0} reason="" onReason={() => {}} onSubmit={() => {}} busy={false} {...over} />);

describe('CorrectionBox', () => {
  it('HIST-UI-01 nothing changed: no reason field and no save button', () => {
    const h = box(); expect(h).toContain('No saved marks changed yet.'); expect(h).not.toContain('Reason for the correction'); expect(h).not.toContain('Save correction');
  });
  it('HIST-UI-02 a change asks for a reason and the save button stays disabled until it is long enough', () => {
    const h = box({ count: 2 }); expect(h).toContain('2 saved marks will be corrected.'); expect(h).toContain('Reason for the correction');
    expect(box({ count: 2, reason: '' })).toMatch(/aria-disabled="true"/);
    expect(box({ count: 1, reason: 'Il' })).toContain('at least 3 characters');
    expect(box({ count: 1, reason: 'Parent called' })).not.toContain('at least 3 characters');
  });
  it('HIST-UI-03 while saving, the button says so', () => expect(box({ count: 1, reason: 'Parent called', busy: true })).toContain('Saving correction…'));
  it('HIST-UI-04 the history panel starts closed with a view button and no entries', () => {
    const h = html(<HistoryPanel academy="a" session="s" names={{}} timezone="Asia/Kolkata" />);
    expect(h).toContain('View attendance history'); expect(h).not.toContain('Loading history');
  });
});
