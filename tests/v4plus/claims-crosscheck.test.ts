// D-V4P-L5-06 (P146 with P125, 14 Dec 2026): the public-page validator (src/coachpage) and the pack-copy claim list (src/curriculum/claims.ts,
// lane L6) stay separate, but every claim the page refuses must also be refused by the pack list, so no claim reaches parents through pack copy
// that the page would stop. Rows the pack list does not yet refuse are listed by name in PACK_LIST_GAPS for lane L6 (the test fails if a gap
// closes, so the list stays exact). Fictional data only.
import { describe, expect, it } from 'vitest';
import { claimError } from '../../src/curriculum';
import { checkPublicText } from '../../src/coachpage';
import { BLOCKED } from './coachpage-cases';

const pageClaims = BLOCKED.filter(([, kind]) => kind === 'claim').map(([t]) => t);
// Reported to lane L6 via P125 on 14 Dec 2026 (owner of src/curriculum/claims.ts). Remove a row when L6 closes it.
export const PACK_LIST_GAPS: string[] = ['No.1 drawing coach in town', 'Best art teacher for kids', 'The first choice of families', '20% off this month', 'Free trial class this week',
  'Free demo class', "India's leading tutor", 'India\u2019s leading tutor', 'A renowned drawing teacher'];

describe('D-V4P-L5-06 page claims are also refused by the pack-copy claim list', () => {
  it('the page validator refuses every claim row (sanity)', () => { for (const t of pageClaims) expect(checkPublicText(t, [])?.kind, t).toBe('claim'); });
  it('claims.ts refuses every page claim row, except the named gaps', () => {
    const missed = pageClaims.filter(t => claimError(t) === null);
    expect(missed).toEqual(PACK_LIST_GAPS);
  });
});
