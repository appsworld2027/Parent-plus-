import { describe, expect, it } from 'vitest';
import { dayList, daysOf, draftTimings, hourList, minutesOf, batchNames, placeOf, venueOf, missingDetails, linkOf, assetSnapshot, addedOnPublish } from '../src/v6/identity/facts';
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
    expect(venueOf([])).toBe('studio'); expect(venueOf(['online'])).toBe('online'); expect(venueOf(['home'])).toBe('home'); expect(venueOf(['offline', 'online'])).toBe('studio');
  });
  it('publishing names the facts that are still missing', () => {
    expect(missingDetails({ age_group: '', area: ' ' })).toEqual(['age', 'area']); expect(missingDetails({ age_group: '5 to 12', area: 'Indiranagar' })).toEqual([]);
  });
  it('the public link is the slug when there is one, else the token', () => {
    expect(linkOf('https://a.test', 'ananya-art', 'tok')).toBe('https://a.test/c/ananya-art'); expect(linkOf('https://a.test', '', 'tok')).toBe('https://a.test/c/tok');
  });
  it('draft timings are what publishing would show: live batches, the next 14 days, no child names', () => {
    const now = new Date('2026-12-23T00:00:00Z'), s = (batch_id: string, starts: string, status = 'scheduled') => ({ batch_id, starts_at: starts, ends_at: new Date(Date.parse(starts) + 3_600_000).toISOString(), status });
    const got = draftTimings([{ id: 'b1', name: 'Beginners', archived_at: null }, { id: 'b2', name: 'Mira and friends', archived_at: null }, { id: 'b3', name: 'Old', archived_at: '2026-01-01' }],
      [s('b1', '2026-12-25T10:30:00Z'), s('b1', '2027-01-01T10:30:00Z'), s('b2', '2026-12-28T11:30:00Z'), s('b3', '2026-12-25T10:30:00Z'), s('b1', '2026-12-26T10:30:00Z', 'cancelled'), s('b1', '2027-02-01T10:30:00Z'), s('b1', '2026-12-01T10:30:00Z')], 'Asia/Kolkata', ['Mira'], now);
    expect(got).toEqual([t('Class group', 'Mon', '17:00'), t('Beginners', 'Fri', '16:00')]);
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
