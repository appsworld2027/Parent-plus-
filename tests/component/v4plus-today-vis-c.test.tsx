// @vitest-environment happy-dom
// VIS-C (lane P201, G+1 comparison Medium/Low rows): personalised Today copy and chrome that follow the V4+ prototype.
// Flag-on screens only (src/experience renders behind personalisedSpace); the V4 Today is not touched.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildContext, composeFeed, type ContextInput, type Feed } from '../../src/experience';
import { clock12 } from '../../src/experience/context';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const feedOf = (over: Partial<ContextInput> = {}) => composeFeed(buildContext(input(over)));
const html = (feed: Feed, extra: Partial<React.ComponentProps<typeof TodayFeed>> = {}) => renderToStaticMarkup(<TodayFeed feed={feed} onAction={() => {}} {...extra} />);

describe('VIS-01 #7: next-class time reads 4:00 PM, not 16:00', () => {
  it('clock12 converts the trailing 24-hour time only', () => {
    expect(clock12('Monday, 14 Dec · 16:00')).toBe('Monday, 14 Dec · 4:00 PM');
    expect(clock12('Tuesday, 15 Dec · 09:05')).toBe('Tuesday, 15 Dec · 9:05 AM');
    expect(clock12('Sunday, 20 Dec · 00:30')).toBe('Sunday, 20 Dec · 12:30 AM');
    expect(clock12('Sunday, 20 Dec · 12:00')).toBe('Sunday, 20 Dec · 12:00 PM');
    expect(clock12('Your schedule will appear here shortly')).toBe('Your schedule will appear here shortly');
  });
  it('the Today next-class card uses the 12-hour time', () => {
    const h = html(feedOf());
    expect(h).toContain('Monday, 14 Dec · 4:00 PM · Little Strokes 4 PM');
    expect(h).not.toContain('· 16:00');
  });
});

describe('VIS-01 #9: roadmap teaser kicker', () => {
  it('shows "YOUR NEXT FOUR WEEKS" above the title; the title stays the spec 3.06 wording', () => {
    const h = html(feedOf());
    expect(h).toContain('YOUR NEXT FOUR WEEKS');
    expect(h).toContain('A month of creativity awaits');
  });
});

describe('VIS-01 #6 and #15: "Got it" and "Not now" are small pills', () => {
  it('Got it is a pill (rounded, filled) and keeps its 44 px target and label', () => {
    const h = html(feedOf(), { onDismiss: () => {} });
    const m = h.match(/aria-label="Got it"[^>]*>(.*?)<\/button>/);
    expect(m).not.toBeNull();
    expect(m![0]).toContain('min-height:44px');
    expect(m![1]).toMatch(/border-top-left-radius:999px/);
  });
  it('Not now is a pill too', () => {
    const h = html(feedOf({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-10T00:00:00Z' } }), { onDismiss: () => {} });
    const m = h.match(/aria-label="Not now: [^"]*"[^>]*>(.*?)<\/button>/);
    expect(m).not.toBeNull();
    expect(m![1]).toMatch(/border-top-left-radius:999px/);
  });
});
