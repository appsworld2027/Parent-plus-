// @vitest-environment happy-dom
// V4+ W4 lane L12: "Your coaching at a glance" (requirements 5.07, 15.09 milestones; 5.08 progressive dashboard; 5.09
// time-saving estimator). Real engines (src/insights) with fictional fixtures; the screen adds no number of its own,
// shows no completion score, and renders nothing unless the personalised space is on.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contrastRatio, V4_THEME, themeFor } from '../../src/identity';
import { coachingGlance, dataInsights, milestones } from '../../src/insights';
import { overviewModel, type OverviewInput } from '../../src/insights/overview';
import { CoachingOverview } from '../../src/insights/ui';
import { copyClaimError } from '../../src/possibilities';
import { addDays, ananya, NOW, session, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
// Ten classes taught in November (completed, in the past), plus Ananya's upcoming schedule (9 classes a week).
const taught = Array.from({ length: 10 }, (_, i) => session('a1', addDays('2026-11-02', i * 2), '16:00', 60, 'completed'));
const base = (over: Partial<OverviewInput> = {}): OverviewInput => ({
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: [...taught, ...ananya.sessions],
  parentConnections: [{ connected_at: '2026-11-20T10:00:00Z' }], attendance: [], enrolments: [], fees: [], ...over,
});
// Five weeks of marked classes: 17 of 20 places present in the last 4 weeks.
const fiveWeeks = Array.from({ length: 5 }, (_, i) => ({ date: addDays('2026-11-09', i * 7), present: i === 0 ? 1 : i === 4 ? 2 : 5, marked: 5 }));
const html = (input: OverviewInput, enabled = true) => renderToStaticMarkup(<CoachingOverview enabled={enabled} theme={V4_THEME} input={input} />);
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

describe('flag (behind personalisedSpaceEnabled)', () => {
  it('renders nothing when the personalised space is off', () => {
    expect(html(base(), false)).toBe('');
  });
  it('renders the screen title when on', () => {
    expect(html(base())).toContain('Your coaching at a glance');
  });
});

describe('milestones (5.07, 15.09): real events only, no scores', () => {
  it('lists the milestones the engine found, each with the day it was reached', () => {
    const m = overviewModel(base());
    expect(m.milestones.map(x => x.title)).toEqual(['First class taught', '10 classes taught', 'First parent connected']);
    const t = text(html(base()));
    expect(t).toContain('First class taught · 2 Nov 2026');
    expect(t).toContain('10 classes taught · 20 Nov 2026');
    expect(t).toContain('First parent connected · 20 Nov 2026');
  });
  it('never shows a completion score, percentage or "to next" figure in the milestones card', () => {
    const m = overviewModel(base());
    const card = [m.milestonesTitle, ...m.milestones.map(x => x.line), m.milestonesEmpty ?? ''].join(' ');
    expect(card).not.toMatch(/%|to next|score|progress/i);
  });
  it('scheduled (future) classes are not milestones; with no real events it says so', () => {
    const m = overviewModel(base({ sessions: ananya.sessions, parentConnections: [] }));
    expect(m.milestones).toEqual([]);
    expect(text(html(base({ sessions: ananya.sessions, parentConnections: [] })))).toContain('Milestones appear from real events, never projections.');
  });
});

describe('progressive dashboard (5.08): only after 4 weeks of data', () => {
  it('under 4 weeks: shows when each insight will appear and no figure', () => {
    const t = text(html(base({ attendance: fiveWeeks.slice(2) })));
    expect(t).toContain('Attendance insights appear after 4 weeks of marked classes.');
    expect(t).toContain('Enrolment insights appear after 4 weeks of records.');
    expect(t).toContain('Fee insights appear after 4 weeks of records.');
    expect(t).not.toMatch(/\d+%/);
  });
  it('with 4+ weeks of attendance: shows the engine insight word for word', () => {
    const d = dataInsights({ now: NOW, attendance: fiveWeeks, enrolments: [], fees: [] });
    const t = text(html(base({ attendance: fiveWeeks })));
    expect(d.insights[0].body).toBe('85% of marked places were present over the last 4 weeks.');
    expect(t).toContain(d.insights[0].body);
    expect(t).not.toContain('Attendance insights appear after');
  });
});

describe('time-saving estimator (5.09): your estimate, your inputs', () => {
  let host: HTMLDivElement; let root: Root;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  const tap = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };

  it('starts at 0 minutes (no invented saving) and shows the inputs used, labelled "your estimate"', () => {
    const t = text(html(base()));
    expect(t).toContain('Your time, your estimate');
    expect(t).toContain('Enter the minutes you save per class to see your estimate.');
    expect(t).toContain('Minutes you save per class (you set this): 0');
    expect(t).toContain('Classes a week (from your schedule): 9');
  });
  it('the coach sets the minutes; the result is the engine text with the inputs', async () => {
    await act(async () => { root.render(<CoachingOverview enabled theme={V4_THEME} input={base()} />); });
    for (let i = 0; i < 5; i++) await tap('More minutes saved per class');
    expect(host.textContent).toContain('About 0.8 hours a week, by your estimate (5 minutes × 9 classes).');
    expect(host.textContent).toContain('Minutes you save per class (you set this): 5');
    await tap('Fewer minutes saved per class');
    expect(host.textContent).toContain('(4 minutes × 9 classes)');
  });
  it('cannot go below 0 or above 30 minutes', async () => {
    await act(async () => { root.render(<CoachingOverview enabled theme={V4_THEME} input={base()} />); });
    await tap('Fewer minutes saved per class');
    expect(host.textContent).toContain('(you set this): 0');
    await act(async () => { root.render(<CoachingOverview enabled theme={V4_THEME} input={base({ minutesPerClass: 30 })} />); });
    await tap('More minutes saved per class');
    expect(host.textContent).toContain('(you set this): 30');
  });
});

