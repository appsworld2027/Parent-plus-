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
  it('VIS-01 #9 / FB19 C15 roadmap teaser: just "Explore your next 4 weeks" and an arrow (no kicker, no description)', () => {
    const h = html();
    expect(h).not.toContain('YOUR NEXT FOUR WEEKS');
    expect(h).toContain('Explore your next 4 weeks');
    expect(h).toContain('data-testid="roadmap-arrow"');
  });
  it('VIS-01 #7 / FB18 B next class: lean card with a forward arrow (decorative, hidden from screen readers); no calendar glyph', () => {
    const h = renderToStaticMarkup(<TodayFeed feed={{ ...composeFeed(buildContext(input())), ribbon: undefined }} onAction={() => {}} />);
    expect(h).not.toContain('data-testid="next-class-calendar"');
    expect(h).toContain('data-testid="next-class-arrow"');
  });
  it('VIS-01 #6/#15 "Got it" and "Not now" are small pill buttons, still 44 px tall and labelled', () => {
    const doc = new DOMParser().parseFromString(html({ onDismiss: () => {} }), 'text/html');
    const pills = [...doc.querySelectorAll('[data-testid="card-pill-action"]')];
    expect(pills.length).toBeGreaterThan(0);
    // The tap target is the labelled button around each pill: at least 44 px tall; the pill inside shows the visible text.
    const target = (pill: Element) => pill.closest('[aria-label]') as HTMLElement;
    const minHeight = (el: HTMLElement) => parseFloat(el.style.minHeight);
    for (const pill of pills) {
      expect(minHeight(target(pill))).toBeGreaterThanOrEqual(44);
      expect(pill.textContent!.trim()).toMatch(/^(Got it|Not now)$/);
    }
    const gotIt = pills.filter(p => p.textContent!.trim() === 'Got it');
    expect(gotIt).toHaveLength(1); // the first-batch card
    expect(target(gotIt[0]).getAttribute('aria-label')).toBe('Got it');
    expect(pills.some(p => p.textContent!.trim() === 'Not now' && /^Not now: .+/.test(target(p).getAttribute('aria-label') ?? ''))).toBe(true);
  });
});
