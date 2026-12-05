// Cross-lane contract (lane L0): one in-app update delivered to one child's family. Pure, no UI, no I/O.
// Holds identifiers, state and timestamps only. The update's content lives in the app's own store and never in this record,
// in logs or in any channel outside the app (founder decision 4 Dec 2026; src/privacy/childContentChannels.ts).
export const DELIVERY_STATES = ['sent', 'held', 'read', 'withdrawn'] as const;
export type DeliveryState = (typeof DELIVERY_STATES)[number];
export type UpdateKind = 'feedback' | 'attendance' | 'announcement' | 'fee' | 'report';

export type UpdateDeliveryRecord = {
  readonly id: string;
  readonly updateId: string;
  readonly childId: string;
  readonly coachId: string;
  readonly kind: UpdateKind;
  readonly state: DeliveryState;
  readonly sentAt: string | null;
  readonly heldAt: string | null;
  readonly readAt: string | null;
  readonly withdrawnAt: string | null;
};
export type NewDelivery = Pick<UpdateDeliveryRecord, 'id' | 'updateId' | 'childId' | 'coachId' | 'kind'> & { readonly held?: boolean };

const ALLOWED: Record<DeliveryState, readonly DeliveryState[]> = {
  held: ['sent', 'withdrawn'],
  sent: ['read', 'withdrawn'],
  read: [],
  withdrawn: [],
};
export const canTransition = (from: DeliveryState, to: DeliveryState): boolean => ALLOWED[from].includes(to);

function iso(at: string): string {
  const t = Date.parse(at);
  if (Number.isNaN(t)) throw new Error('Invalid timestamp');
  return new Date(t).toISOString();
}

export function createDeliveryRecord(n: NewDelivery, at: string): UpdateDeliveryRecord {
  const now = iso(at);
  const held = n.held === true;
  return { id: n.id, updateId: n.updateId, childId: n.childId, coachId: n.coachId, kind: n.kind, state: held ? 'held' : 'sent', sentAt: held ? null : now, heldAt: held ? now : null, readAt: null, withdrawnAt: null };
}

export function transitionDelivery(r: UpdateDeliveryRecord, to: DeliveryState, at: string): UpdateDeliveryRecord {
  if (!canTransition(r.state, to)) throw new Error(`Illegal delivery transition ${r.state} -> ${to}`);
  const now = iso(at);
  return { ...r, state: to, sentAt: to === 'sent' ? now : r.sentAt, readAt: to === 'read' ? now : r.readAt, withdrawnAt: to === 'withdrawn' ? now : r.withdrawnAt };
}
