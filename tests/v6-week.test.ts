// V6 W2 week rules (V6-SCR-05 and 06): V6-R-12 one row per class name and time; never invent a class.
import { describe, expect, test } from 'vitest';
import { classRows, manualSessions, notRead, parseWeek, stillMissing, rowKey, timeLabel, weekCounts } from '../src/v6/week/week';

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
  test('classes counts the rows of Your week, one per name and time; sessions counts weekly sittings (V6.5 CHG-30, QA-DEF-14994)', () => { expect(weekCounts(week)).toEqual({ classes: 3, sessions: 4 }); expect(weekCounts(parseWeek('Mon 4pm Beginners, Mon 6pm Beginners, Tue 5pm Clay'))).toEqual({ classes: 3, sessions: 3 }); expect(weekCounts(parseWeek('Mon Wed Fri 4pm Beginners'))).toEqual({ classes: 1, sessions: 3 }); });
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

// QA-DEF-13347, ruling of P125: V6 has no field for a place, so it comes from the coach's own words.
describe('the place said with a class', () => {
  const places = (text: string) => parseWeek(text).map(s => `${s.day} ${s.start} ${s.name}${s.place ? ` @ ${s.place}` : ''}`);
  test('stands after "at", typed or spoken, wherever the day and time are', () => {
    expect(places('Mon 4 PM Beginners at Kothrud')).toEqual(['Mon 16:00 Beginners @ Kothrud']); expect(places('Beginners at Bandra Studio, Mon 4pm')).toEqual(['Mon 16:00 Beginners @ Bandra Studio']);
    expect(places('I teach beginners at Kothrud on Monday at 4 p.m. Advanced class at the sports hall every Saturday at 10 a.m.')).toEqual(['Mon 16:00 Beginners @ Kothrud', 'Sat 10:00 Advanced @ Sports hall']);
    expect(places('Tue 5pm Clay @ Hall 2')).toEqual(['Tue 17:00 Clay @ Hall 2']); expect(places('Mon 4pm at Kothrud')).toEqual(['Mon 16:00 My class @ Kothrud']);
  });
  test('several places in one week, each with its own class; what was not said is not guessed', () => {
    expect(places('Mon 4pm Beginners at Kothrud, 6pm Advanced at Baner, Wed 4pm Beginners at Baner, Fri 5pm Craft')).toEqual(['Mon 16:00 Beginners @ Kothrud', 'Mon 18:00 Advanced @ Baner', 'Wed 16:00 Beginners @ Baner', 'Fri 17:00 Craft']);
  });
  test('home is a place; whose home it is stays unsaid, because the owner of it may be a child', () => {
    expect(places('Mon 4pm Beginners at home')).toEqual(['Mon 16:00 Beginners @ Home']); expect(places('Mon 4pm Beginners at Aarav’s home')).toEqual(['Mon 16:00 Beginners @ Home']); expect(places("Mon 4pm Beginners at Mira's house")).toEqual(['Mon 16:00 Beginners @ Home']);
  });
  test('words that are no place', () => {
    expect(places('Beginners on Monday at 4pm')).toEqual(['Mon 16:00 Beginners']); expect(places('Mon 4pm Yoga at night')).toEqual(['Mon 16:00 Yoga at night']); expect(places('Mon 4pm Kids at beginner level')).toEqual(['Mon 16:00 Kids at beginner level']);
    expect(places('Mon 6pm Art at 6')).toEqual(['Mon 18:00 Art at 6']); expect(parseWeek('Monday at 4 Beginners')).toEqual([]); expect(places('Mon 4pm at Kothrud Beginners')).toEqual(['Mon 16:00 Kothrud Beginners']);
  });
  test('words after the place stay with the name', () => { expect(places('Mon 4pm Beginners at Kothrud for kids')).toEqual(['Mon 16:00 Beginners for kids @ Kothrud']); });
  test('one class at two places is two rows, and each row can be removed alone', () => {
    const week = parseWeek('Mon 4pm Beginners at Kothrud, Wed 4pm Beginners at Baner, Fri 4pm Beginners at Baner'), rows = classRows(week);
    expect(rows.map(r => `${r.place} ${r.days.join(' ')}`)).toEqual(['Kothrud Mon', 'Baner Wed Fri']); expect(week.filter(s => rowKey(s) !== rows[0].key).map(s => s.day)).toEqual(['Wed', 'Fri']); expect(weekCounts(week).classes).toBe(2);
  });
});
describe('a class said without a time (QA-DEF-13487)', () => {
  const missed = (text: string) => notRead(text).map(m => m.name || m.days.join(' '));
  test('is named, so that it is never dropped without a word', () => {
    expect(missed('Sat 10am Clay, Sunday Dance')).toEqual(['Dance']); expect(parseWeek('Sat 10am Clay, Sunday Dance').map(s => s.name)).toEqual(['Clay']);
    expect(missed('Mon 4pm Art\nTue Thu Sketching\nFri 5pm Craft')).toEqual(['Sketching']); expect(missed('Mon 4pm Art; Sunday Clay at Baner')).toEqual(['Clay']);
  });
  test('a day alone beside a class is named; day headings on lines of their own, as in a photo, are not', () => { expect(missed('Mon 4pm Art, and Tuesday')).toEqual(['Tue']); expect(missed('Monday\nWednesday\nMon 4pm Art')).toEqual([]); });
  test('it is settled once such a class is in the week', () => {
    const [dance] = notRead('Sat 10am Clay, Sunday Dance'), [tue] = notRead('Mon 4pm Art, and Tuesday');
    expect(stillMissing([dance, tue], parseWeek('Sat 10am Clay'))).toEqual([dance, tue]); expect(stillMissing([dance, tue], parseWeek('Sun 11am dance, Tue 5pm Art'))).toEqual([]);
  });
  test('two on one line stay two, wherever the timed one stands (review of #834)', () => {
    for (const text of ['Sat 10am Clay, Sunday Dance, Tuesday Pottery', 'Sunday Dance, Tuesday Pottery, Sat 10am Clay', 'Sunday Dance, Sat 10am Clay, Tuesday Pottery']) {
      expect(missed(text), text).toEqual(['Dance', 'Pottery']); expect(brief(text), text).toEqual(['Sat 10:00-11:00 Clay']);
      expect(stillMissing(notRead(text), parseWeek('Sun 11am Dance, Tue 5pm Pottery')), text).toEqual([]);
    }
    expect(brief('Mon Beginners, Wed 4pm Beginners')).toEqual(['Mon 16:00-17:00 Beginners', 'Wed 16:00-17:00 Beginners']); expect(brief('Mon Beginners, Wed 4pm')).toEqual(['Mon 16:00-17:00 Beginners', 'Wed 16:00-17:00 Beginners']);
  });
  test('words before the first day still belong to the class, as before', () => { expect(brief('Free play, Sun 5:30 PM Art')).toEqual(['Sun 17:30-18:30 Free play Art']); });
  test('a day off is no class: nothing is said of it and it joins no other (review of #834)', () => {
    for (const off of ['Mon Wed 4pm Art, Friday off', 'Mon 4pm Art, no class on Sunday', 'Mon 4pm Art. Tuesday is my holiday', 'Mon 4pm Art, Sunday closed', 'Mon 4pm Art, Sunday is a rest day', 'Mon 4pm Art, Saturday free', 'Mon 4pm Art. I don’t teach on Sunday', "Mon 4pm Art. We do not have classes on Sunday"]) expect(missed(off), off).toEqual([]);
    expect(brief('Friday off, Mon 4pm Art')).toEqual(['Mon 16:00-17:00 Art']); expect(missed('Mon 4pm Art, Sunday Free play')).toEqual(['Free play']); expect(missed('Mon 4pm Art, Sunday Break dance')).toEqual(['Break dance']);
  });
  test('a time that cannot be meant counts as none', () => { expect(missed('Mon 4pm Art, Tue 5pm to 4pm Dance')).toEqual(['Dance']); });
  test('nothing is said of a week that was read, of days waiting for their time, or of words that name no day', () => {
    for (const whole of ['Mon, Wed 4pm Beginners', 'Mon Wed Fri 4pm Beginners, Mon Wed Fri 5pm Intermediate', 'Sun 4 pm Clay, 5 pm Collage, 6 pm Craft', 'Tue 5pm, Sketching', 'My timetable\nMonday Wednesday 4:00 PM Beginners']) expect(missed(whole), whole).toEqual([]);
  });
});
