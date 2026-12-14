// Product Analytics, module 32 (16.11; MODULE-CONTRACTS section 2). Privacy-safe product events: the payload key set is
// exactly { event, coachId, pack?, card? }, every value from a closed list or an id pattern, so no child data, names,
// contact details or page text can be carried. Pure apart from the injected sink. No clock, no randomness: sampling is a
// deterministic hash of the coach id. Sends are batched and fire-and-forget: tracking never blocks or throws.
import { fnv1a, PACKS, type PackCode } from '../curriculum';
import { CARD_REGISTRY, type CardType } from '../experience';

export const PRODUCT_EVENTS = [
  // activation
  'first_batch_saved', 'persona_confirmed', 'page_draft_created',
  // discovery
  'card_shown', 'card_opened', 'card_dismissed',
  // useful actions
  'plan_opened', 'plan_approved', 'idea_saved', 'idea_tried', 'roadmap_approved', 'page_published',
  // retention
  'today_opened',
] as const;
export type ProductEvent = (typeof PRODUCT_EVENTS)[number];
export type ProductPayload = { event: ProductEvent; coachId: string; pack?: PackCode; card?: CardType };

const ID = /^[A-Za-z0-9_-]{1,64}$/;   // uuids and fixture ids; never spaces, @, + or free text
const CARDS = new Set<string>(CARD_REGISTRY.map(d => d.type));

// Builds the payload from the four allowed keys only; anything unknown or not id-shaped → null (dropped, never sent).
export function toPayload(input: ProductPayload): ProductPayload | null {
  if (!(PRODUCT_EVENTS as readonly string[]).includes(input.event)) return null;
  if (typeof input.coachId !== 'string' || !ID.test(input.coachId)) return null;
  if (input.pack !== undefined && !(input.pack in PACKS)) return null;
  if (input.card !== undefined && !CARDS.has(input.card)) return null;
  return { event: input.event, coachId: input.coachId, ...(input.pack ? { pack: input.pack } : {}), ...(input.card ? { card: input.card } : {}) };
}

export type TrackerOptions = { send: (batch: ProductPayload[]) => void | Promise<unknown>; batchSize?: number; sampleRate?: number; maxQueue?: number };
export type TrackerStats = { queued: number; sent: number; rejected: number; sampledOut: number; dropped: number; failed: number };

export function createTracker(opts: TrackerOptions) {
  const maxQueue = Math.max(1, Math.trunc(opts.maxQueue ?? 200));                 // memory bound wins over batch size
  const batchSize = Math.min(maxQueue, Math.max(1, Math.trunc(opts.batchSize ?? 20)));
  const rate = Math.min(1, Math.max(0, opts.sampleRate ?? 1));
  const queue: ProductPayload[] = [];
  const stats: TrackerStats = { queued: 0, sent: 0, rejected: 0, sampledOut: 0, dropped: 0, failed: 0 };
  const inSample = (coachId: string) => rate >= 1 || (rate > 0 && fnv1a(`analytics|${coachId}`) % 10_000 < rate * 10_000);
  const flush = () => {
    if (!queue.length) return;
    const batch = queue.splice(0, queue.length);
    stats.queued = 0;
    const failed = () => { stats.failed++; };
    try {
      const r = opts.send(batch);
      stats.sent += batch.length;
      if (r && typeof (r as Promise<unknown>).catch === 'function') (r as Promise<unknown>).catch(failed);
    } catch { failed(); }
  };
  return {
    track(input: ProductPayload): void {
      const p = toPayload(input);
      if (!p) { stats.rejected++; return; }
      if (!inSample(p.coachId)) { stats.sampledOut++; return; }
      queue.push(p);
      if (queue.length > maxQueue) stats.dropped += queue.splice(0, queue.length - maxQueue).length;
      stats.queued = queue.length;
      if (queue.length >= batchSize) flush();
    },
    flush,
    stats: (): TrackerStats => ({ ...stats }),
  };
}
export type Tracker = ReturnType<typeof createTracker>;

// In-app view for founders' metrics: counts per event only (no coach ids, no packs per coach).
export function countEvents(events: ProductPayload[]): Partial<Record<ProductEvent, number>> {
  const out: Partial<Record<ProductEvent, number>> = {};
  for (const e of events) out[e.event] = (out[e.event] ?? 0) + 1;
  return out;
}
