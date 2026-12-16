// FB16-S5 A4 (not separately approved): no session expiry. Web test builds keep the session across reloads; production web stays per tab.
import { describe, expect, it } from 'vitest';
import { webSessionScope } from '../src/auth/sessionPolicy';
describe('webSessionScope (S5-A4-02)', () => {
  it('development builds persist the web session across reloads and tabs', () => {
    expect(webSessionScope('development')).toBe('persistent');
  });
  it('the automated test environment keeps the per-tab session the locked login specs expect', () => {
    expect(webSessionScope('test')).toBe('tab');
  });
  it('production stays per tab, and anything unknown fails closed to per tab', () => {
    expect(webSessionScope('production')).toBe('tab');
    expect(webSessionScope('staging' as never)).toBe('tab');
    expect(webSessionScope(undefined as never)).toBe('tab');
  });
  it('an explicit flag (EXPO_PUBLIC_WEB_PERSIST_SESSION=on) makes preview and test builds persistent, never production', () => {
    expect(webSessionScope('test', 'on')).toBe('persistent');
    expect(webSessionScope('production', 'on')).toBe('tab');
    expect(webSessionScope('test', 'off')).toBe('tab');
    expect(webSessionScope('test', undefined)).toBe('tab');
    expect(webSessionScope('staging' as never, 'on')).toBe('tab');
  });
});
