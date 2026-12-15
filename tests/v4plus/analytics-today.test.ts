// P161 (16.11 call sites): the Today analytics helper batches card events, flushes on a timer and on stop, writes only the four
// allowed keys, and never throws on a bad value or a failing insert.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTodayAnalytics } from '../../src/analytics';

const UID = '123e4567-e89b-42d3-a456-426614174000';
const fake = (error: { message?: string } | null = null) => {
  const rows: Record<string, unknown>[] = [];
  const client = { from: (_t: 'product_events') => ({ insert: async (r: unknown[]) => { rows.push(...(r as Record<string, unknown>[])); return { error }; } }) };
  return { client, rows };
};
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('createTodayAnalytics', () => {
  it('flushes queued events on the timer with exactly the closed row keys', async () => {
    const { client, rows } = fake();
    const a = createTodayAnalytics(client, UID, 1000);
    a.track('today_opened'); a.track('card_shown', 'tryThis', 'drawing');
    expect(rows).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(rows).toEqual([{ user_id: UID, event: 'today_opened', pack: null, card: null }, { user_id: UID, event: 'card_shown', pack: 'drawing', card: 'tryThis' }]);
    a.stop();
  });
  it('stop flushes what is left and ends the timer', async () => {
    const { client, rows } = fake();
    const a = createTodayAnalytics(client, UID, 1000);
    a.track('card_opened', 'page'); a.stop();
    await vi.advanceTimersByTimeAsync(0);
    expect(rows).toHaveLength(1);
    a.track('card_opened', 'page'); await vi.advanceTimersByTimeAsync(5000);
    expect(rows).toHaveLength(1);
  });
  it('rejects unknown cards, packs and non-UUID ids silently (nothing written, nothing thrown)', async () => {
    const { client, rows } = fake();
    const a = createTodayAnalytics(client, UID, 1000);
    expect(() => { a.track('card_shown', 'Riya Sharma' as never, 'drawing'); a.track('card_shown', 'page', 'not-a-pack'); }).not.toThrow();
    const bad = createTodayAnalytics(client, 'Riya 9876543210', 1000); bad.track('today_opened');
    await vi.advanceTimersByTimeAsync(1000);
    expect(rows).toHaveLength(0);
    a.stop(); bad.stop();
  });
  it('a failing insert is counted, never thrown', async () => {
    const { client } = fake({ message: 'relation "product_events" does not exist' });
    const a = createTodayAnalytics(client, UID, 1000);
    a.track('today_opened');
    await expect(vi.advanceTimersByTimeAsync(1000)).resolves.not.toThrow();
    expect(a.stats().failed).toBe(1);
    a.stop();
  });
});
