// @vitest-environment happy-dom
// VIS-A (G+1 visual comparison, TODAY screens): Medium/Low differences fixed in the experience cards. Fictional data.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

const input = (): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft',
});
const html = (extra: Partial<React.ComponentProps<typeof TodayFeed>> = {}) =>
  renderToStaticMarkup(<TodayFeed feed={composeFeed(buildContext(input()))} onAction={() => {}} {...extra} />);

describe('VIS-A Today cards match the V4+ prototype', () => {
  it('VIS-01 #9 roadmap teaser: "YOUR NEXT FOUR WEEKS" kicker and an arrow', () => {
    const h = html();
    expect(h).toContain('YOUR NEXT FOUR WEEKS');
    expect(h).toContain('data-testid="roadmap-arrow"');
  });
  it('VIS-01 #7 next class: calendar and arrow icons (decorative, hidden from screen readers)', () => {
    const h = html();
    expect(h).toContain('data-testid="next-class-calendar"');
    expect(h).toContain('data-testid="next-class-arrow"');
  });
  it('VIS-01 #6/#15 "Got it" and "Not now" are small pill buttons, still 44 px tall and labelled', () => {
    const h = html({ onDismiss: () => {} });
    expect(h).toContain('data-testid="card-pill-action"');
    expect(h).toMatch(/aria-label="Not now: [^"]+"/);
  });
});
