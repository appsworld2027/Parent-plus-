// W2.4 insights screen (src/space/InsightsScreen.tsx) against the V4+ prototype "Your coaching at a glance".
// Requirement IDs: 5.05 (weekday bars), 5.06 (batch comparison). Scheduled time only; no demand or availability wording.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { coachingGlance } from '../../src/insights';
import { InsightsScreen } from '../../src/space/ui';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const glance = coachingGlance({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });

describe('insights screen', () => {
  it('shows the header, metrics, scheduled teaching time, the week bars and the batch comparison in prototype order', () => {
    const t = text(renderToStaticMarkup(<InsightsScreen glance={glance} />));
    const order = ['Your coaching at a glance', '|3|Batches', `|${glance.weeklySessions}|Weekly classes`, `|${glance.monthlyAverageSessions}|Avg. monthly`,
      'SCHEDULED TEACHING TIME', `${glance.annualHours} hours`, `Your potential scheduled teaching time over 52 weeks. ${glance.weeklyHours} hours a week.`,
      'Mon', 'Sun', 'Batch comparison', 'Little Strokes 4 PM', 'Monday, Wednesday, Friday · 16:00 · 60 min', '3× a week'];
    let at = -1; for (const s of order) { const i = t.indexOf(s); expect(i, s).toBeGreaterThan(at); at = i; }
  });
  it('5.05 every weekday bar has an accessible label with its class count', () => {
    const h = renderToStaticMarkup(<InsightsScreen glance={glance} />);
    expect(h).toContain('aria-label="Monday: 3 classes"');
    expect(h).toContain('aria-label="Tuesday: no classes"');
    expect(h).toContain('aria-label="Sunday: no classes"');
  });
  it('5.06 one row per batch', () => {
    const t = text(renderToStaticMarkup(<InsightsScreen glance={glance} />));
    for (const b of ananya.batches) expect(t).toContain(b.name);
  });
  it('empty schedule: no comparison, an invitation to add a batch, and never the word availability', () => {
    const empty = coachingGlance({ batches: [], sessions: [], now: NOW, timezone: TZ });
    const t = text(renderToStaticMarkup(<InsightsScreen glance={empty} />));
    expect(t).toContain('Add your first batch to see your week.');
    expect(t).not.toContain('Batch comparison');
    expect(t.toLowerCase()).not.toContain('availab');
  });
});
