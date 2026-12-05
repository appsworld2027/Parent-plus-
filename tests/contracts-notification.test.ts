import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { NOTIFICATION_BODY, buildNotificationPayload, isNotificationPayload, assertNotificationPayload, type NotificationPayload } from '../src/contracts/notificationPayload';
import { pushPayload } from '../supabase/functions/notify-batch/payload';

describe('NotificationPayload', () => {
  it('body is exactly the content-free line and matches the live Edge Function', () => {
    expect(NOTIFICATION_BODY).toBe('New update from your coach');
    expect(buildNotificationPayload()).toEqual(pushPayload());
  });
  it('guard accepts the built payload', () => { expect(isNotificationPayload(buildNotificationPayload())).toBe(true); });
  it('guard rejects extra fields, wrong body, non-objects, arrays', () => {
    const ok = buildNotificationPayload();
    expect(isNotificationPayload({ ...ok, childName: 'Asha' })).toBe(false);
    expect(isNotificationPayload({ ...ok, data: { a: 1 } })).toBe(false);
    expect(isNotificationPayload({ ...ok, body: 'Asha did well today' })).toBe(false);
    expect(isNotificationPayload(null)).toBe(false);
    expect(isNotificationPayload([ok])).toBe(false);
    expect(isNotificationPayload('x')).toBe(false);
  });
  it('assert throws on a payload with extra fields', () => {
    expect(() => assertNotificationPayload({ ...buildNotificationPayload(), childId: 'c1' })).toThrow(/content-free/i);
    expect(() => assertNotificationPayload(buildNotificationPayload())).not.toThrow();
  });
  it('compile time: extra fields are a type error', () => {
    // @ts-expect-error extra field not allowed
    const bad: NotificationPayload = { title: 'Parent Plus', body: NOTIFICATION_BODY, url: '/parent', childName: 'Asha' };
    void bad;
    // @ts-expect-error free-text body not allowed
    const bad2: NotificationPayload = { title: 'Parent Plus', body: 'hello', url: '/parent' };
    void bad2;
    expect(true).toBe(true);
  });
});

describe('static: no contract type can carry child content in a push', () => {
  const src = readFileSync('src/contracts/notificationPayload.ts', 'utf8');
  const typeBlock = src.slice(src.indexOf('export type NotificationPayload'), src.indexOf('};', src.indexOf('export type NotificationPayload')) + 2);
  it('NotificationPayload declares only title, body, url as literals', () => {
    expect(typeBlock).toMatch(/title:\s*'Parent Plus'/); expect(typeBlock).toMatch(/url:\s*'\/parent'/);
    expect(typeBlock).not.toMatch(/:\s*string\b/);
  });
  it('no field named like child name, child id, student, text or message in the payload type', () => {
    for (const f of ['childName', 'childId', 'studentId', 'student', 'name', 'text', 'message', 'note', 'content', 'preview', 'batch']) {
      expect(new RegExp(`\\b${f}\\??:`).test(typeBlock), f).toBe(false);
    }
  });
});

describe('guard hardening (review findings)', () => {
  it('rejects hidden non-enumerable, symbol and inherited fields and non-plain objects', () => {
    const hidden = buildNotificationPayload() as unknown as object; Object.defineProperty(hidden, 'childName', { value: 'Asha', enumerable: false });
    expect(isNotificationPayload(hidden)).toBe(false);
    const sym = { ...buildNotificationPayload(), [Symbol('x')]: 1 };
    expect(isNotificationPayload(sym)).toBe(false);
    const inh = Object.create({ childName: 'Asha' }); Object.assign(inh, buildNotificationPayload());
    expect(isNotificationPayload(inh)).toBe(false);
  });
});
