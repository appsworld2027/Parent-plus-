import { describe, expect, it } from 'vitest';
import { dayList, daysOf, draftTimings, hourList, minutesOf, batchNames, placeOf, venueOf, linkOf, assetSnapshot, addedOnPublish, publishable, corrected, shownOnPage, replacedWords } from '../src/v6/identity/facts';
import { pageQr } from '../src/creative';
import { V4_THEME } from '../src/identity';

const t = (label: string, day: string, time: string, minutes = 60) => ({ label, day, time, minutes, seats: null });
const WEEK = [t('Beginners', 'Fri', '16:00'), t('Beginners', 'Mon', '16:00'), t('Intermediate', 'Mon', '17:00'), t('Advanced', 'Wed', '18:30', 45)];

describe('V6 identity facts', () => {
  it('days come once each, Monday first', () => expect(dayList(daysOf(WEEK))).toBe('Mon · Wed · Fri'));
  it('times are the clock words V6 uses, earliest first', () => expect(hourList(WEEK)).toBe('4 PM · 5 PM · 6:30 PM'));
  it('noon and midnight read as 12', () => expect(hourList([t('a', 'Mon', '00:00'), t('b', 'Mon', '12:00')])).toBe('12 AM · 12 PM'));
  it('batches are counted by name, in timetable order', () => expect(batchNames(WEEK)).toEqual(['Beginners', 'Intermediate', 'Advanced']));
  it('session length is the commonest one, none without classes', () => { expect(minutesOf(WEEK)).toBe(60); expect(minutesOf([])).toBeNull(); });
  it('the place is the part of the area before the comma', () => expect(placeOf('Indiranagar, Bengaluru')).toBe('Indiranagar'));
  it('the venue word follows how the coach said they teach', () => {
    expect(venueOf([])).toBeNull(); expect(venueOf(['online'])).toBe('page.online'); expect(venueOf(['home'])).toBe('page.home'); expect(venueOf(['offline', 'online'])).toBe('profprev.studio');
  });
  it('the public link is the slug when there is one, else the token', () => {
    expect(linkOf('https://a.test', 'ananya-art', 'tok')).toBe('https://a.test/c/ananya-art'); expect(linkOf('https://a.test', '', 'tok')).toBe('https://a.test/c/tok');
  });
  it('an address that names a child who joined after publishing is not shared: the page’s other address is', () => {
    for (const child of ['Ananya', 'Ananya Kumar']) expect(linkOf('https://a.test', 'ananya-art', 'tok', [child])).toBe('https://a.test/c/tok');
    expect(linkOf('https://a.test', 'ananya-art', 'tok', ['Mira'])).toBe('https://a.test/c/ananya-art');
  });
  it('draft timings are what publishing would show: live batches, the next 14 days, no child names', () => {
    const now = new Date('2026-12-23T00:00:00Z'), s = (batch_id: string, starts: string, status = 'scheduled') => ({ batch_id, starts_at: starts, ends_at: new Date(Date.parse(starts) + 3_600_000).toISOString(), status });
    const got = draftTimings([{ id: 'b1', name: 'Beginners', archived_at: null }, { id: 'b2', name: 'Mira and friends', archived_at: null }, { id: 'b3', name: 'Old', archived_at: '2026-01-01' }],
      [s('b1', '2026-12-25T10:30:00Z'), s('b1', '2027-01-01T10:30:00Z'), s('b2', '2026-12-28T11:30:00Z'), s('b3', '2026-12-25T10:30:00Z'), s('b1', '2026-12-26T10:30:00Z', 'cancelled'), s('b1', '2027-02-01T10:30:00Z'), s('b1', '2026-12-01T10:30:00Z')], 'Asia/Kolkata', ['Mira'], now);
    expect(got).toEqual([{ ...t('Class group', 'Mon', '17:00'), group: 2 }, { ...t('Beginners', 'Fri', '16:00'), group: 1 }]);
  });
  it('the files and the QR code are made only from a live https page link', () => {
    const token = 'ab'.repeat(32), facts = { coachName: 'Ananya', activity: 'Drawing', area: 'Indiranagar', ageGroup: '5 to 12', about: 'A gentle art programme for young children.', timings: WEEK };
    const live = assetSnapshot(facts, `https://coach.example.test/c/${token}`);
    expect(live.status).toBe('published'); expect(live.timings).toContain('Mon · 4 PM · Beginners');
    expect(pageQr(live, 'plain', V4_THEME, 'https://coach.example.test', 114, []).ok).toBe(true);
    expect(pageQr(assetSnapshot(facts, `http://localhost/c/${token}`), 'plain', V4_THEME, 'http://localhost', 114, [])).toEqual({ ok: false, reason: 'unsafe_link' });
    expect(assetSnapshot(facts, null).status).toBe('draft');
  });
});