describe('honest copy, privacy and accessibility', () => {
  it('every number on the screen comes from the coach\'s own data or input (copyClaimError)', () => {
    const input = base({ attendance: fiveWeeks, minutesPerClass: 5 });
    const g = coachingGlance(input);
    const facts = [
      ...milestones(input).flatMap(m => [m.title, ...m.reachedOn.split('-').map(n => String(Number(n)))]), ...dataInsights(input).insights.map(i => i.body),
      String(g.weeklySessions), String(g.weeklyHours), '5', '0.8', '4',
    ];
    expect(copyClaimError(text(html(input)), facts)).toBeNull();
  });
  it('no child name or contact reaches the screen (aggregate counts only)', () => {
    const t = text(html(base({ attendance: fiveWeeks })));
    expect(t).not.toMatch(/@|\+91|Aarav|Diya/);
  });
  it('the stepper buttons are labelled and at least 44 px', () => {
    const h = html(base());
    for (const label of ['More minutes saved per class', 'Fewer minutes saved per class']) {
      expect(h).toMatch(new RegExp(`aria-label="${label}"[^>]*min-height:44px|min-height:44px[^>]*aria-label="${label}"`));
    }
  });
  it('text colours on the card surface meet 4.5:1 for the V4 look and every pack theme', () => {
    for (const theme of [V4_THEME, themeFor({ themeKey: 'peach' }), themeFor({ themeKey: 'lavender' }), themeFor({ themeKey: 'mint' })]) {
      expect(contrastRatio(theme.text, theme.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.muted, theme.surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// QA fix-first (P137 on #473 @a8760402): surviving mutations and the stale-data empty card.
describe('QA fixes: defaults, clamps, stale data, odd attendance (5.08, 5.09)', () => {
  let host: HTMLDivElement; let root: Root;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  const tap = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };

  it('the model starts the estimate at 0 minutes when the coach has set nothing', () => {
    expect(overviewModel(base()).estimate.minutesPerClass).toBe(0);
  });
  it('the minutes stop at 0: one tap below 0 then one tap up gives 1, not 0', async () => {
    await act(async () => { root.render(<CoachingOverview enabled theme={V4_THEME} input={base()} />); });
    await tap('Fewer minutes saved per class');
    await tap('More minutes saved per class');
    expect(host.textContent).toContain('(you set this): 1');
  });
  it('the minutes stop at 30: one tap above 30 then one tap down gives 29, not 30', async () => {
    await act(async () => { root.render(<CoachingOverview enabled theme={V4_THEME} input={base({ minutesPerClass: 30 })} />); });
    await tap('More minutes saved per class');
    await tap('Fewer minutes saved per class');
    expect(host.textContent).toContain('(you set this): 29');
  });
  it('old data only (nothing in the last 4 weeks): every kind still says something honest, never an empty card', () => {
    const stale = base({ attendance: [{ date: '2026-10-01', present: 3, marked: 5 }], fees: [{ due_on: '2026-10-01', paid: true }] });
    const m = overviewModel(stale);
    expect(m.insights).toEqual([]);
    expect(m.waiting).toEqual([
      'No classes were marked in the last 4 weeks.',
      'Enrolment insights appear after 4 weeks of records.',
      'No fees were due in the last 4 weeks.',
    ]);
    const t = text(html(stale));
    for (const line of m.waiting) expect(t).toContain(line);
  });
  it('more present than marked: never above 100%, and the screen says the records were adjusted', () => {
    const odd = base({ attendance: [...fiveWeeks.slice(0, 4), { date: '2026-12-07', present: 9, marked: 5 }] });
    const t = text(html(odd));
    for (const pct of t.match(/\d+%/g) ?? []) expect(Number(pct.slice(0, -1))).toBeLessThanOrEqual(100);
    expect(t).toContain('Some classes record more present than marked; counted as marked.');
  });
});
