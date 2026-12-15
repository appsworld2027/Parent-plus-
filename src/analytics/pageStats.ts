// Requirement 10.14: webpage engagement insights (module 32, Product Analytics). Pure: summarises the coach's own daily counters
// (public.coach_page_daily_stats, one row per coach per day) into totals for the last 28 days. Aggregate counts only; shown only when
// there is at least one real event; no visitor identity is read or returned (output keys are a fixed set). No clock: the caller passes
// `today` (YYYY-MM-DD, India date, the same day the server counts in).
export type PageDayRow = { day: string; views: number; requests: number; questions: Record<string, number> };
export type TopQuestion = { intent: string; label: string; count: number };
export type PageStats = { visible: boolean; days: number; views: number; requests: number; topQuestions: TopQuestion[]; lines: string[] };

export const PAGE_STATS_DAYS = 28;
export const QUESTION_LABELS: Record<string, string> = {
  fees: 'Fees', timings: 'Class timings', age: 'Age group', location: 'Location', trial: 'Trial class', batch: 'Batches', other: 'Other questions',
};
const SLUG = /^[a-z][a-z_]{0,31}$/;
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const dayMinus = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

export function pageStats(rows: PageDayRow[], opts: { today: string; days?: number }): PageStats {
  const days = opts.days ?? PAGE_STATS_DAYS, from = dayMinus(opts.today, days - 1);
  let views = 0, requests = 0;
  const qs = new Map<string, number>();
  for (const r of rows ?? []) {
    if (typeof r?.day !== 'string' || r.day < from || r.day > opts.today) continue;
    views += count(r.views); requests += count(r.requests);
    for (const [k, v] of Object.entries(r.questions ?? {})) {
      const n = count(v); if (!n) continue;
      const key = SLUG.test(k) && k in QUESTION_LABELS ? k : 'other';  // never echo a key we do not know (no free text on screen)
      qs.set(key, (qs.get(key) ?? 0) + n);
    }
  }
  const topQuestions = [...qs].map(([intent, n]) => ({ intent, label: QUESTION_LABELS[intent], count: n }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, 3);
  const asked = [...qs.values()].reduce((a, b) => a + b, 0);
  const visible = views + requests + asked > 0;
  const lines = !visible ? [] : [
    ...(views ? [`${plural(views, 'page view', 'page views')} in the last ${days} days`] : []),
    ...(requests ? [plural(requests, 'request to join', 'requests to join')] : []),
    ...(topQuestions.length ? [`Most asked: ${topQuestions.map(q => `${q.label} (${q.count})`).join(', ')}`] : []),
  ];
  return { visible, days, views, requests, topQuestions, lines };
}
