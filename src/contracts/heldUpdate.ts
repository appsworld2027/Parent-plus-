// Cross-lane contract (lane L0): an update kept for a child whose family has not connected yet.
// Rule (PM pack 08 section 1 and 4): held up to 30 days; Delivered on connect; Expired after that. Pure functions only.
export const HELD_UPDATE_DAYS = 30;
export type HeldUpdateStatus = 'held' | 'delivered' | 'expired';
export type HeldUpdate = {
  readonly id: string;
  readonly updateId: string;
  readonly childId: string;
  readonly heldAt: string;
  readonly expiresAt: string;
  readonly deliveredAt: string | null;
};

const ms = (at: string): number => { const t = Date.parse(at); if (Number.isNaN(t)) throw new Error('Invalid timestamp'); return t; };
const DAY = 86_400_000;

export function createHeldUpdate(n: Pick<HeldUpdate, 'id' | 'updateId' | 'childId'>, at: string): HeldUpdate {
  const t = ms(at);
  return { ...n, heldAt: new Date(t).toISOString(), expiresAt: new Date(t + HELD_UPDATE_DAYS * DAY).toISOString(), deliveredAt: null };
}

export function heldUpdateStatus(h: HeldUpdate, now: string): HeldUpdateStatus {
  if (h.deliveredAt) return 'delivered';
  return ms(now) >= ms(h.expiresAt) ? 'expired' : 'held';
}

export function deliverHeldUpdate(h: HeldUpdate, now: string): HeldUpdate {
  const s = heldUpdateStatus(h, now);
  if (s === 'delivered') throw new Error('Held update already delivered');
  if (s === 'expired') throw new Error('Held update expired');
  return { ...h, deliveredAt: new Date(ms(now)).toISOString() };
}

export const expireHeldUpdates = (hs: readonly HeldUpdate[], now: string): HeldUpdate[] => hs.filter(h => heldUpdateStatus(h, now) === 'expired');
