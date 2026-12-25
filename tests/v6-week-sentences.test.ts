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
    ['Except Sunday beginners daily at 4 pm', ['Beginners Mon Tue Wed Thu Fri Sat 16:00']],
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
const SIX = 'Mon Tue Wed Thu Fri Sat', FIVE = 'Mon Tue Wed Thu Fri', ALL = `${SIX} Sun`;
describe('every day, and the days left out: never the opposite days (QA-DEF-14464)', () => {
  test.each([
    ['Dance every day at 6 pm except Sunday', [`Dance ${SIX} 18:00`]],
    ['Dance every day at 6 pm', [`Dance ${ALL} 18:00`]],
    ['Yoga daily 7 am', [`Yoga ${ALL} 07:00`]],
    ['yoga daily 7 am except Saturday and Sunday', [`Yoga ${FIVE} 07:00`]],
    ['yoga daily 7 am except weekends', [`Yoga ${FIVE} 07:00`]],
    ['every day but Sunday 6 pm dance', [`Dance ${SIX} 18:00`]],
    ['Yoga Monday to Friday 7 am but not Wednesday', ['Yoga Mon Tue Thu Fri 07:00']],
    ['Yoga Monday to Friday but not on Wednesday at 7 am', ['Yoga Mon Tue Thu Fri 07:00']],
    ['Yoga weekdays 7 am', [`Yoga ${FIVE} 07:00`]],
    ['Yoga on weekdays at 7 am and art on weekends at 10 am', [`Yoga ${FIVE} 07:00`, 'Art Sat Sun 10:00']],
    ['Yoga on weekdays and Saturday at 7 am', [`Yoga ${SIX} 07:00`]],
    ['Dance every day at 6 pm, Sunday off', [`Dance ${SIX} 18:00`]],
    ['Dance every day at 6 pm. No class on Sunday', [`Dance ${SIX} 18:00`]],
    ['Dance every day at 6 pm and art every day at 7 pm. Sunday closed', [`Dance ${SIX} 18:00`, `Art ${SIX} 19:00`]],
    ['Monday to Saturday, Wednesday off, 4 pm art', ['Art Mon Tue Thu Fri Sat 16:00']],
    ['Dance every day at 6 pm but Sunday at 10 am', [`Dance ${SIX} 18:00`, 'Dance Sun 10:00']],
    ['Dance except Monday to Wednesday daily 6 pm', ['Dance Thu Fri Sat Sun 18:00']],
    ['Dance roz shaam 6 baje, Sunday ko chhodkar', [`Dance ${SIX} 18:00`]],
    ['Dance har din shaam 6 baje, Sunday ko chhutti', [`Dance ${SIX} 18:00`]],
    ['Mon 4pm Art. Monday off', ['Art Mon 16:00']], // a day said by its name stays: only "every day" and "Monday to Friday" give way
    ['No class on Wednesday at 4 pm, Tue 5 pm Art', ['Art Tue 17:00']],
    ['every day at 4 pm but on Saturday and Sunday at 10 am, art', [`Art ${FIVE} 16:00`, 'Art Sat Sun 10:00']],
    ['Everyday 4 pm beginners and 5 pm advanced except Sunday', [`Beginners ${SIX} 16:00`, `Advanced ${SIX} 17:00`]],
    ['Mon-Fri 4pm art, not Wed', ['Art Mon Tue Thu Fri 16:00']],
    ["I don't teach on Sunday. Every day 5 pm art", [`Art ${SIX} 17:00`]],
    ['Weekends off, daily 5 pm art', [`Art ${FIVE} 17:00`]],
    ['Monday through Friday 4 pm art', [`Art ${FIVE} 16:00`]],
    ['every Monday except public holidays 4 pm art', ['Art Mon 16:00']],
    ['twice a week Monday and Thursday 4 pm art', ['Art Mon Thu 16:00']],
    ['every alternate day 4 pm art', ['? Alternate day art (day)']],
    ['Never late kids Mon 4 pm', ['Never late kids Mon 16:00']],
    ['weekend batch Sat 10 am', ['Weekend batch Sat 10:00']],
    ['weekend batch 10 am', ['Weekend batch Sat Sun 10:00']],
    ['Daily drawing Mon 4 pm', ['Daily drawing Mon 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('a name that is a school class (QA-DEF-14465)', () => {
  test.each([
    ['Class 5 on Monday at 4 pm and Class 6 on Tuesday at 5 pm', ['Class 5 Mon 16:00', 'Class 6 Tue 17:00']],
    ['Mon 4 pm Class 5', ['Class 5 Mon 16:00']],
    ['class 10 maths Monday 4 pm', ['Class 10 maths Mon 16:00']],
    ['Class A Monday 4 pm', ['Class A Mon 16:00']],
    ['5th class Mon 4 pm', ['5th class Mon 16:00']],
    ['beginners class Monday 4 pm', ['Beginners Mon 16:00']],
    ['class on Monday at 4 pm', ['My class Mon 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('"with ..." after a comma is a remark too (P267)', () => {
  test.each([
    ['Beginners on Monday at 4 pm, with Meera on Tuesday at 5 pm', ['Beginners Mon 16:00', 'Beginners Tue 17:00']],
    ['Yoga Mon 4 pm with mats, Tue 5 pm with mats', ['Yoga Mon 16:00', 'Yoga Tue 17:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('Hindi letters', () => {
  test.each([
    ['सोमवार और बुधवार को शाम 4 बजे बिगिनर्स और शनिवार को सुबह 10 बजे एडवांस्ड', ['बिगिनर्स Mon Wed 16:00', 'एडवांस्ड Sat 10:00']],
    ['चित्रकला मंगलवार शाम ५ बजे', ['चित्रकला Tue 17:00']],
    ['रविवार सुबह नौ बजे योगा।गुरुवार शाम छह बजे नृत्य', ['योगा Sun 09:00', 'नृत्य Thu 18:00']],
    ['मंडे टू फ्राइडे शाम 4 से 5 बजे डांस', ['डांस Mon Tue Wed Thu Fri 16:00']],
    ['रोज़ शाम 6 बजे डांस, रविवार को छोड़कर', [`डांस ${SIX} 18:00`]],
    ['सोमवार 4 बजे बिगिनर्स और मंगलवार शाम 5 बजे डांस', ['डांस Tue 17:00', '? बिगिनर्स']],
    ['हर दिन शाम 6 बजे डांस, रविवार को नहीं', [`डांस ${SIX} 18:00`]],
    ['सोमवार से शुक्रवार शाम 5 बजे चित्रकला और शिल्प', [`चित्रकला और शिल्प ${FIVE} 17:00`]],
    ['शनिवार सुबह 10 बजे क्लास 5', ['Class 5 Sat 10:00']],
    ['मैं सोमवार को शाम 4 बजे ड्रॉइंग सिखाती हूँ', ['ड्रॉइंग Mon 16:00']],
    ['इतवार को छुट्टी, सोमवार शाम 4 बजे डांस', ['डांस Mon 16:00']],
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
