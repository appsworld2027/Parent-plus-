// Product Analytics (module 32): public interface. 10.14 webpage aggregates (pure summariser and the owner-only loader).
export { pageStats, PAGE_STATS_DAYS, QUESTION_LABELS } from './pageStats';
export type { PageDayRow, PageStats, TopQuestion } from './pageStats';
export { loadPageStats } from './service';
export type { PageStatsClient } from './service';
