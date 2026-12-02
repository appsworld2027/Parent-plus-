import { describe, expect, it } from 'vitest';
import { autoDismissMsFor } from '../../src/ui/ActionFeedback';

describe('toast auto-dismiss', () => {
  it('auto-dismisses the Signed in notice after a short time', () => {
    const ms = autoDismissMsFor({ kind: 'success', title: 'Signed in', message: 'x', source: 'auth-sign-in' });
    expect(ms).toBeGreaterThanOrEqual(2000); expect(ms).toBeLessThanOrEqual(6000);
  });
  it('keeps errors and other notices until dismissed', () => {
    expect(autoDismissMsFor({ kind: 'error', title: 'Sign in failed', message: 'x', source: 'auth-sign-in' })).toBeNull();
    expect(autoDismissMsFor({ kind: 'success', title: 'Saved', message: 'x', source: 'abc' })).toBeNull();
  });
  it('honours an explicit autoDismissMs', () => { expect(autoDismissMsFor({ kind: 'info', title: 'a', message: 'b', source: 'z', autoDismissMs: 1500 })).toBe(1500); });
});
