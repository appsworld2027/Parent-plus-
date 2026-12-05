// S-14 (CP-G4, R-G5, R-G6): an approved update for an unconnected family is Held up to 30 days, Delivered on connect, Expired after; nothing is delivered after disconnect.
// Unit seam: the shared contracts src/contracts/heldUpdate.ts, updateDelivery.ts, notificationPayload.ts. Expectations come from PM pack 07-prd R-G5/R-G6 and 08-rules (held update 30 days).
import { describe, expect, it } from 'vitest';
import { buildNotificationPayload, canTransition, createDeliveryRecord, createHeldUpdate, deliverHeldUpdate, expireHeldUpdates, heldUpdateStatus, HELD_UPDATE_DAYS, transitionDelivery } from '../../../../src/contracts';

const DAY0 = '2026-12-01T10:00:00Z';
const at = (days: number, extraMs = 0) => new Date(Date.parse(DAY0) + days * 86_400_000 + extraMs).toISOString();
const held = (idn = 'h1', when = DAY0) => createHeldUpdate({ id: idn, updateId: `u-${idn}`, childId: 'ria' }, when);

describe('S-14 held update lifetime', () => {
  it('S-14 T1 the hold is 30 days and expires_at is exactly 30 days after approval', () => {
    expect(HELD_UPDATE_DAYS).toBe(30); expect(held().expiresAt).toBe('2026-12-31T10:00:00.000Z');
  });
  it('S-14 T2 connecting on day 29 delivers it (status Held before, Delivered after, delivered_at set)', () => {
    const h = held(); expect(heldUpdateStatus(h, at(29))).toBe('held');
    const d = deliverHeldUpdate(h, at(29)); expect(d.deliveredAt).toBe(at(29)); expect(heldUpdateStatus(d, at(60))).toBe('delivered');
  });
  it('S-14 T3 connecting on day 31 delivers nothing: status Expired and delivery throws "Held update expired"', () => {
    const h = held(); expect(heldUpdateStatus(h, at(31))).toBe('expired'); expect(() => deliverHeldUpdate(h, at(31))).toThrow('Held update expired');
  });
  it('S-14 T4 boundary: 29d 23h 59m 59s is still Held; exactly day 30 is Expired (Held means strictly less than 30 days)', () => {
    const h = held(); expect(heldUpdateStatus(h, at(30, -1000))).toBe('held'); expect(heldUpdateStatus(h, at(30))).toBe('expired');
  });
  it('S-14 T5 a delivered update cannot be delivered twice', () => {
    const d = deliverHeldUpdate(held(), at(1)); expect(() => deliverHeldUpdate(d, at(2))).toThrow('Held update already delivered');
  });
  it('S-14 T6 the coach list of expired updates holds only the expired ones, each once', () => {
    const a = held('a', DAY0), b = held('b', at(10)), c = deliverHeldUpdate(held('c', DAY0), at(5));
    expect(expireHeldUpdates([a, b, c], at(31)).map(h => h.id)).toEqual(['a']); expect(expireHeldUpdates([a, b, c], at(41)).map(h => h.id)).toEqual(['a', 'b']);
  });
  it('S-14 T7 a timestamp without a zone or with junk is refused, never guessed', () => {
    for (const bad of ['2026-12-01 10:00', '2026-12-01T10:00', 'tomorrow', '']) expect(() => held('x', bad)).toThrow('Invalid timestamp');
  });
});

describe('S-14 delivery states and disconnect', () => {
  const r = () => createDeliveryRecord({ id: 'd1', updateId: 'u1', childId: 'ria', coachId: 'c1', kind: 'feedback', held: true }, DAY0);
  it('S-14 T8 a held delivery has heldAt, no sentAt; connecting sends it (Held -> Sent) and keeps heldAt', () => {
    expect(r()).toMatchObject({ state: 'held', heldAt: DAY0.replace('Z', '.000Z'), sentAt: null });
    const sent = transitionDelivery(r(), 'sent', at(2)); expect(sent).toMatchObject({ state: 'sent', sentAt: at(2), heldAt: DAY0.replace('Z', '.000Z') });
  });
  it('S-14 T9 after disconnect (Held -> Withdrawn) it can never be sent or read again', () => {
    const w = transitionDelivery(r(), 'withdrawn', at(3)); expect(w.state).toBe('withdrawn');
    for (const to of ['sent', 'read', 'held'] as const) expect(() => transitionDelivery(w, to, at(4))).toThrow('Illegal delivery transition withdrawn');
    expect(canTransition('held', 'read')).toBe(false);
  });
  it('S-14 T10 a held record carries identifiers and times only: no text, name or media field', () => {
    expect(Object.keys(r()).sort()).toEqual(['childId', 'coachId', 'heldAt', 'id', 'kind', 'readAt', 'sentAt', 'state', 'updateId', 'withdrawnAt']);
    expect(Object.keys(held()).sort()).toEqual(['childId', 'deliveredAt', 'expiresAt', 'heldAt', 'id', 'updateId']);
  });
  it('S-14 T11 push is content-free for a held or delivered update: the only payload is "New update from your coach"', () => {
    expect(buildNotificationPayload()).toEqual({ title: 'Parent Plus', body: 'New update from your coach', url: '/parent' });
    expect(JSON.stringify(buildNotificationPayload())).not.toMatch(/Ria|feedback|held/i);
  });
});
