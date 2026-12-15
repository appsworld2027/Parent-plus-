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
export const PACK_LIST_GAPS: string[] = []; // all nine closed by lane L9 (15 Dec): see HONEST below for the wording that must stay allowed

describe('D-V4P-L5-06 page claims are also refused by the pack-copy claim list', () => {
  it('the page validator refuses every claim row (sanity)', () => { for (const t of pageClaims) expect(checkPublicText(t, [])?.kind, t).toBe('claim'); });
  it('claims.ts refuses every page claim row, except the named gaps', () => {
    const missed = pageClaims.filter(t => claimError(t) === null);
    expect(missed).toEqual(PACK_LIST_GAPS);
  });
});

// The new patterns must not flag honest pack copy (false alarms stop a coach publishing a good plan).
const HONEST = ['Best friends play together', 'Try hard at each game', 'Choose your favourite colour first', 'First choice: pick a pencil', 'Free play at the end', 'Leading the warm-up, in turns',
  'A famous painting to look at together', 'Take a leading role in the game', 'Draw a number 1 and a number 2', 'Ten percent of the class time is stretching'];
describe('the new claim patterns leave honest class wording alone', () => {
  it.each(HONEST)('%s', t => { expect(claimError(t), t).toBeNull(); });
});
