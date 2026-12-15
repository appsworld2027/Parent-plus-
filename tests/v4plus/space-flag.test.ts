// V4P-W1-40: personalisedSpace flag (ARCHITECTURE.md section 4). Env wins, then the coach's preference, default off.
import { describe, expect, it } from 'vitest';
import { personalisedSpaceEnabled } from '../../src/space';

describe('personalisedSpaceEnabled', () => {
  it('defaults to off (V4 unchanged)', () => {
    expect(personalisedSpaceEnabled({})).toBe(false);
    expect(personalisedSpaceEnabled({ env: undefined, prefs: null })).toBe(false);
  });
  it('env "on"/"off" wins over the coach preference', () => {
    expect(personalisedSpaceEnabled({ env: 'on', prefs: { space: false } })).toBe(true);
    expect(personalisedSpaceEnabled({ env: 'off', prefs: { space: true } })).toBe(false);
    expect(personalisedSpaceEnabled({ env: ' ON ' })).toBe(true);
  });
  it('without env, the per-coach preference decides; anything else is off (fail closed)', () => {
    expect(personalisedSpaceEnabled({ prefs: { space: true } })).toBe(true);
    expect(personalisedSpaceEnabled({ prefs: { space: 'yes' as unknown as boolean } })).toBe(false);
    expect(personalisedSpaceEnabled({ env: 'maybe', prefs: { space: true } })).toBe(true);
    expect(personalisedSpaceEnabled({ env: 'maybe' })).toBe(false);
  });
});
