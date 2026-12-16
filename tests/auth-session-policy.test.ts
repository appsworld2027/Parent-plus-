// FB16-S5 A4 (not separately approved): no session expiry. Web test builds keep the session across reloads; production web stays per tab.
import { describe, expect, it } from 'vitest';
import { webSessionScope } from '../src/auth/sessionPolicy';
describe('webSessionScope (S5-A4-02)', () => {
  it('development and test builds persist the web session across reloads and tabs', () => {
    expect(webSessionScope('development')).toBe('persistent');
    expect(webSessionScope('test')).toBe('persistent');
  });
  it('production stays per tab, and anything unknown fails closed to per tab', () => {
    expect(webSessionScope('production')).toBe('tab');
    expect(webSessionScope('staging' as never)).toBe('tab');
    expect(webSessionScope(undefined as never)).toBe('tab');
  });
});
