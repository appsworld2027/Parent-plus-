// S-07 (CP-B4): an unapproved provider profile may PREVIEW the Class Page but cannot share it.
// Oracle: 05-scenarios.md S-07; 08-rules-states-data.md rule "Provider profile: Draft, Submitted, Under review, Approved, Rejected, Expired, Suspended";
// prototype v4 view classpage ("Sharing needs a checked profile (requirement 1.3-F2). You can preview now.").
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { emptyPage, publicView, publishBlockers, type PageValues } from '../../../../src/coachpage/page';

const values: PageValues = { activity: 'Clay modelling', about: 'Small pinch pots and clay play for ages 4 to 7, taught slowly with care.', age_group: '4 to 7', area: 'Baner, Pune', price_note: 'Fictional 1500 per month' };
const blockers = (profile: string, saved = true) => publishBlockers(profile as any, values, ['Ria', 'Aarav'], saved);

describe('S-07 unapproved profile: Class Page preview only', () => {
  it('S-07 T1 Draft, Pending (submitted/under review) and Rejected profiles are blocked from sharing with the reason "Get verified first"', () => {
    for (const status of ['draft', 'pending', 'rejected']) expect(blockers(status)).toEqual(['Get verified first']);
  });

  it('S-07 T2 Expired and Suspended profiles are blocked too (anything other than approved)', () => {
    for (const status of ['expired', 'suspended', 'under_review', '']) expect(blockers(status)).toContain('Get verified first');
  });

  it('S-07 T3 an approved profile with a complete, saved page has no blockers; unsaved edits block with "save your changes"', () => {
    expect(blockers('verified')).toEqual([]);
    expect(blockers('verified', false)).toEqual(['save your changes']);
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
    expect(card).toContain('Get verified first, then you can share a page.');
  });

  blocked('P41', 'S-07 T6 the blocked-share message explains that preview still works ("You can preview now")', () => {
    const card = readText('src/coachpage/CoachPageCard.tsx');
    expect(card).toMatch(/You can preview now/);
  }, 'V6');
});
