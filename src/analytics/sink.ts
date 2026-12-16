// 16.11 in-app sink and wiring (lane L1b). Maps the in-app event bus to the closed product event list and writes batches to the
// owner-insert-only table public.product_events (candidate under candidates/202612151960_product_events.sql, NOT APPLIED).
// No database import: the caller passes the client. Nothing here can carry child data, names or text (payload is the 4 keys).
import type { ExperienceEvent } from '../experience';
import { createTracker, type ProductEvent, type ProductPayload, type Tracker, type TrackerStats } from './events';
import type { PackCode } from '../curriculum';
import type { CardType } from '../experience';

const MAP: Partial<Record<ExperienceEvent['type'], ProductEvent>> = {
  PagePublished: 'page_published', PersonaChanged: 'persona_confirmed'  /* intent: any saved persona change counts as a confirmation (D-V4P-L1b-01) */, RoadmapApproved: 'roadmap_approved', PlanApproved: 'plan_approved',
};
export function productEventFor(e: ExperienceEvent): ProductEvent | null {
  const t = (e as { type?: unknown } | null)?.type;
  return typeof t === 'string' && Object.hasOwn(MAP, t) ? MAP[t as ExperienceEvent['type']] ?? null : null;
}

type BusLike = { on(type: ExperienceEvent['type'], fn: (e: ExperienceEvent) => void): () => void };
// Subscribes to the mapped bus events and tracks them. Fire and forget: a tracker failure never reaches the bus.
export function connectAnalytics(bus: BusLike, tracker: Pick<Tracker, 'track'>, coachId: string): () => void {
  const offs = (Object.keys(MAP) as ExperienceEvent['type'][]).map(type => bus.on(type, e => {
    const event = productEventFor(e);
    if (!event) return;
    try { tracker.track({ event, coachId }); } catch { /* never block the app */ }
  }));
  return () => { for (const off of offs) off(); };
}

type InsertClient = { from(table: 'product_events'): { insert(rows: unknown[]): PromiseLike<{ error: { message?: string } | null }> } };
export type EventRow = { user_id: string; event: ProductEvent; pack: string | null; card: string | null };
// Tracker send function: rejects on a database error so the tracker counts the batch as failed (never retried with child data).
export function createInsertSink(client: InsertClient): (batch: ProductPayload[]) => Promise<void> {
  return async batch => {
    if (!batch.length) return;
    const rows: EventRow[] = batch.map(p => ({ user_id: p.coachId, event: p.event, pack: p.pack ?? null, card: p.card ?? null }));
    const { error } = await client.from('product_events').insert(rows);
    if (error) throw new Error('product_events insert failed');
  };
}

// Today call sites (16.11): one tracker per signed-in coach, flushed on a timer and when Today unmounts. `track` takes the closed
// event, an optional card type and pack; anything outside the closed lists is rejected by toPayload (never thrown).
export function createTodayAnalytics(client: InsertClient, userId: string, intervalMs = 10_000) {
  const tracker = createTracker({ send: createInsertSink(client) });
  let timer: ReturnType<typeof setInterval> | undefined = setInterval(() => tracker.flush(), intervalMs);
  return {
    track(event: ProductEvent, card?: CardType, pack?: string): void {
      try { tracker.track({ event, coachId: userId, ...(card ? { card } : {}), ...(pack ? { pack: pack as PackCode } : {}) }); } catch { /* never block the app */ }
    },
    stats: (): TrackerStats => tracker.stats(),
    stop(): void { if (timer) { clearInterval(timer); timer = undefined; } try { tracker.flush(); } catch { /* ignore */ } },
  };
}
