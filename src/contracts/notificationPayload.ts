// Cross-lane contract (lane L0): the only shape a push notification may have. Content-free by construction:
// literal types leave no room for a child name, child id, batch or free text (founder decision 4 Dec 2026, A8).
// Mirrors supabase/functions/notify-batch/payload.ts (tests/contracts-notification.test.ts keeps them equal).
export const NOTIFICATION_BODY = 'New update from your coach' as const;
export type NotificationPayload = {
  readonly title: 'Parent Plus';
  readonly body: typeof NOTIFICATION_BODY;
  readonly url: '/parent';
};
const KEYS = ['body', 'title', 'url'];

export const buildNotificationPayload = (): NotificationPayload => ({ title: 'Parent Plus', body: NOTIFICATION_BODY, url: '/parent' });

export function isNotificationPayload(x: unknown): x is NotificationPayload {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return false;
  const proto = Object.getPrototypeOf(x);
  if (proto !== Object.prototype && proto !== null) return false;
  const keys = Reflect.ownKeys(x).map(String).sort();
  if (keys.length !== KEYS.length || keys.some((k, i) => k !== KEYS[i])) return false;
  if (Reflect.ownKeys(x).some(k => typeof k === 'symbol')) return false;
  const o = x as Record<string, unknown>;
  return o.title === 'Parent Plus' && o.body === NOTIFICATION_BODY && o.url === '/parent';
}

export function assertNotificationPayload(x: unknown): asserts x is NotificationPayload {
  if (!isNotificationPayload(x)) throw new Error('Push payload must be content-free: exactly title, body and url with the fixed values');
}
