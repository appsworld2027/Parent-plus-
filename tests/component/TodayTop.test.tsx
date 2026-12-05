// v4 Today top block (docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html V.today): Run one-minute class, Timing clash, Speak feedback. Counts and class names only; no child text.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { OneMinuteCard, SpeakFeedbackCard, TimingClashRow } from '../../src/today/TodayTop';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
describe('Today top block', () => {
  it('Run one-minute class names the next class and says attendance comes first', () => {
    const h = renderToStaticMarkup(<OneMinuteCard next={{ id: 's1', label: '17:00', batchName: 'Clay Club' }} onRun={() => {}} />);
    expect(h).toContain('Clay Club'); expect(h).toContain('Run one-minute class'); expect(h).toContain('Attendance comes first');
  });
  it('no next class shows no card (never an empty button)', () => { expect(renderToStaticMarkup(<OneMinuteCard next={null} onRun={() => {}} />)).toBe(''); });
  it('Timing clash row shows only when something is warned, and only for roles that manage the week', () => {
    expect(renderToStaticMarkup(<TimingClashRow counts={{ clash: 0, travel: 0 }} onOpen={() => {}} />)).toBe('');
    expect(renderToStaticMarkup(<TimingClashRow counts={{ clash: 1, travel: 0 }} onOpen={() => {}} />)).toContain('Timing clash today');
    const t = renderToStaticMarkup(<TimingClashRow counts={{ clash: 0, travel: 2 }} onOpen={() => {}} />); expect(t).toContain('Short travel gap today'); expect(t).toContain('Check My Week');
  });
  it('Speak feedback card is the entry to the recorder', () => {
    const h = renderToStaticMarkup(<SpeakFeedbackCard onOpen={() => {}} />);
    expect(h).toContain('Speak your feedback'); expect(h).toContain('We split it by child. You approve.');
  });
});
