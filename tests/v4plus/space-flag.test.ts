// V4P-W1-40 (revised 16 Dec): personalisedSpace flag (ARCHITECTURE.md section 4). V4+ is ON by default for every coach and
// parent. EXPO_PUBLIC_PERSONALISED_SPACE is only a KILL SWITCH: unset => on; on/true/1 => on; off or anything else => off.
// The per-coach coach_persona.prefs.space opt-in no longer exists: prefs never change the answer.
import { describe, expect, it } from 'vitest';
import { personalisedSpaceEnabled } from '../../src/space';

describe('personalisedSpaceEnabled', () => {
  it('is on by default: no env, or an empty env, means on (V4+ for everyone)', () => {
    expect(personalisedSpaceEnabled({})).toBe(true);
    expect(personalisedSpaceEnabled({ env: undefined, prefs: null })).toBe(true);
    expect(personalisedSpaceEnabled({ env: null })).toBe(true);
    expect(personalisedSpaceEnabled({ env: '' })).toBe(true);
    expect(personalisedSpaceEnabled({ env: '   ' })).toBe(true);
  });
  it('"on", "true" and "1" are on, ignoring case and spaces', () => {
    for (const v of ['on', 'ON', ' On ', 'true', 'TRUE', '1', ' 1 ']) expect(personalisedSpaceEnabled({ env: v })).toBe(true);
  });
  it('"off" is the kill switch: off, ignoring case and spaces, and V4 behaviour returns', () => {
    for (const v of ['off', 'OFF', ' Off ']) expect(personalisedSpaceEnabled({ env: v })).toBe(false);
  });
  it('anything else is off (fail closed: the kill switch wins over garbage)', () => {
    for (const v of ['maybe', 'false', '0', 'no', 'onn', 'yes', 'null', 'undefined', 'on off', '2']) expect(personalisedSpaceEnabled({ env: v })).toBe(false);
  });
  it('the per-coach preference never changes the answer (no opt-in required, no opt-out)', () => {
    expect(personalisedSpaceEnabled({ prefs: { space: false } })).toBe(true);
    expect(personalisedSpaceEnabled({ prefs: { space: 'no' as unknown as boolean } })).toBe(true);
    expect(personalisedSpaceEnabled({ env: 'off', prefs: { space: true } })).toBe(false);
    expect(personalisedSpaceEnabled({ env: 'maybe', prefs: { space: true } })).toBe(false);
    expect(personalisedSpaceEnabled({ env: 'on', prefs: { space: false } })).toBe(true);
  });
});
