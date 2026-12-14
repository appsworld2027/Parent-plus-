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

// coachId is personal data (it identifies a coach account): only a UUID is accepted, so phone numbers or name-like ids
// can never pass (QA #459). Event, pack and card must be own string keys of closed lists (no prototype keys, no objects).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EVENTS = new Set<string>(PRODUCT_EVENTS);
const CARDS = new Set<string>(CARD_REGISTRY.map(d => d.type));
const ownKey = (v: unknown, keys: Set<string>): v is string => typeof v === 'string' && keys.has(v);
const isPack = (v: unknown): v is PackCode => typeof v === 'string' && Object.hasOwn(PACKS, v);

// Builds the payload from the four allowed keys only. Each field is read exactly once into a local, checked, and the local
// copied (a getter cannot pass the check and then return text); the payload holds primitives only. Anything else → null.
export function toPayload(input: ProductPayload): ProductPayload | null {
  try {
    if (!input || typeof input !== 'object') return null;
    const event: unknown = input.event, coachId: unknown = input.coachId, pack: unknown = input.pack, card: unknown = input.card;
    if (!ownKey(event, EVENTS)) return null;
    if (typeof coachId !== 'string' || !UUID.test(coachId)) return null;
    if (pack !== undefined && !isPack(pack)) return null;
    if (card !== undefined && !ownKey(card, CARDS)) return null;
    const out: ProductPayload = { event: event as ProductEvent, coachId };
    if (pack !== undefined) out.pack = pack as PackCode;
    if (card !== undefined) out.card = card as CardType;
    return out;
  } catch { return null; }   // a throwing getter or Proxy trap is a rejected payload, never an error
}

export type TrackerOptions = { send: (batch: ProductPayload[]) => void | Promise<unknown>; batchSize?: number; sampleRate?: number; maxQueue?: number; maxInFlight?: number };
export type TrackerStats = { queued: number; inFlight: number; sent: number; rejected: number; sampledOut: number; dropped: number; failed: number };

export function createTracker(opts: TrackerOptions) {
  const maxQueue = Math.max(1, Math.trunc(opts.maxQueue ?? 200));                 // memory bound wins over batch size
  const batchSize = Math.min(maxQueue, Math.max(1, Math.trunc(opts.batchSize ?? 20)));
  const maxInFlight = Math.max(1, Math.trunc(opts.maxInFlight ?? 4));
  const rate = Math.min(1, Math.max(0, opts.sampleRate ?? 1));
  const queue: ProductPayload[] = [];
  const stats: TrackerStats = { queued: 0, inFlight: 0, sent: 0, rejected: 0, sampledOut: 0, dropped: 0, failed: 0 };
  const inSample = (coachId: string) => rate >= 1 || (rate > 0 && fnv1a(`analytics|${coachId}`) % 10_000 < rate * 10_000);
  // Sends at most maxInFlight batches at once; while that many are pending the queue waits (and, at maxQueue, drops the oldest).
  const flush = () => {
    if (!queue.length || stats.inFlight >= maxInFlight) return;
    const batch = queue.splice(0, queue.length);
    stats.queued = 0;
    let r: void | Promise<unknown>;
    try { r = opts.send(batch); } catch { stats.failed++; return; }
    let thenable = false;
    try { thenable = !!r && typeof (r as Promise<unknown>).then === 'function'; } catch { stats.failed++; return; }
    if (!thenable) { stats.sent += batch.length; return; }
    // A hostile or broken thenable (then() throws, or settles twice) must not leak an in-flight slot or throw into flush().
    stats.inFlight++;
    let settled = false;
    const settle = (ok: boolean) => { if (settled) return; settled = true; stats.inFlight--; if (ok) stats.sent += batch.length; else stats.failed++; };
    try { (r as Promise<unknown>).then(() => settle(true), () => settle(false)); } catch { settle(false); }
  };
  return {
    track(input: ProductPayload): void {
      try {
        const p = toPayload(input);
        if (!p) { stats.rejected++; return; }
        if (!inSample(p.coachId)) { stats.sampledOut++; return; }
        queue.push(p);
        if (queue.length > maxQueue) stats.dropped += queue.splice(0, queue.length - maxQueue).length;
        stats.queued = queue.length;
        if (queue.length >= batchSize) flush();
      } catch { stats.rejected++; }   // fire and forget: tracking never throws into the caller
    },
    flush,
    stats: (): TrackerStats => ({ ...stats }),
  };
}
export type Tracker = ReturnType<typeof createTracker>;

// In-app view for founders' metrics: counts per event only (no coach ids, no packs per coach).
export function countEvents(events: ProductPayload[]): Partial<Record<ProductEvent, number>> {
  const out = Object.create(null) as Partial<Record<ProductEvent, number>>;
  for (const e of events) out[e.event] = (out[e.event] ?? 0) + 1;
  return out;
}
