// The browser service worker shows only the contract payload, whatever a push carries (defence in depth for G1: no child content on a lock screen).
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { buildNotificationPayload } from '../src/contracts';

function shown(pushData: unknown) {
  const calls: { title: string; opts: { body: string; data: { url: string } } }[] = [];
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = { addEventListener: (n: string, f: (e: unknown) => void) => { handlers[n] = f; }, registration: { showNotification: (title: string, opts: never) => { calls.push({ title, opts }); return Promise.resolve(); } }, clients: {} };
  runInNewContext(readFileSync('public/sw.js', 'utf8'), { self });
  handlers.push({ data: { json: () => pushData }, waitUntil: () => undefined });
  return calls[0];
}
describe('service worker push display', () => {
  it('shows exactly the contract payload for a normal push', () => {
    const c = buildNotificationPayload(); const n = shown(c);
    expect(n.title).toBe(c.title); expect(n.opts.body).toBe(c.body); expect(n.opts.data.url).toBe(c.url);
  });
  it('ignores a body, title or url that carries child content', () => {
    const n = shown({ title: 'Asha Rao', body: 'Asha was kind today', url: 'https://evil.example/x' });
    expect(JSON.stringify(n)).not.toMatch(/Asha|evil/); expect(n.opts.body).toBe(buildNotificationPayload().body);
  });
  it('a push with no readable data still shows the fixed text', () => {
    expect(shown(undefined).opts.body).toBe(buildNotificationPayload().body);
  });
});
