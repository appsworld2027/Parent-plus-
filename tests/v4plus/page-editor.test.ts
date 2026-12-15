// W3.2 page editor + preview (8.01, 8.04, 8.10, 8.11): pure rules. Fictional data only.
import { describe, expect, it } from 'vitest';
import { editorErrors, previewPage, seedValues } from '../../src/coachpage/pageEditor';
import { emptyValues } from '../../src/coachpage/page';
import { emptyV2 } from '../../src/coachpage/pageV2';

const v1 = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const ctx = { coachName: 'Fictional Coach', themeKey: 'mint' as const, pack: 'drawing', photoUrl: null, timings: [] };

describe('8.10 editor errors (one map, same validators as publish)', () => {
  it('a clean draft has no errors', () => expect(editorErrors(v1, emptyV2(), ['Kabir Rao'])).toEqual({}));
  it('v1 and v2 field errors arrive together, keyed by field', () => {
    const e = editorErrors({ ...v1, about: 'Call 9876543210 now for the clay classes' }, { ...emptyV2(), slug: 'x', philosophy: 'Email me at a@b.in' }, []);
    expect(Object.keys(e).sort()).toEqual(['about', 'philosophy', 'slug']);
  });
  it('a roster child name is refused in a programme outcome and in the slug', () => {
    const e = editorErrors(v1, { ...emptyV2(), slug: 'kabir-clay', programmes: [{ name: 'Basics', outcomes: ['Kabir makes pots'] }] }, ['Kabir Fictional']);
    expect(e.slug).toBeTruthy(); expect(e['programmes.0.outcomes.0']).toBeTruthy();
  });
});

describe('8.11 previewPage builds the exact public shape from the draft', () => {
  it('trims, drops blank programmes and outcomes, null slug when empty, carries theme and pack', () => {
    const p = previewPage({ ...v1, about: '  ' + v1.about + ' ' }, { ...emptyV2(), programmes: [{ name: ' Basics ', outcomes: [' Pinch pots ', '  '] }, { name: '  ', outcomes: [] }] }, ctx);
    expect(p.about).toBe(v1.about); expect(p.slug).toBeNull(); expect(p.theme_key).toBe('mint'); expect(p.pack).toBe('drawing'); expect(p.coach_name).toBe('Fictional Coach');
    expect(p.programmes).toEqual([{ name: 'Basics', outcomes: ['Pinch pots'] }]);
  });
  it('contains only whitelisted public keys (no draft-only or private field leaks)', () => {
    const p = previewPage(v1, { ...emptyV2(), slug: 'fictional-clay' }, ctx);
    expect(Object.keys(p).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'contact_channels', 'experience', 'pack', 'philosophy', 'photo_url', 'price_note', 'programmes', 'qualifications', 'slug', 'teaching_modes', 'theme_key', 'timings']);
  });
});

describe('8.01 / 8.04 seedValues fills only empty fields and reports which', () => {
  const draft = { values: { activity: 'Drawing', about: 'Drawing classes. Children learn shapes.', age_group: 'Ages 6 to 9', area: '', price_note: '' }, prefilled: ['activity', 'about', 'age_group'] as ('activity' | 'about' | 'age_group')[] };
  it('empty page takes the draft; area and price stay empty', () => {
    const r = seedValues(emptyValues(), draft); expect(r.values.activity).toBe('Drawing'); expect(r.values.area).toBe(''); expect(r.prefilled).toEqual(['activity', 'about', 'age_group']);
  });
  it('the coach\'s own text is never overwritten', () => {
    const r = seedValues(v1, draft); expect(r.values).toEqual(v1); expect(r.prefilled).toEqual([]);
  });
});
