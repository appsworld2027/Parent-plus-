// QA-DEF-14402: a week said as people say it. Two classes joined by "and" stay two; what was not read is said; nothing is guessed.
import { describe, expect, test } from 'vitest';
import { classRows, notRead, parseWeek, stillMissing } from '../src/v6/week/week';

/** "Beginners Mon Wed 16:00" per class, and after a "?" what the coach is told was not read. */
const read = (t: string) => [...classRows(parseWeek(t)).map(r => `${r.name} ${r.days.join(' ')} ${r.start}${r.place ? ` @ ${r.place}` : ''}`), ...notRead(t).map(m => `? ${m.name || m.days.join(' ') || m.time}${m.time ? ' (day)' : ''}`)];
const TWO = ['Beginners Mon Wed 16:00', 'Advanced Sat 10:00'];

describe('two classes in one sentence', () => {
  test.each([
    'beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am',
    'Beginners on Monday and Wednesday at 4 p.m. and advanced on Saturday at 10 a.m.',
    'I teach beginners on Monday and Wednesday at 4 pm and then advanced on Saturday at 10 am',
    'beginners Monday and Wednesday 4 pm, and advanced Saturday 10 am',
    'beginners at 4 pm on Monday and Wednesday and advanced at 10 am on Saturday',
    'Beginners at 4 pm on Monday, Wednesday and advanced at 10 am on Saturday',
    'Monday and Wednesday 4 pm beginners and Saturday 10 am advanced',
    'on Mondays and Wednesdays at 4 pm I teach beginners and on Saturdays at 10 am advanced',
    '4 pm Monday and Wednesday beginners and 10 am Saturday advanced',
    'beginners Monday & Wednesday 4pm & advanced Saturday 10am',
    'beginners Monday Wednesday 4 pm advanced Saturday 10 am',
    'Monday Wednesday 4 pm beginners Saturday 10 am advanced',
    'beginners from 4 pm to 5 pm on Monday and Wednesday and advanced from 10 am to 11 am on Saturday',
    'beginners on Monday and Wednesday between 4 and 5 pm and advanced on Saturday at 10 am',
    'beginners Monday aur Wednesday ko 4 pm aur advanced Saturday ko 10 am',
    'Monday aur Wednesday ko 4 pm beginners hai aur Saturday ko 10 am advanced hai',
    'beginners Monday aur Wednesday ko shaam 4 baje aur advanced Saturday ko subah 10 baje',
    'Somvar aur Budhvar ko shaam 4 baje beginners phir Shanivar ko subah 10 baje advanced',
    'beginners Monday and Wednesday at 4 in the evening and advanced Saturday at 10 in the morning',
    "beginners Monday and Wednesday 4 o'clock in the evening and advanced Saturday 10 o'clock in the morning",
    'beginners Monday aur Wednesday 4 se 5 pm aur advanced Saturday 10 se 11 am',
  ])('%s', text => { expect(read(text)).toEqual(TWO); });

  test('three classes', () => {
    expect(read('beginners Monday 4 pm and intermediate Tuesday 5 pm and advanced Saturday and Sunday at 10 am')).toEqual(['Beginners Mon 16:00', 'Intermediate Tue 17:00', 'Advanced Sat Sun 10:00']);
    expect(read('Mon 4pm beginners and advanced Sat 10am and kids Sun 9am')).toEqual(['Beginners Mon 16:00', 'Advanced Sat 10:00', 'Kids Sun 09:00']);
  });
  test('a day range keeps its days', () => { expect(read('beginners Monday to Friday 4 pm and advanced Saturday 10 am')).toEqual(['Beginners Mon Tue Wed Thu Fri 16:00', 'Advanced Sat 10:00']); expect(read('beginners Monday se Friday 4 pm aur advanced Saturday 10 am')).toEqual(['Beginners Mon Tue Wed Thu Fri 16:00', 'Advanced Sat 10:00']); });
  test('each keeps its own place', () => { expect(read('beginners at Kothrud on Monday at 4 pm and advanced at Baner on Saturday at 10 am')).toEqual(['Beginners Mon 16:00 @ Kothrud', 'Advanced Sat 10:00 @ Baner']); });
});
describe('more everyday sentences', () => {
  test.each([
    ['I teach beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am', TWO],
    ['My name is Vikram and I teach beginners on Monday and Wednesday at 4 pm. And advanced on Saturday at 10 am', TWO],
    ['My beginners come on Monday and Wednesday at 4 pm and the advanced come on Saturday at 10 am', TWO],
    ['Beginners meet Monday and Wednesday at 4 pm while advanced meet Saturday at 10 am', TWO],
    ['beginners Monday and Wednesday four pm but advanced Saturday ten am', TWO],
    ['Beginners – Mon & Wed, 4–5 pm and Advanced – Sat, 10–11 am', TWO],
    ['Monday 4 pm beginners, 5 pm advanced and Saturday 10 am parents', ['Beginners Mon 16:00', 'Advanced Mon 17:00', 'Parents Sat 10:00']],
    ['Mondays and Wednesdays 4 to 5 pm beginners, Tuesdays and Thursdays 5 to 6 pm intermediate and Saturdays 10 am to 12 pm advanced', ['Beginners Mon Wed 16:00', 'Intermediate Tue Thu 17:00', 'Advanced Sat 10:00']],
    ['drawing and painting on Monday at 4 pm and clay and pottery on Saturday at 10 am', ['Drawing and painting Mon 16:00', 'Clay and pottery Sat 10:00']],
    ['kids aged 5 and 6 on Monday at 4 pm and kids aged 7 and 8 on Tuesday at 5 pm', ['Kids aged 5 and 6 Mon 16:00', 'Kids aged 7 and 8 Tue 17:00']],
    ['Sunday morning 9 am yoga and evening 5 pm art', ['Yoga Sun 09:00', 'Art Sun 17:00']],
    ['raviwar subah 9 baje skating aur somwar shaam 6 baje karate', ['Skating Sun 09:00', 'Karate Mon 18:00']],
    ['Monday aur Thursday shaam 5 baje se 6 baje tak beginners', ['Beginners Mon Thu 17:00']],
    ['Mera beginners batch Monday aur Wednesday ko 4 pm hai aur advanced batch Saturday ko 10 am hai', ['Beginners batch Mon Wed 16:00', 'Advanced batch Sat 10:00']],
    ['Monday ko shaam 5 baje beginners aur 6 baje advanced', ['Beginners Mon 17:00', '? Advanced']],
    ['beginners on Monday at 4 and Wednesday at 5 pm', ['Beginners Wed 17:00', '? Mon']],
    ['chess at 10 am and 5 pm on Saturday and Sunday', ['Chess Sat Sun 10:00', 'Chess Sat Sun 17:00']],
    ['beginners at 4 pm and advanced at 6 pm on Monday', ['Advanced Mon 18:00', '? Beginners (day)']],
    ['beginners Monday 4 pm and beginners Saturday', ['Beginners Mon 16:00', '? Sat']],
    ['Batch A Monday 4 pm and Batch B Tuesday 5 pm', ['Batch A Mon 16:00', 'Batch B Tue 17:00']],
    ['Monday 4 pm Batch A', ['Batch A Mon 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('the sentences of the review of #881 (P267)', () => {
  test.each([
    ['Except Sunday beginners daily at 4 pm', ['? Beginners daily (day)']],
    ['beginners Monday to Saturday except Wednesday at 4 pm', ['Beginners Mon Tue Thu Fri Sat 16:00']],
    ['beginners Monday to Friday at 4 pm, except Wednesday and Thursday', ['Beginners Mon Tue Fri 16:00']],
    ['Monday to Friday 4 pm beginners except Wednesday and Saturday 10 am advanced', ['Beginners Mon Tue Thu Fri 16:00', 'Advanced Sat 10:00']],
    ['Beginners on Monday at 4 pm with Meera and advanced on Saturday at 10 am', ['Beginners Mon 16:00', 'Advanced Sat 10:00']],
    ['Beginners on Monday at 4 pm at Baner with Meera', ['Beginners Mon 16:00 @ Baner']],
    ['Mon 4pm Kids with parents', ['Kids with parents Mon 16:00']],
    ['Kids on Monday at 4 pm for beginners', ['Kids for beginners Mon 16:00']],
    ['Monday 4 pm, 5 pm and 6 pm beginners', ['Beginners Mon 16:00', 'Beginners Mon 17:00', 'Beginners Mon 18:00']],
    ['On Monday I have two classes, beginners at 4 pm and advanced at 5 pm', ['Beginners Mon 16:00', 'Advanced Mon 17:00']],
    ['I have 3 batches: beginners Monday 4 pm, kids Tuesday 5 pm and advanced Saturday 10 am', ['Beginners Mon 16:00', 'Kids Tue 17:00', 'Advanced Sat 10:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('one class at two hours', () => {
  test('a second hour or a second day with its hour is the same class again', () => {
    expect(read('Art Monday at 4 pm and 6 pm')).toEqual(['Art Mon 16:00', 'Art Mon 18:00']);
    expect(read('Mon and Wed 4pm and 6pm Art')).toEqual(['Art Mon Wed 16:00', 'Art Mon Wed 18:00']);
    expect(read('Art Monday 4 and 6 pm')).toEqual(['Art Mon 16:00', 'Art Mon 18:00']);
    expect(read('beginners Monday 4 pm and Wednesday 6 pm')).toEqual(['Beginners Mon 16:00', 'Beginners Wed 18:00']);
    expect(read('Monday 4 pm and Wednesday 6 pm beginners')).toEqual(['Beginners Mon 16:00', 'Beginners Wed 18:00']);
  });
  test('another class at another hour of the same days', () => { expect(read('beginners Monday and Wednesday 4 pm and advanced 5 pm')).toEqual(['Beginners Mon Wed 16:00', 'Advanced Mon Wed 17:00']); });
});
describe('names with "and" stay whole', () => {
  test.each([
    ['Art and Craft on Monday at 4 pm', ['Art and Craft Mon 16:00']],
    ['Mon 4pm Art and Craft', ['Art and Craft Mon 16:00']],
    ['Mon 4pm Art & Craft', ['Art & Craft Mon 16:00']],
    ['Mon 4pm Art and Craft, Tue 5pm Clay', ['Art and Craft Mon 16:00', 'Clay Tue 17:00']],
    ['Mon 4pm art and craft and Tue 5pm clay', ['Art and craft Mon 16:00', 'Clay Tue 17:00']],
    ['Art and Craft Monday 4 pm and Clay Tuesday 5 pm', ['Art and Craft Mon 16:00', 'Clay Tue 17:00']],
    ['4 pm on Monday and Wednesday beginners', ['Beginners Mon Wed 16:00']],
    ['beginners Monday and Wednesday evening batch at 4 pm', ['Beginners evening batch Mon Wed 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('what was not read is said', () => {
  test.each([
    ['beginners on Monday at 4 pm and advanced on Saturday', ['Beginners Mon 16:00', '? Advanced']],
    ['beginners on Monday and advanced on Saturday at 10 am', ['Advanced Sat 10:00', '? Beginners']],
    ['beginners on Monday at 4 pm and advanced', ['Beginners Mon 16:00', '? Advanced']],
    ['beginners at 4 pm and advanced on Saturday at 10 am', ['Advanced Sat 10:00', '? Beginners (day)']],
    ['Mon 4pm Art and Tuesday', ['Art Mon 16:00', '? Tue']],
    ['Monday 4 and Wednesday 5 pm beginners', ['Beginners Wed 17:00', '? Mon']],
    ['beginners Monday 4 baje aur advanced Saturday 10 am', ['Advanced Sat 10:00', '? Beginners']],
    ['4 pm, Art Tue 5 pm', ['Art Tue 17:00', '? 16:00 (day)']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test('a day off after "and" is no class', () => { expect(read('Mon 4pm Art and Sunday off')).toEqual(['Art Mon 16:00']); expect(read('Mon and Wed 4pm Art and no class on Sunday')).toEqual(['Art Mon Wed 16:00']); expect(read('Monday 4 pm Art aur Sunday ko chhutti')).toEqual(['Art Mon 16:00']); });
  test('a class without a day is settled once a class of that name, or at that hour, is there', () => {
    const missed = notRead('beginners at 4 pm and advanced on Saturday at 10 am'); expect(stillMissing(missed, parseWeek('Sat 10am Advanced'))).toEqual(missed); expect(stillMissing(missed, parseWeek('Mon 5pm beginners'))).toEqual([]);
    const hour = notRead('4 pm, Art Tue 5 pm'); expect(stillMissing(hour, parseWeek('Tue 5pm Art'))).toEqual(hour); expect(stillMissing(hour, parseWeek('Mon 4pm Clay'))).toEqual([]);
  });
  test('a day or an hour that another class has already is still said', () => {
    const text = 'beginners Monday 4 pm and beginners Saturday and advanced Saturday 10 am', week = parseWeek(text), missed = notRead(text);
    expect(read(text)).toEqual(['Beginners Mon 16:00', 'Advanced Sat 10:00', '? Sat']); expect(stillMissing(missed, week)).toEqual(missed); expect(stillMissing(missed, [...week, ...parseWeek('Sat 4pm Beginners')])).toEqual([]);
  });
  test('hours of the day that do not fit their words are left out, not guessed', () => { expect(parseWeek('Monday shaam 11 baje Art')).toEqual([]); expect(parseWeek('Monday 4 baje Art')).toEqual([]); });
});
