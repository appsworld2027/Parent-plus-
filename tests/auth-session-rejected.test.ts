// QA-DEF-3801 (P107): when the server refuses a request because the session ended (401 from the data, function or
// storage APIs), the app must ask the person to sign in again instead of offering "retry" forever. The fetch wrapper
// reports such refusals; AuthProvider then checks the session with the server once and signs out with M18 only if it is gone.
import { describe, expect, it, vi } from 'vitest';
import { isSessionRejected, onSessionRejected, reportSessionRejected } from '../src/auth/sessionSignals';
describe('isSessionRejected', () => {
  it('a 401 from data, function or storage APIs is a session refusal', () => {
    for (const path of ['/rest/v1/rpc/approve_parent_link', '/functions/v1/voice-draft', '/storage/v1/object/x'])
      expect(isSessionRejected(`https://ref.supabase.co${path}`, 401)).toBe(true);
  });
  it('auth endpoints, other statuses and other hosts are not', () => {
    expect(isSessionRejected('https://ref.supabase.co/auth/v1/token?grant_type=password', 401)).toBe(false);
    expect(isSessionRejected('https://ref.supabase.co/rest/v1/students', 403)).toBe(false);
    expect(isSessionRejected('https://ref.supabase.co/rest/v1/students', 200)).toBe(false);
  });
});
describe('session refusal signal', () => {
  it('notifies listeners, and stops after unsubscribe', () => {
    const seen = vi.fn(); const off = onSessionRejected(seen);
    reportSessionRejected(); expect(seen).toHaveBeenCalledTimes(1);
    off(); reportSessionRejected(); expect(seen).toHaveBeenCalledTimes(1);
  });
  it('a listener that throws does not break others', () => {
    const bad = onSessionRejected(() => { throw new Error('x'); }); const good = vi.fn(); const off = onSessionRejected(good);
    expect(() => reportSessionRejected()).not.toThrow(); expect(good).toHaveBeenCalledTimes(1); bad(); off();
  });
});