describe('which classes Publish adds to the public page', () => {
  const b = (id: string, show_on_page: boolean, page_left_off?: boolean, archived_at: string | null = null) => ({ id, show_on_page, page_left_off, archived_at });
  const ids = (all: ReturnType<typeof b>[]) => addedOnPublish(all, all.filter(x => !x.show_on_page && !x.archived_at)).map(x => x.id);
  it('every class not left off, including one made since the last Publish', () => expect(ids([b('1', true, false), b('new', false, false), b('left', false, true)])).toEqual(['new']));
  it('where the account cannot yet say what was left off: all the first time, and none once one is on the page', () => {
    expect(ids([b('1', false), b('2', false)])).toEqual(['1', '2']);
    expect(ids([b('1', true), b('2', false)])).toEqual([]);
    expect(ids([b('1', true, undefined, '2026-01-01'), b('2', false)])).toEqual(['2']);
  });
});

// Publishing never waits on words no V6 screen can change: what cannot be published is replaced by the library's words or left out.
describe('the words Publish sends', () => {
  const library = { activity: 'Drawing', about: 'A gentle art programme that builds hand skills and confidence.' };
  const typed = { activity: 'Art with me', about: 'My own long words about the classes that I run here.', age_group: '5 to 9', area: 'Indiranagar', price_note: '' };
  it('what the coach typed is kept', () => expect(publishable(typed, library, [])).toEqual(typed));
  it('blank words are filled from the library, and blank details stay blank', () => expect(publishable({ activity: '', about: ' ', age_group: '', area: '', price_note: '' }, library, [])).toEqual({ ...library, age_group: '', area: '', price_note: '' }));
  it('words that name a child give way to the library’s, and a detail that cannot be shown is left out', () => {
    expect(publishable({ ...typed, about: 'Classes where Zebulon learns to draw with care.', area: '12 MG Road' }, library, ['Zebulon'])).toEqual({ ...typed, about: library.about, area: '' });
  });
});

describe('correcting what parents read (the quiet panel on Your page)', () => {
  const was = { activity: 'Art', about: 'Drawing classes for young children, in small friendly groups.', age_group: '5 – 12 years', area: 'Indiranagar', price_note: '' };
  const library = { activity: 'Drawing', about: 'Library words about these drawing classes for children.' };
  it('saves the three facts and leaves the coach words alone', () =>
    expect(corrected(was, library, [], { age_group: ' 6 – 9 years ', area: 'Koramangala', price_note: '1500 a month' }))
      .toEqual({ values: { ...was, age_group: '6 – 9 years', area: 'Koramangala', price_note: '1500 a month' } }));
  it('a fact can be cleared', () => expect(corrected(was, library, [], { age_group: '', area: '', price_note: '' })).toEqual({ values: { ...was, age_group: '', area: '' } }));
  it('names what cannot be shown instead of dropping it silently', () =>
    expect(corrected(was, library, ['Fictional Child'], { age_group: '6', area: '12 Fictional Road', price_note: 'Call 9876543210' })).toEqual({ fields: ['area', 'price_note'] }));
  it('a class is shown unless the coach left it off', () => {
    expect(shownOnPage({ show_on_page: true }, false)).toBe(true);
    expect(shownOnPage({ show_on_page: false, page_left_off: false }, false)).toBe(true);
    expect(shownOnPage({ show_on_page: false, page_left_off: true }, true)).toBe(false);
    // Before candidate 202612232000 nothing records "left off": only what Publish would add counts.
    expect(shownOnPage({ show_on_page: false }, true)).toBe(true);
    expect(shownOnPage({ show_on_page: false }, false)).toBe(false);
  });
});

describe('what Publish may not do quietly', () => {
  const was = { activity: 'Art', about: 'My own words.', age_group: '6', area: '12 Fictional Road', price_note: '' };
  it('names each of the coach’s own words that would be replaced or left out, and no blank that was filled', () => {
    expect(replacedWords(was, { ...was, about: 'Library words', area: '', price_note: 'x' })).toEqual(['about', 'area']);
    expect(replacedWords(was, was)).toEqual([]);
  });
});
