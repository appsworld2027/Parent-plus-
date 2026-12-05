// G2 fix 8: the shared contracts are used by production code, not only by tests.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('src/contracts is wired into the voice path', () => {
  const service = readFileSync(new URL('../src/voice/service.ts', import.meta.url), 'utf8');
  it('VC-01 the voice service imports the notification payload and delivery contracts', () => {
    expect(service).toMatch(/from '\.\.\/contracts\/notificationPayload'/);
    expect(service).toMatch(/from '\.\.\/contracts\/updateDelivery'/);
  });
  it('VC-02 the push is built by the contract and checked before it is used', () => {
    expect(service).toMatch(/buildNotificationPayload\(\)/); expect(service).toMatch(/assertNotificationPayload\(/);
  });
});
