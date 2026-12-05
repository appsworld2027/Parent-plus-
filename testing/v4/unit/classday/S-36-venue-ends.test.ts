// S-36 Venue notes: a hall rental that ends within 45 days shows the warning "Ends within 45 days"; 46 days or more shows none.
// Oracle: 05-scenarios.md S-36 and prototype v4 `venues` (pill shown when ends <= today + 45 days). Fictional data.
// Seam for the missing rule (spec): export venueEndWarning(endsOn: string | null | undefined, today: string): string | null from src/classes/venue.ts.
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { checkVenue } from '../../../../src/classes/venue';

const TODAY = '2026-12-05';
const plus = (n: number) => new Date(Date.parse(`${TODAY}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
async function rule() {
  const mod = (await import('../../../../src/classes/venue')) as Record<string, unknown>;
  const fn = mod.venueEndWarning;
  expect(typeof fn, 'src/classes/venue.ts has no venueEndWarning(endsOn, today): the 45-day rental rule is not built').toBe('function');
  return fn as (endsOn: string | null | undefined, today: string) => string | null;
}

describe('S-36 venue notes', () => {
  it('S-36 T1 (guard) the venue note limits still hold: 200 characters for the venue and 300 for the rent note are accepted, one more is refused', () => {
    expect(checkVenue('v'.repeat(200), 'r'.repeat(300))).toBeNull();
    expect(checkVenue('v'.repeat(201), '')).not.toBeNull(); expect(checkVenue('', 'r'.repeat(301))).not.toBeNull();
  });
  blocked('P42', 'S-36 T2 a rental ending in 44 and in 45 days warns "Ends within 45 days"; ending in 46 days does not', async () => {
    const w = await rule();
    expect(w(plus(44), TODAY)).toBe('Ends within 45 days'); expect(w(plus(45), TODAY)).toBe('Ends within 45 days'); expect(w(plus(46), TODAY)).toBeNull();
  }, 'V6');
  blocked('P42', 'S-36 T3 no end date gives no warning; an end date already past still warns (prototype rule ends <= today + 45)', async () => {
    const w = await rule();
    expect(w(null, TODAY)).toBeNull(); expect(w('', TODAY)).toBeNull(); expect(w(undefined, TODAY)).toBeNull();
    expect(w(plus(-3), TODAY)).toBe('Ends within 45 days');
  }, 'V6');
  blocked('P42', 'S-36 T4 two venues: only the one ending soon is flagged, per venue', async () => {
    const w = await rule(); const venues = [{ name: 'Society hall (rented)', ends: plus(26) }, { name: 'Home studio', ends: null }, { name: 'Community room', ends: plus(120) }];
    expect(venues.filter(v => w(v.ends, TODAY)).map(v => v.name)).toEqual(['Society hall (rented)']);
  }, 'V6');
  blocked('P42', 'S-36 T5 the venue note screen shows the warning pill text', () => {
    expect(readText('src/classes/VenueCards.tsx'), 'VenueCards.tsx never renders "Ends within 45 days"').toContain('Ends within 45 days');
  }, 'V6');
});
