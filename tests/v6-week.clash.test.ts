// V6.4 CHG-02, 13 to 17 and V6-R-59, 61, 63: the time row's words, clashes, exact repeats, the next free time. Fictional classes only.
import { describe, expect, it } from 'vitest';
import { clashOf, clockText, freeOf, pickTime, sameTimeAs, timeRange, withoutRepeats } from '../src/v6/week/clash';
import { classRows, type Day, type Sitting } from '../src/v6/week/week';

const on = (days: string, start: string, end: string, name: string): Sitting[] => days.split(' ').map(d => ({ day: d as Day, start, end, name }));
const WEEK = [...on('Mon Wed Fri', '16:00', '17:00', 'Beginners'), ...on('Mon Wed Fri', '17:00', '18:00', 'Intermediate'), ...on('Mon Wed Fri', '18:00', '19:00', 'Advanced')];

describe('the time row', () => {
  it('writes the time with its minutes, also at noon and midnight', () => { expect(['16:00', '12:05', '00:30', '09:10'].map(clockText)).toEqual(['4:00 PM', '12:05 PM', '12:30 AM', '9:10 AM']); });
  it('starts from 4:00 PM when nothing was picked, and changes only the part that was picked', () => {
    expect(pickTime('', 'open', '')).toBe('16:00'); expect(pickTime('10:10', 'open', '')).toBe('10:10');
    expect(pickTime('16:12', 'hour', '5')).toBe('17:12'); expect(pickTime('09:00', 'hour', '12')).toBe('00:00'); expect(pickTime('16:00', 'hour', '12')).toBe('12:00');
    expect(pickTime('16:12', 'minutes', '35')).toBe('16:35'); expect(pickTime('16:00', 'half', 'AM')).toBe('04:00'); expect(pickTime('00:00', 'half', 'PM')).toBe('12:00');
  });
  it('writes a class from its start to its real end', () => {
    expect(timeRange('16:00', '17:00')).toBe('4 – 5 PM'); expect(timeRange('11:00', '12:00')).toBe('11 AM – 12 PM'); expect(timeRange('16:30', '17:15')).toBe('4:30 – 5:15 PM');
  });
});
describe('a new class at a time that is taken', () => {
  it('names the classes, their days and times, and offers the next time that is free on every day picked', () => {
    const c = clashOf(WEEK, { days: ['Wed', 'Mon'], start: '16:00', name: 'Clay' })!;
    expect(c.repeat).toBe(false); expect(c.classes).toEqual([{ name: 'Beginners', days: ['Mon', 'Wed'], start: '16:00', end: '17:00' }]);
    expect(c.free).toBe('19:00'); expect(c.days.map(d => d.day)).toEqual(['Mon', 'Wed']);
    expect(c.days[0].classes.map(x => [x.name, x.hit])).toEqual([['Beginners', true], ['Intermediate', false], ['Advanced', false]]);
  });
  it('goes by the real end of a class, and by one hour for the new one', () => {
    const long = on('Mon', '16:00', '17:30', 'Studio'); expect(clashOf(long, { days: ['Mon'], start: '17:00', name: 'Clay' })?.free).toBe('17:30');
    expect(clashOf(on('Mon', '16:00', '16:30', 'Short'), { days: ['Mon'], start: '16:30', name: 'Clay' })).toBeNull(); expect(clashOf(long, { days: ['Mon'], start: '15:30', name: 'Clay' })).not.toBeNull();
    expect(clashOf(long, { days: ['Mon'], start: '15:00', name: 'Clay' })).toBeNull(); expect(clashOf(long, { days: ['Tue'], start: '16:00', name: 'Clay' })).toBeNull();
  });
  it('offers nothing after eight in the evening', () => { expect(clashOf(on('Mon', '20:00', '21:00', 'Late'), { days: ['Mon'], start: '20:00', name: 'Clay' })?.free).toBeNull(); expect(freeOf(on('Mon', '19:00', '20:00', 'Late'), ['Mon'], '19:00')).toBe('20:00'); });
  it('says nothing while a day or the time is missing', () => { expect(clashOf(WEEK, { days: [], start: '16:00', name: 'Clay' })).toBeNull(); expect(clashOf(WEEK, { days: ['Mon'], start: '', name: 'Clay' })).toBeNull(); });
  it('knows an exact repeat: every day picked has this class at this time already', () => {
    expect(clashOf(WEEK, { days: ['Mon', 'Fri'], start: '16:00', name: ' beginners ' })?.repeat).toBe(true);
    expect(clashOf(WEEK, { days: ['Mon', 'Tue'], start: '16:00', name: 'Beginners' })?.repeat).toBe(false); expect(clashOf(WEEK, { days: ['Mon'], start: '16:30', name: 'Beginners' })?.repeat).toBe(false);
  });
  it('saves an exact repeat once', () => {
    const more = [...on('Mon Tue', '16:00', '17:00', 'BEGINNERS'), ...on('Tue', '16:00', '17:00', 'Beginners')];
    expect(withoutRepeats(WEEK, more)).toEqual(on('Tue', '16:00', '17:00', 'BEGINNERS'));
  });
});
describe('"Same time as" under a class', () => {
  it('names every other class with the days they share, never the class itself', () => {
    const week = [...on('Mon Wed', '16:00', '17:00', 'Art'), ...on('Mon', '16:30', '17:30', 'Clay'), ...on('Wed Thu', '15:30', '16:30', 'Dance')], rows = classRows(week);
    expect(sameTimeAs(rows[0], rows)).toEqual([{ name: 'Clay', days: ['Mon'] }, { name: 'Dance', days: ['Wed'] }]);
    expect(sameTimeAs(rows[1], rows)).toEqual([{ name: 'Art', days: ['Mon'] }]); expect(sameTimeAs(classRows(WEEK)[0], classRows(WEEK))).toEqual([]);
  });
});
