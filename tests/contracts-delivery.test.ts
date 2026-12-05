import { describe, expect, it } from 'vitest';
import { canTransition, createDeliveryRecord, transitionDelivery, DELIVERY_STATES } from '../src/contracts/updateDelivery';
import { HELD_UPDATE_DAYS, createHeldUpdate, heldUpdateStatus, deliverHeldUpdate, expireHeldUpdates } from '../src/contracts/heldUpdate';

const T0 = '2026-12-05T10:00:00.000Z';
const base = { id: 'd1', updateId: 'u1', childId: 'c1', coachId: 'k1', kind: 'feedback' as const };

describe('UpdateDeliveryRecord', () => {
  it('starts sent with sentAt and no read time', () => {
    const r = createDeliveryRecord(base, T0);
    expect(r.state).toBe('sent'); expect(r.sentAt).toBe(T0); expect(r.readAt).toBeNull(); expect(r.withdrawnAt).toBeNull();
  });
  it('allows only sent|held -> read, sent|held -> withdrawn, held -> sent', () => {
    expect(DELIVERY_STATES).toEqual(['sent', 'held', 'read', 'withdrawn']);
    expect(canTransition('held', 'sent')).toBe(true);
    expect(canTransition('sent', 'read')).toBe(true);
    expect(canTransition('sent', 'withdrawn')).toBe(true);
    expect(canTransition('read', 'sent')).toBe(false);
    expect(canTransition('withdrawn', 'read')).toBe(false);
    expect(canTransition('read', 'withdrawn')).toBe(false);
  });
  it('transition sets timestamps and refuses illegal moves without mutating', () => {
    const r = createDeliveryRecord(base, T0);
    const read = transitionDelivery(r, 'read', '2026-12-05T11:00:00.000Z');
    expect(read.state).toBe('read'); expect(read.readAt).toBe('2026-12-05T11:00:00.000Z'); expect(r.state).toBe('sent');
    expect(() => transitionDelivery(read, 'sent', T0)).toThrow(/illegal/i);
    expect(transitionDelivery(r, 'withdrawn', T0).withdrawnAt).toBe(T0);
  });
  it('rejects bad timestamps', () => { expect(() => createDeliveryRecord(base, 'not-a-date')).toThrow(); });
});

describe('HeldUpdate', () => {
  it('holds for exactly 30 days', () => {
    expect(HELD_UPDATE_DAYS).toBe(30);
    const h = createHeldUpdate({ id: 'h1', updateId: 'u1', childId: 'c1' }, T0);
    expect(h.expiresAt).toBe('2027-01-04T10:00:00.000Z'); expect(h.deliveredAt).toBeNull();
  });
  it('status: held until expiry, expired at and after expiry, delivered when delivered', () => {
    const h = createHeldUpdate({ id: 'h1', updateId: 'u1', childId: 'c1' }, T0);
    expect(heldUpdateStatus(h, '2027-01-04T09:59:59.999Z')).toBe('held');
    expect(heldUpdateStatus(h, '2027-01-04T10:00:00.000Z')).toBe('expired');
    const d = deliverHeldUpdate(h, '2026-12-10T00:00:00.000Z');
    expect(d.deliveredAt).toBe('2026-12-10T00:00:00.000Z');
    expect(heldUpdateStatus(d, '2030-01-01T00:00:00.000Z')).toBe('delivered');
  });
  it('cannot deliver an expired or already delivered hold', () => {
    const h = createHeldUpdate({ id: 'h1', updateId: 'u1', childId: 'c1' }, T0);
    expect(() => deliverHeldUpdate(h, '2027-02-01T00:00:00.000Z')).toThrow(/expired/i);
    const d = deliverHeldUpdate(h, T0);
    expect(() => deliverHeldUpdate(d, T0)).toThrow(/already/i);
  });
  it('expireHeldUpdates returns only the undelivered past-expiry ones', () => {
    const a = createHeldUpdate({ id: 'a', updateId: 'u', childId: 'c' }, T0);
    const b = deliverHeldUpdate(createHeldUpdate({ id: 'b', updateId: 'u', childId: 'c' }, T0), T0);
    const c = createHeldUpdate({ id: 'c', updateId: 'u', childId: 'c' }, '2027-01-03T00:00:00.000Z');
    expect(expireHeldUpdates([a, b, c], '2027-01-05T00:00:00.000Z').map(h => h.id)).toEqual(['a']);
  });
});

describe('review hardening', () => {
  it('records drop untyped extra fields', () => {
    const d = createDeliveryRecord({ ...base, childName: 'Asha' } as never, T0);
    expect('childName' in d).toBe(false);
    expect('childName' in transitionDelivery({ ...d, childName: 'Asha' } as never, 'read', T0)).toBe(false);
    expect('childName' in createHeldUpdate({ id: 'h', updateId: 'u', childId: 'c', childName: 'Asha' } as never, T0)).toBe(false);
  });
  it('timestamps must be ISO-8601 with Z or offset (no local-time parsing)', () => {
    for (const bad of ['2026-12-05T10:00:00', '1', 'Dec 5 2026', '']) expect(() => createDeliveryRecord(base, bad), bad).toThrow(/timestamp/i);
    expect(createDeliveryRecord(base, '2026-12-05T15:30:00+05:30').sentAt).toBe(T0);
  });
  it('unknown target state gives a clear error', () => {
    expect(() => transitionDelivery(createDeliveryRecord(base, T0), 'bogus' as never, T0)).toThrow(/illegal/i);
  });
});
