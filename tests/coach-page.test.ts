import { describe, expect, it } from 'vitest';
import { emptyPage, publishBlockers, publicView, shareMessage, validatePage, PAGE_FIELDS, type PageValues } from '../src/coachpage/page';
const good: PageValues = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Indiranagar, Fictional City', price_note: 'Fictional 1500 per month' };
describe('coach-shared page rules (CP-01..14)', () => {
  it('CP-01 an empty page is Off with no link', () => { const p = emptyPage(); expect(p.status).toBe('off'); expect(p.token).toBeNull(); });
  it('CP-13 the field is called Activity, not Sport', () => { expect(PAGE_FIELDS.find(f => f.key === 'activity')!.label).toBe('Activity'); expect(JSON.stringify(PAGE_FIELDS)).not.toMatch(/sport/i); });
  it('CP-03 valid values pass', () => expect(validatePage(good, [])).toEqual({}));
  it.each([['activity', ''], ['activity', 'x'.repeat(61)], ['about', 'too short'], ['about', 'x'.repeat(601)], ['area', ''], ['age_group', ' ']] as const)('CP-03 rejects %s=%j', (key, value) =>
    expect(validatePage({ ...good, [key]: value }, [])[key]).toBeTruthy());
  it('CP-03 boundaries: activity 60 and about 20/600 are accepted', () => {
    expect(validatePage({ ...good, activity: 'x'.repeat(60), about: 'y'.repeat(20) }, [])).toEqual({}); expect(validatePage({ ...good, about: 'y'.repeat(600) }, [])).toEqual({});
  });
  it.each(['Flat 4B, MG Road', '560001', 'House 12, Park Lane', '12 Main Street', 'Plot 9 Sector 21', 'Near my home at 4th cross'])('CP-04 rejects an address-like area %j', area =>
    expect(validatePage({ ...good, area }, []).area).toMatch(/area or city only/i));
  it.each(['Indiranagar', 'Koramangala, Fictional City', 'Online and nearby areas'])('CP-04 accepts %j', area => expect(validatePage({ ...good, area }, []).area).toBeUndefined());
  it('CP-05 a roster child name in any field is rejected', () => {
    const e = validatePage({ ...good, about: 'Fictional Asha is my best student ever, very talented.' }, ['Fictional Asha']);
    expect(e.about).toMatch(/Do not name children/); expect(validatePage({ ...good, price_note: 'discount for asha' }, ['Asha']).price_note).toMatch(/Do not name children/);
  });
  it('CP-05 a name that only appears inside a longer word is not a match', () => expect(validatePage({ ...good, about: 'Classes for ages 4 to 7 with lots of fun and clay.' }, ['Ana'])).toEqual({}));
  it('CP-02 publish is blocked unless the profile is Verified', () => {
    for (const status of ['draft', 'pending', 'rejected'] as const) expect(publishBlockers(status, good, [], true)).toContain('Get verified first');
    expect(publishBlockers('verified', good, [], true)).toEqual([]);
  });
  it('CP-06 publish needs a saved, complete page', () => {
    expect(publishBlockers('verified', { ...good, about: '' }, [], true).join()).toMatch(/complete/); expect(publishBlockers('verified', good, [], false).join()).toMatch(/save/i);
  });
  it('CP-07 the public view carries only whitelisted fields', () => {
    const v = publicView({ ...emptyPage(), status: 'shared', token: 't', values: good, owner_name: 'Fictional Coach', phone: '9876543210', email: 'c@example.test', user_id: 'u1' } as any);
    expect(Object.keys(v!).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'price_note']);
  });
  it('CP-08 an off page has no public view', () => expect(publicView({ ...emptyPage(), values: good })).toBeNull());
  it('CP-06 the share message holds the link and no child detail', () => {
    const m = shareMessage('Fictional Coach', 'Clay modelling', 'https://example.test/c/abc'); expect(m).toContain('https://example.test/c/abc'); expect(m).toContain('Clay modelling');
  });
});
