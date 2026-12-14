// 16.11 Product analytics (MODULE-CONTRACTS section 2, module 32): privacy-safe product events. Payload key set is exactly
// { event, coachId, pack?, card? }; no child data, names, counts of children or page text can be carried. Sampling is
// deterministic per coach (no randomness); sends are batched and fire-and-forget (a failing sink never blocks or throws).
// Imports ONLY src/analytics/index.ts. Fictional data only. Lane L4 (P128), branch v4plus/w5-analytics.
import { describe, expect, it } from 'vitest';
import { countEvents, createTracker, PRODUCT_EVENTS, toPayload, type ProductPayload } from '../../src/analytics';

const ok = { event: 'card_opened', coachId: 'coach-ananya', pack: 'drawing', card: 'tryThis' } as const;

describe('16.11 payload: exactly the four allowed keys, closed values', () => {
  it('keeps only event, coachId, pack and card', () => {
    const p = toPayload({ ...ok, childName: 'Riya', pageText: 'Hello parents', studentCount: 12 } as never)!;
    expect(Object.keys(p).sort()).toEqual(['card', 'coachId', 'event', 'pack']);
    expect(p).toEqual(ok);
    expect(Object.keys(toPayload({ event: 'today_opened', coachId: 'c1' })!)).toEqual(['event', 'coachId']);
  });
  it('rejects an unknown event, pack or card, and a coach id that is not an id (names or text never pass)', () => {
    expect(toPayload({ ...ok, event: 'child_report_viewed' as never })).toBeNull();
    expect(toPayload({ ...ok, pack: 'karate' as never })).toBeNull();
    expect(toPayload({ ...ok, card: 'riya' as never })).toBeNull();
    for (const coachId of ['Ananya Rao', 'ananya@example.com', '+91 98xxxxxx', '', 'x'.repeat(65)]) expect(toPayload({ ...ok, coachId })).toBeNull();
    expect(toPayload({ ...ok, coachId: '7b0f1c2e-3d4a-4b5c-9d6e-7f8091a2b3c4' })).not.toBeNull();
  });
  it('covers activation, discovery, useful actions and retention', () => {
    for (const e of ['first_batch_saved', 'card_shown', 'card_opened', 'card_dismissed', 'plan_approved', 'idea_saved', 'page_published', 'today_opened'])
      expect(PRODUCT_EVENTS).toContain(e);
  });
});

describe('16.11 tracker: batched, sampled, fire and forget', () => {
  it('batches: nothing is sent until the batch is full, then one send with the payloads in order', () => {
    const sent: ProductPayload[][] = [];
    const t = createTracker({ send: b => { sent.push(b); }, batchSize: 3 });
    t.track({ event: 'today_opened', coachId: 'c1' }); t.track({ event: 'card_shown', coachId: 'c1', card: 'nextClass' });
    expect(sent).toEqual([]);
    t.track({ event: 'card_opened', coachId: 'c1', card: 'nextClass' });
    expect(sent).toHaveLength(1);
    expect(sent[0].map(e => e.event)).toEqual(['today_opened', 'card_shown', 'card_opened']);
    t.track({ event: 'today_opened', coachId: 'c1' });
    t.flush();
    expect(sent).toHaveLength(2);
    t.flush();
    expect(sent).toHaveLength(2);                                    // empty flush sends nothing
  });
  it('a rejected payload is dropped and counted, never sent', () => {
    const sent: ProductPayload[][] = [];
    const t = createTracker({ send: b => { sent.push(b); }, batchSize: 1 });
    t.track({ event: 'today_opened', coachId: 'Ananya Rao' });
    expect(sent).toEqual([]);
    expect(t.stats()).toMatchObject({ rejected: 1, sent: 0 });
  });
  it('fire and forget: a throwing or rejecting sink never throws to the caller; failures are counted', async () => {
    const t = createTracker({ send: () => { throw new Error('down'); }, batchSize: 1 });
    expect(() => t.track({ event: 'today_opened', coachId: 'c1' })).not.toThrow();
    const a = createTracker({ send: () => Promise.reject(new Error('offline')), batchSize: 1 });
    expect(() => a.track({ event: 'today_opened', coachId: 'c1' })).not.toThrow();
    await Promise.resolve(); await Promise.resolve();
    expect(t.stats().failed).toBe(1);
    expect(a.stats().failed).toBe(1);
  });
  it('sampling is deterministic per coach: same coach always in or always out; 0 sends none, 1 sends all', () => {
    const run = (rate: number, coachId: string) => { const sent: ProductPayload[][] = []; const t = createTracker({ send: b => { sent.push(b); }, batchSize: 1, sampleRate: rate }); t.track({ event: 'today_opened', coachId }); return sent.length; };
    const coaches = Array.from({ length: 200 }, (_, i) => `coach-${i}`);
    expect(coaches.every(c => run(0, c) === 0)).toBe(true);
    expect(coaches.every(c => run(1, c) === 1)).toBe(true);
    const half = coaches.map(c => run(0.5, c));
    expect(coaches.map(c => run(0.5, c))).toEqual(half);
    const share = half.reduce((a, b) => a + b, 0) / coaches.length;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.7);
  });
  it('the queue is bounded: a batch size above maxQueue is clamped, so at most maxQueue events wait and none is lost', () => {
    const sent: ProductPayload[][] = [];
    const t = createTracker({ send: b => { sent.push(b); }, batchSize: 1000, maxQueue: 5 });
    for (let i = 0; i < 8; i++) { t.track({ event: 'today_opened', coachId: 'c1' }); expect(t.stats().queued).toBeLessThanOrEqual(5); }
    expect(sent.map(b => b.length)).toEqual([5]);
    expect(t.stats()).toMatchObject({ queued: 3, sent: 5, dropped: 0 });
  });
});

describe('16.11 in-app view: counts only', () => {
  it('countEvents returns counts per event and never a coach id', () => {
    const c = countEvents([{ event: 'today_opened', coachId: 'c1' }, { event: 'today_opened', coachId: 'c2' }, { event: 'card_opened', coachId: 'c1', card: 'tryThis' }]);
    expect(c).toEqual({ today_opened: 2, card_opened: 1 });
    expect(JSON.stringify(c)).not.toMatch(/c1|c2/);
  });
});
