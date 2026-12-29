// FB16-S5 A4, changed by the founder's yes of 29 Dec 2026: a coach stays signed in on their own phone after the page is closed, in production too.
import { describe, expect, it } from 'vitest';
import { webSessionScope } from '../src/auth/sessionPolicy';
describe('webSessionScope (S5-A4-02)', () => {
  it('production and development keep the sign-in after the page is closed; no setting of the build is needed', () => {
    expect(webSessionScope('production')).toBe('persistent');
    expect(webSessionScope('production', 'off')).toBe('persistent'); // a switch would leave a sign-in behind that no sign-out reaches
    expect(webSessionScope('development')).toBe('persistent');
  });
  it('the automated test environment keeps the per-tab session the locked login specs expect, unless asked with the exact word', () => {
    expect(webSessionScope('test')).toBe('tab');
    expect(webSessionScope('test', undefined)).toBe('tab');
    expect(webSessionScope('test', 'off')).toBe('tab');
    expect(webSessionScope('test', 'on')).toBe('persistent');
  });
  it('anything unknown fails closed to per tab', () => {
    expect(webSessionScope('staging' as never)).toBe('tab');
    expect(webSessionScope('staging' as never, 'on')).toBe('tab');
    expect(webSessionScope(undefined as never)).toBe('tab');
  });
});
