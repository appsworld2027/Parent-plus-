// S-08 (CP-B4): Class Page text refuses a flat number, a 10-digit phone and children names; clean text saves.
// Oracle: 05-scenarios.md S-08; 07-prd.md R-K3 ("names of roster children are blocked ... class page"); prototype A.savepage
// ("Remove the flat number or phone number from the page." / "Remove child names: ...").
import { describe, expect, it } from 'vitest';
import { readText } from '../../helpers';
import { publicView, validatePage, type PageValues } from '../../../../src/coachpage/page';

const clean: PageValues = { activity: 'Clay modelling', about: 'Pinch pots and clay play, ages 4 to 7, taught slowly with care.', age_group: '4 to 7', area: 'Baner, Pune', price_note: '' };
const kids = ['Ria Shah', 'Aarav', 'रिया'];
const withAbout = (about: string, extra: Partial<PageValues> = {}) => validatePage({ ...clean, about, ...extra }, kids);
const CONTACT = 'Do not put an address, phone number or email on this page. Web links are not allowed either. Write ages and times in words, for example "ages 3 to 5".';
const pad = (s: string) => `Pinch pots for young children. ${s} Taught slowly with care.`;

describe('S-08 page text screening', () => {
  it('S-08 T1 clean text "Pinch pots, ages 4 to 7" saves with no error on any field', () => {
    expect(validatePage({ ...clean, about: 'Pinch pots and clay play, ages 4 to 7, 2 classes a week, fee from 1,500 a month.' }, kids)).toEqual({});
  });

  it('S-08 T2 a flat number is refused ("Flat 4B Rose Apts", "House no 12", "Plot 7")', () => {
    for (const t of ['Flat 4B Rose Apts', 'house no 12', 'Plot 7', 'Door number 3']) expect(withAbout(pad(t)).about, t).toBe(CONTACT);
  });

  it('S-08 T3 a 10-digit phone is refused in every common spelling: plain, spaced, dashed, +91, brackets, dotted', () => {
    for (const t of ['9876543210', '98765 43210', '98765-43210', '+91 98765 43210', '(098) 7654 3210', '98.76.54.32.10', '९८७६५४३२१०']) expect(withAbout(pad(t)).about, t).toBe(CONTACT);
  });

  it('S-08 T4 boundary: 11 digits refused, 10 refused, 9 digits in groups is not a phone number and is allowed', () => {
    expect(withAbout(pad('98765 432101')).about).toBe(CONTACT);
    expect(withAbout(pad('98765 43210')).about).toBe(CONTACT);
    expect(withAbout(pad('98765 4321')).about).toBeUndefined();
  });

  it('S-08 T5 a roster child name is refused ("Ria is our best"), by first name, full name and Devanagari name, whole word only', () => {
    expect(withAbout(pad('Ria is our best.')).about).toBe('Do not name children on this page.');
    expect(withAbout(pad('Ria Shah made a bowl.')).about).toBe('Do not name children on this page.');
    expect(withAbout(pad('रिया ने बर्तन बनाया।')).about).toBe('Do not name children on this page.');
    expect(withAbout(pad('We love Maria and Ariana clay days.')).about).toBeUndefined();
  });

  it('S-08 T6 the same screening applies to activity, age group and price note, not only "about"', () => {
    for (const key of ['activity', 'age_group', 'price_note'] as const) {
      expect(validatePage({ ...clean, [key]: 'Call 98765 43210' }, kids)[key], key).toBe(CONTACT);
      expect(validatePage({ ...clean, [key]: 'Ria only' }, kids)[key], key).toBe('Do not name children on this page.');
    }
  });

  it('S-08 T7 the area field takes an area or city only: a flat or door number there is refused with its own reason', () => {
    expect(validatePage({ ...clean, area: 'Flat 4B Rose Apts' }, kids).area).toBe('Use your area or city only, not a street address.');
    expect(validatePage({ ...clean, area: 'Baner, Pune' }, kids).area).toBeUndefined();
  });

  it('S-08 T8 length: empty and 19 characters refused, 20 and 600 accepted, 601 refused', () => {
    expect(withAbout('').about).toBe('About your classes: enter 20 to 600 characters.');
    expect(withAbout('x'.repeat(19)).about).toBe('About your classes: enter 20 to 600 characters.');
    expect(withAbout('a'.repeat(20)).about).toBeUndefined();
    expect(withAbout('a'.repeat(600)).about).toBeUndefined();
    expect(withAbout('a'.repeat(601)).about).toBe('About your classes: enter 20 to 600 characters.');
  });

  it('S-08 T9 Hindi text and markup-like text are plain text: Hindi is accepted, "<b>" is kept as literal characters and is never rendered as HTML', () => {
    expect(withAbout('हम धीरे धीरे मिट्टी के बर्तन बनाना सिखाते हैं, उम्र चार से सात।').about).toBeUndefined();
    const literal = '<b>Bold clay classes</b> for ages 4 to 7, slow and kind.';
    expect(withAbout(literal).about).toBeUndefined();
    expect(publicView({ status: 'shared', token: 't'.repeat(64), values: { ...clean, about: literal } })!.about).toBe(literal);
    expect(readText('src/coachpage/PublicCoachPage.tsx')).not.toMatch(/dangerouslySetInnerHTML|innerHTML/);
  });

  it('S-08 T10 web links, emails and spelled "at ... dot com" are refused as contact details', () => {
    for (const t of ['www.myclasses.com', 'https://wa.me/919876543210', 'ria.coach@example.com', 'name [at] gmail.com']) expect(withAbout(pad(t)).about, t).toBe(CONTACT);
  });
});
