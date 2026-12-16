// S-07 (CP-B4): an unapproved provider profile may PREVIEW the Class Page but cannot share it.
// Oracle: 05-scenarios.md S-07; 08-rules-states-data.md rule "Provider profile: Draft, Submitted, Under review, Approved, Rejected, Expired, Suspended";
// prototype v4 view classpage ("Sharing needs a checked profile (requirement 1.3-F2). You can preview now.").
import { describe, expect, it } from 'vitest';
import { readText } from '../../helpers';
import { emptyPage, publicView, publishBlockers, type PageValues } from '../../../../src/coachpage/page';

const values: PageValues = { activity: 'Clay modelling', about: 'Small pinch pots and clay play for ages 4 to 7, taught slowly with care.', age_group: '4 to 7', area: 'Baner, Pune', price_note: 'Fictional 1500 per month' };
// FB16-S2 (D3, D5, 16 Dec 2026): verification is parked; the old verification blockers of S-07 T1/T2/T5 are superseded.
const blockers = (saved = true) => publishBlockers(values, ['Ria', 'Aarav'], saved);

describe('S-07 unapproved profile: Class Page preview only', () => {
  it('S-07 T1 (FB16-S2) an unverified coach is NOT blocked from sharing: the only blockers are page content and unsaved edits', () => {
    expect(blockers()).toEqual([]);
  });


  it('S-07 T3 an approved profile with a complete, saved page has no blockers; unsaved edits block with "save your changes"', () => {
    expect(blockers()).toEqual([]);
    expect(blockers(false)).toEqual(['save your changes']);
  });

  it('S-07 T4 the public link serves nothing while the page is off, and only the five whitelisted fields plus the coach name when shared', () => {
    expect(publicView({ ...emptyPage(), values })).toBeNull();
    expect(publicView({ status: 'shared', token: null, values })).toBeNull();
    const view = publicView({ status: 'shared', token: 't'.repeat(64), values, owner_name: 'Fictional Coach', ...({ children: ['Ria'], phone: '9876543210', academy_id: 'a1' } as object) } as any)!;
    expect(Object.keys(view).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'price_note']);
    expect(JSON.stringify(view)).not.toMatch(/Ria|9876543210|academy_id/);
  });

  it('S-07 T5 the page card checks the blockers before it calls publish (no direct publish path in the screen)', () => {
    const card = readText('src/coachpage/CoachPageCard.tsx');
    expect(card.indexOf('publishBlockers(')).toBeGreaterThan(-1);
    expect(card.indexOf('publishBlockers(')).toBeLessThan(card.indexOf('publishPage()'));
    expect(card).not.toContain('Get verified first');
  });

  it('S-07 T6 (FB16-S2) the page card no longer mentions a checked profile', () => {
    const card = readText('src/coachpage/CoachPageCard.tsx');
    expect(card).not.toMatch(/checked profile|Go to Profile/);
  });
});
