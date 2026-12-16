import { describe, expect, it } from 'vitest';
import { looksLikeContact, emptyPage, publishBlockers, publicView, shareMessage, validatePage, PAGE_FIELDS, type PageValues } from '../src/coachpage/page';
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
  it.each(['Sunrise Apartments', 'Green Park Society', 'MG Roads', 'Sunrise Avenue', 'Rose Villa', 'Tower B Colony', 'Lotus Residency'])('CP-04 review: area %j is address-like', area =>
    expect(validatePage({ ...good, area }, []).area).toMatch(/area or city only/i));
  it.each([['about', 'Classes at 12 MG Road, call 9876543210 for details.'], ['about', 'Mail me at coach@example.test for more details please.'], ['activity', 'Clay at flat 4B'], ['price_note', 'Call 98765 43210'],
    ['about', 'Come to House No 12 Sunrise Layout for classes today.'], ['about', 'Visit 45 Lake Street to join the weekend clay classes.']] as const)('CP-04 review: %s %j carries an address, phone or email', (key, value) =>
    expect(validatePage({ ...good, [key]: value }, [])[key]).toMatch(/address, phone number or email/i));
  it.each(['Weekend clay classes with floor exercises and cross-training games for kids.', 'Ages 4 to 7, 8 classes a month, groups of 6 to 10 children.'])('CP-04 review: ordinary text %j is not blocked', about =>
    expect(validatePage({ ...good, about }, [])).toEqual({}));
  it.each(['call 98765/43210 for details now', 'reach me (98765) 43210 after school', 'phone 98765.43210 for the classes', '९८७६५४३२१० now call me please', 'whatsapp +91 98765 43210 anytime', 'text 9876543210 for more details', 'call 98 76 54 32 10 for details'])('CP-04 re-review: phone number %j is refused in About', about =>
    expect(validatePage({ ...good, about }, []).about).toMatch(/address, phone number or email/i));
  it.each(['Rs 1500 - 2000 per month', 'Fictional 1500-2000 per month', '2024-2025 term price 1500', 'Fictional 1,500 per month', 'Batch 1 2 3 4 5 6'])('CP-04 re-review: price text %j is not mistaken for a phone number', price_note =>
    expect(validatePage({ ...good, price_note }, []).price_note).toBeUndefined());
  it('CP-04 re-review: age group is checked like the other free fields', () => expect(validatePage({ ...good, age_group: '98765 43210' }, []).age_group).toMatch(/phone number/i));
  it('CP-05 review: a two-letter first name is caught', () => expect(validatePage({ ...good, about: 'Om is doing great in my weekend clay class this term.' }, ['Om Rao']).about).toMatch(/Do not name children/));
  it('FB16-S2-05 (was CP-02) publish no longer needs a Verified profile: a complete saved page has no blockers', () => {
    expect(publishBlockers(good, [], true)).toEqual([]);
    expect(publishBlockers(good, [], true)).not.toContain('Get verified first');
  });
  it('CP-06 publish needs a saved, complete page', () => {
    expect(publishBlockers({ ...good, about: '' }, [], true).join()).toMatch(/complete/); expect(publishBlockers(good, [], false).join()).toMatch(/save/i);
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

describe('independent review fixes (contact screening)', () => {
  const bad = ['visit www.mysite.com', 'wa.me/9198', 'https://x.in', '９８７６５４３２１０', 'call 9​8​7​6​5​4​3​2​1​0', '9_8_7_6_5_4_3_2_1_0', '98 · 76 · 54 · 32 · 10', '98,76,54,32,10', '①②③④⑤⑥⑦⑧⑨⑩', 'name at gmail dot com', 'name[at]gmail.com'];
  for (const t of bad) it(`RV-3 blocks "${t}"`, () => expect(looksLikeContact(t)).toBe(true));
  const ok = ['Ages 4 to 7, 2 classes a week', 'Fee from 1,500 a month', 'Founded in 2019, 12 years teaching', 'Clay art and play'];
  for (const t of ok) it(`RV-3 allows "${t}"`, () => expect(looksLikeContact(t)).toBe(false));
});
describe('FB16-S2-05 no verification gate in the page screens', () => {
  it('neither page screen asks the coach to get verified or gates Share on the profile', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/coachpage/CoachPageCard.tsx', 'src/coachpage/PageEditorHost.tsx']) { const t = readFileSync(f, 'utf8'); expect(t, f).not.toMatch(/Get verified first|checked profile/); expect(t, f).not.toMatch(/my\.eligible|page\.eligible/); }
  });
});
