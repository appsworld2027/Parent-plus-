// Requirement 10.14: webpage engagement insights. Aggregate counts only (views, requests, top questions), shown only when there
// is at least one real event; no visitor identity anywhere. Pure summariser over one row per coach per day. Fictional data only.
import { describe, expect, it } from 'vitest';
import { loadPageStats, pageStats, PAGE_STATS_DAYS, QUESTION_LABELS, type PageDayRow } from '../../src/analytics';

const TODAY = '2026-12-14';
const row = (day: string, views = 0, requests = 0, questions: Record<string, number> = {}): PageDayRow => ({ day, views, requests, questions });

describe('10.14 page aggregates', () => {
  it('no rows, or only zero rows → not shown (never a "0 views" card)', () => {
    expect(pageStats([], { today: TODAY })).toMatchObject({ visible: false, views: 0, requests: 0, topQuestions: [], lines: [] });
    expect(pageStats([row(TODAY), row('2026-12-13')], { today: TODAY }).visible).toBe(false);
  });
  it('one real event is enough to show it', () => {
    const s = pageStats([row(TODAY, 1)], { today: TODAY });
    expect(s.visible).toBe(true);
    expect(s.lines).toEqual(['1 page view in the last 28 days']);
  });
  it('sums the window (today and the 27 days before), ignores older or future rows', () => {
    const s = pageStats([row(TODAY, 3, 1), row('2026-11-17', 2), row('2026-11-16', 50, 9), row('2026-12-15', 40)], { today: TODAY });
    expect(PAGE_STATS_DAYS).toBe(28);
    expect(s).toMatchObject({ visible: true, days: 28, views: 5, requests: 1 });
    expect(s.lines).toEqual(['5 page views in the last 28 days', '1 request to join']);
  });
  it('top questions: at most three, by count then label; known intents get plain labels, unknown keys are "Other questions"', () => {
    const s = pageStats([row(TODAY, 4, 2, { fees: 3, timings: 1, zz_unknown: 2 }), row('2026-12-10', 0, 0, { fees: 1, age: 2, location: 1 })], { today: TODAY });
    expect(s.topQuestions).toEqual([{ intent: 'fees', label: QUESTION_LABELS.fees, count: 4 }, { intent: 'age', label: QUESTION_LABELS.age, count: 2 },
      { intent: 'other', label: 'Other questions', count: 2 }]);
    expect(s.lines).toContain('Most asked: Fees (4), Age group (2), Other questions (2)');
    expect(s.lines).toContain('2 requests to join');
  });
  it('questions alone count as a real event', () => {
    expect(pageStats([row(TODAY, 0, 0, { trial: 1 })], { today: TODAY }).visible).toBe(true);
  });
  it('bad numbers fail closed to 0 (negative, NaN, Infinity, fractions floored, text) and never show NaN', () => {
    const bad = [{ day: TODAY, views: -5, requests: Number.NaN, questions: { fees: Number.POSITIVE_INFINITY, age: 2.7, timings: '3' as unknown as number } }];
    const s = pageStats(bad, { today: TODAY });
    expect(s).toMatchObject({ views: 0, requests: 0, topQuestions: [{ intent: 'age', label: 'Age group', count: 2 }] });
    expect(JSON.stringify(s)).not.toMatch(/NaN|Infinity/);
  });
  it('no visitor identity: extra row fields (ip, visitor, name, phone) never reach the output; output keys are a fixed set', () => {
    const leaky = [{ ...row(TODAY, 2), ip: '203.0.113.9', visitor_id: 'v-1', name: 'Fictional Parent', phone: '9876543210' } as PageDayRow];
    const s = pageStats(leaky, { today: TODAY });
    expect(Object.keys(s).sort()).toEqual(['days', 'lines', 'requests', 'topQuestions', 'views', 'visible']);
    expect(JSON.stringify(s)).not.toMatch(/203\.0|v-1|Fictional Parent|98765/);
  });
  it('a question key that is not a plain intent slug is counted as "Other questions", never echoed (no free text on screen)', () => {
    const s = pageStats([row(TODAY, 0, 0, { 'Call me on 98765 43210': 1, 'fees': 1 })], { today: TODAY });
    expect(JSON.stringify(s)).not.toMatch(/98765|Call me/);
    expect(s.topQuestions.map(q => q.intent)).toEqual(['fees', 'other']);
  });
  it('one row per day: duplicate days are summed, not double-shown', () => {
    expect(pageStats([row(TODAY, 1), row(TODAY, 2)], { today: TODAY }).views).toBe(3);
  });
});

describe('10.14 loader (owner-only rows; fail closed)', () => {
  const client = (res: { data?: unknown; error?: unknown }, calls: unknown[][] = []) => {
    const c: any = {}; for (const m of ['select', 'gte', 'order', 'limit']) c[m] = (...a: unknown[]) => { calls.push([m, ...a]); return c; };
    c.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: res.data ?? null, error: res.error ?? null }).then(ok);
    return { from: (t: string) => { calls.push(['from', t]); return c; } } as never;
  };
  it('reads only the counter columns for the 28-day window and summarises them', async () => {
    const calls: unknown[][] = [];
    const r = await loadPageStats(client({ data: [row(TODAY, 2, 1)] }, calls), TODAY);
    expect(r).toMatchObject({ ok: true, stats: { visible: true, views: 2, requests: 1 } });
    expect(calls).toContainEqual(['from', 'coach_page_daily_stats']);
    expect(calls).toContainEqual(['select', 'day, views, requests, questions']);
    expect(calls).toContainEqual(['gte', 'day', '2026-11-17']);
  });
  it('an error is "not shown", never a zero card', async () => {
    expect(await loadPageStats(client({ error: { message: 'offline' } }), TODAY)).toMatchObject({ ok: false, stats: { visible: false, lines: [] } });
  });
});
