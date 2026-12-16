// Product Analytics (module 32): public interface. 16.11 events (lane L4); 10.14 webpage aggregates (lane L4b: pure summariser and the
// owner-only loader).
export { countEvents, createTracker, PRODUCT_EVENTS, toPayload } from './events';
export type { ProductEvent, ProductPayload, Tracker, TrackerOptions, TrackerStats } from './events';
export { questionKeyForIntent, recordPageEvent, type PageEventClient } from './record';
export { pageStats, PAGE_STATS_DAYS, QUESTION_LABELS } from './pageStats';
export type { PageDayRow, PageStats, TopQuestion } from './pageStats';
export { loadPageStats } from './service';
export type { PageStatsClient } from './service';
export { connectAnalytics, createInsertSink, createTodayAnalytics, productEventFor } from './sink';
export type { EventRow } from './sink';
