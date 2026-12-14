// Product Analytics (module 32): public interface. 16.11 events now; 10.14 page aggregates follow (needs W3.0 snapshots).
export { countEvents, createTracker, PRODUCT_EVENTS, toPayload } from './events';
export type { ProductEvent, ProductPayload, Tracker, TrackerOptions, TrackerStats } from './events';
