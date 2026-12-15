// 16.11 Product analytics, in-app sink and event wiring (lane L1b, branch v4plus/home-journey-1). Fictional data only.
// The bridge maps the in-app event bus to the closed product event list; the sink writes the four allowed keys and nothing else.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from '../../src/experience/events';
import { createTracker } from '../../src/analytics';
import { connectAnalytics, createInsertSink, productEventFor } from '../../src/analytics/sink';

const COACH = '00000000-0000-0000-0000-000000000001';

describe('16.11 bus to product event mapping', () => {
  it('maps the five coach-useful bus events and ignores the rest', () => {
    expect(productEventFor({ type: 'PagePublished' })).toBe('page_published');
    expect(productEventFor({ type: 'PersonaChanged' })).toBe('persona_confirmed');
    expect(productEventFor({ type: 'RoadmapApproved', batchId: 'b', curriculumVersion: 1, pathVersion: 1 })).toBe('roadmap_approved');
    expect(productEventFor({ type: 'PlanApproved', sessionId: 's', version: 1 })).toBe('plan_approved');
    expect(productEventFor({ type: 'RosterChanged' })).toBeNull();
    expect(productEventFor({ type: 'unknown' } as never)).toBeNull();
  });
});

describe('16.11 connectAnalytics', () => {
  it('tracks a bus event with only the four allowed keys and stops after unsubscribe', () => {
    const bus = createEventBus(); const sent: unknown[][] = [];
    const tracker = createTracker({ send: b => { sent.push(b); }, batchSize: 1 });
    const off = connectAnalytics(bus, tracker, COACH);
    bus.emit({ type: 'PagePublished' });
    expect(sent).toEqual([[{ event: 'page_published', coachId: COACH }]]);
    off(); bus.emit({ type: 'PagePublished' });
    expect(sent).toHaveLength(1);
  });
  it('a bad coach id is rejected by the tracker, never thrown into the bus', () => {
    const bus = createEventBus(); const send = vi.fn();
    const tracker = createTracker({ send, batchSize: 1 });
    connectAnalytics(bus, tracker, 'Ananya +91 98765 43210');
    expect(bus.emit({ type: 'PagePublished' })).toEqual({ delivered: 1, failed: 0 });
    expect(send).not.toHaveBeenCalled(); expect(tracker.stats().rejected).toBe(1);
  });
  it('a throwing tracker never fails the bus', () => {
    const bus = createEventBus();
    connectAnalytics(bus, { track() { throw new Error('boom'); } } as never, COACH);
    expect(bus.emit({ type: 'PersonaChanged' })).toEqual({ delivered: 1, failed: 0 });
  });
});

describe('16.11 insert sink', () => {
  it('writes user_id, event, pack and card only', async () => {
    const insert = vi.fn(async () => ({ error: null }));
    const send = createInsertSink({ from: () => ({ insert }) });
    await send([{ event: 'card_opened', coachId: COACH, pack: 'drawing', card: 'tryThis' } as never, { event: 'today_opened', coachId: COACH }]);
    expect(insert).toHaveBeenCalledWith([
      { user_id: COACH, event: 'card_opened', pack: 'drawing', card: 'tryThis' },
      { user_id: COACH, event: 'today_opened', pack: null, card: null }]);
  });
  it('an insert error rejects so the tracker counts it as failed', async () => {
    const send = createInsertSink({ from: () => ({ insert: async () => ({ error: { message: 'x' } }) }) });
    await expect(send([{ event: 'today_opened', coachId: COACH }])).rejects.toThrow();
  });
  it('an empty batch does not call the database', async () => {
    const insert = vi.fn(); await createInsertSink({ from: () => ({ insert }) })([]);
    expect(insert).not.toHaveBeenCalled();
  });
});

describe('16.11 candidate SQL is additive and owner-insert-only', () => {
  const sql = readFileSync('supabase/candidates/202612151960_product_events.sql', 'utf8');
  it('creates one table with RLS, no select/update/delete grant, no child columns', () => {
    expect(sql).toMatch(/create table public\.product_events/);
    expect(sql).toMatch(/enable row level security/);
    expect(sql).toMatch(/grant insert \(user_id, event, pack, card\) on public\.product_events to authenticated/);
    expect(sql).not.toMatch(/grant (select|update|delete)/);
    expect(sql).not.toMatch(/drop table(?! public\.product_events)|alter table public\.(?!product_events)/);
    expect(sql).not.toMatch(/^\s+(student|child|name|phone|body|note|message|payload|meta)\w*\s/im);   // column names only
  });
});
