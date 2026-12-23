// V6 W2 week rules (V6-SCR-05 and 06): V6-R-12 one row per class name and time; never invent a class.
import { describe, expect, test } from 'vitest';
import { classRows, manualSessions, parseWeek, timeLabel, weekCounts } from '../src/v6/week/week';

const brief = (t: string) => parseWeek(t).map(s => `${s.day} ${s.start}-${s.end} ${s.name}`);

describe('parseWeek', () => {
  test('reads V6’s own way of saying a week', () => {
    const all = parseWeek('Mon Wed Fri 4pm Beginners, Mon Wed Fri 5pm Intermediate, Mon Wed Fri 6pm Advanced');
    expect(all).toHaveLength(9);
    expect(all[0]).toEqual({ day: 'Mon', start: '16:00', end: '17:00', name: 'Beginners' });
    expect(classRows(all).map(r => r.name)).toEqual(['Beginners', 'Intermediate', 'Advanced']);
  });
  test('commas between days do not lose days, and a trailing name stays with its class', () => {
    expect(brief('Mon, Wed, Fri 4pm Beginners')).toEqual(['Mon 16:00-17:00 Beginners', 'Wed 16:00-17:00 Beginners', 'Fri 16:00-17:00 Beginners']);
    expect(brief('Tue 5:30 PM, Sketching')).toEqual(['Tue 17:30-18:30 Sketching']);
  });
  test('a spoken week: full day names, p.m., filler words and two sentences', () => {
    expect(brief('I teach beginners on Monday and Wednesday at 4 p.m. Advanced class every Saturday at 10 a.m.'))
      .toEqual(['Mon 16:00-17:00 Beginners', 'Wed 16:00-17:00 Beginners', 'Sat 10:00-11:00 Advanced']);
  });
  test('a timetable: ranges of days, ranges of time, 24-hour clock', () => {
    expect(brief('Mon-Wed 4-5:30pm Colour Lab')).toEqual(['Mon 16:00-17:30 Colour Lab', 'Tue 16:00-17:30 Colour Lab', 'Wed 16:00-17:30 Colour Lab']);
    expect(brief('Thursday 16:30 Phonics')).toEqual(['Thu 16:30-17:30 Phonics']);
    expect(brief('Sat 11-12 pm Kids')).toEqual(['Sat 11:00-12:00 Kids']);
  });
  test('never invents a class: no day, no time, or an unclear hour gives nothing', () => {
    for (const t of ['', 'Beginners at 4pm', 'Monday Beginners', 'Monday at 4 Beginners', 'Fictional sample feedback from the test transcriber. Nothing was recognised from the recording.', 'Sunday market 2026']) expect(parseWeek(t)).toEqual([]);
  });
  test('words that only look like days are part of the name', () => {
    expect(brief('Fri 6pm Sunshine Monsters')).toEqual(['Fri 18:00-19:00 Sunshine Monsters']);
  });
  test('a class with no name is called My class, as V6 does; the same class twice counts once', () => {
    expect(brief('Mon 4pm')).toEqual(['Mon 16:00-17:00 My class']);
    expect(parseWeek('Mon 4pm Art; Mon 4pm Art')).toHaveLength(1);
  });
  test('a class that would run past midnight is refused', () => { expect(parseWeek('Mon 11:30pm Art')).toEqual([]); });
});

describe('classes, not sessions (V6-R-12)', () => {
  const week = parseWeek('Fri Mon 4pm Beginners, Tue 5pm Beginners, Mon 4pm Advanced');
  test('one row per class name and time, days in week order', () => {
    expect(classRows(week).map(r => `${r.name} ${r.days.join(' ')} ${r.start}`)).toEqual(['Beginners Mon Fri 16:00', 'Beginners Tue 17:00', 'Advanced Mon 16:00']);
  });
  test('classes counts names, sessions counts weekly sittings', () => { expect(weekCounts(week)).toEqual({ classes: 2, sessions: 4 }); });
  test('V6 writes the time short', () => { expect([timeLabel('16:00'), timeLabel('09:30'), timeLabel('12:00'), timeLabel('00:15')]).toEqual(['4 PM', '9:30 AM', '12 PM', '12:15 AM']); });
});

describe('by hand', () => {
  test('days, a time and a name', () => {
    expect(manualSessions(['Tue', 'Thu'], '4:00 PM', ' Beginners ')).toEqual([
      { day: 'Tue', start: '16:00', end: '17:00', name: 'Beginners' }, { day: 'Thu', start: '16:00', end: '17:00', name: 'Beginners' }]);
  });
  test('a time that cannot be read gives nothing', () => { expect(manualSessions(['Tue'], '4', 'Art')).toEqual([]); expect(manualSessions([], '4pm', 'Art')).toEqual([]); });
  test('the name the coach typed is kept, even if it has day words in it', () => { expect(manualSessions(['Mon'], '4pm', 'Sunday Painters')[0].name).toBe('Sunday Painters'); });
});

// P280: "Sun 4 pm Clay, 5 pm Collage, 6 pm Craft" kept only Clay. A later time with no day of its own belongs to the day just said.
describe('several classes after one day', () => {
  const short = (text: string) => parseWeek(text).map(s => `${s.day} ${s.start} ${s.name}`);
  test('every class of the day is kept', () => {
    expect(short('Sun 4 pm Clay, 5 pm Collage, 6 pm Craft')).toEqual(['Sun 16:00 Clay', 'Sun 17:00 Collage', 'Sun 18:00 Craft']);
  });
  test('the days carry on until another day is said, and not past the end of the sentence', () => {
    expect(short('Mon, Wed 4pm Art, 5pm Craft, Fri 6pm Clay. 7pm Music')).toEqual(['Mon 16:00 Art', 'Wed 16:00 Art', 'Mon 17:00 Craft', 'Wed 17:00 Craft', 'Fri 18:00 Clay']);
  });
  test('a time before any day is still not guessed', () => { expect(short('5pm Collage, Sun 4pm Clay')).toEqual(['Sun 16:00 Clay']); });
});
