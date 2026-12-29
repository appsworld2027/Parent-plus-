// QA-DEF-14402: a week said as people say it. Two classes joined by "and" stay two; what was not read is said; nothing is guessed.
import { describe, expect, test } from 'vitest';
import { classRows, notRead, parseWeek, stillMissing } from '../src/v6/week/week';

/** "Beginners Mon Wed 16:00" per class, and after a "?" what the coach is told was not read. */
const read = (t: string) => [...classRows(parseWeek(t)).map(r => `${r.name} ${r.days.join(' ')} ${r.start}${r.place ? ` @ ${r.place}` : ''}`), ...notRead(t).map(m => `? ${m.name || m.days.join(' ') || m.time}${m.time ? ' (day)' : ''}${m.unclear ? ` “${m.unclear}”` : ''}`)];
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
    ['Monday ko shaam 5 baje beginners aur 6 baje advanced', ['Beginners Mon 17:00', '? Advanced “6 baje”']],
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
    ['every alternate day 4 pm art', ['? Every alternate day art (day) “alternate”']],
    ['Never late kids Mon 4 pm', ['Never late kids Mon 16:00']],
    ['weekend batch Sat 10 am', ['Weekend batch Sat 10:00']],
    ['weekend batch 10 am', ['Weekend batch Sat Sun 10:00']],
    ['Daily drawing Mon 4 pm', ['Daily drawing Mon 16:00', '? Daily drawing “Mon”']],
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
    ['सोमवार 4 बजे बिगिनर्स और मंगलवार शाम 5 बजे डांस', ['डांस Tue 17:00', '? बिगिनर्स “4 बजे”']],
    ['हर दिन शाम 6 बजे डांस, रविवार को नहीं', [`डांस ${SIX} 18:00`]],
    ['सोमवार से शुक्रवार शाम 5 बजे चित्रकला और शिल्प', [`चित्रकला और शिल्प ${FIVE} 17:00`]],
    ['शनिवार सुबह 10 बजे क्लास 5', ['क्लास 5 Sat 10:00']],
    ['मैं सोमवार को शाम 4 बजे ड्रॉइंग सिखाती हूँ', ['ड्रॉइंग Mon 16:00']],
    ['इतवार को छुट्टी, सोमवार शाम 4 बजे डांस', ['डांस Mon 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('a day left out, in three more words (QA-DEF-14464)', () => {
  test.each([
    ['Dance every day without Sunday 6 pm', [`Dance ${SIX} 18:00`]], ['Dance every day leaving Sunday 6 pm', [`Dance ${SIX} 18:00`]], ['Dance every day at 6 pm, skip Sunday', [`Dance ${SIX} 18:00`]],
    ['Dance daily 6 pm, we skip Saturday and Sunday', [`Dance ${FIVE} 18:00`]], ['Dance every day leaving out Sunday at 6 pm', [`Dance ${SIX} 18:00`]], ['Dance Monday to Saturday not including Wednesday 6 pm', ['Dance Mon Tue Thu Fri Sat 18:00']],
    ['Dance every day at 6 pm, Sunday skip', [`Dance ${SIX} 18:00`]], ['Dance every day 6 pm omit Sunday', [`Dance ${SIX} 18:00`]],
    ['Yoga without music Mon 4 pm', ['Yoga without music Mon 16:00']], ['रविवार के अलावा रोज शाम 6 बजे डांस', [`डांस ${SIX} 18:00`]],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('half and quarter hours (QA-DEF-14468, 14469)', () => {
  test.each([
    ['Music Friday half past 5 pm', ['Music Fri 17:30']], ['Music Friday quarter past 5 pm', ['Music Fri 17:15']], ['Music on Friday at quarter to 6 pm', ['Music Fri 17:45']], ['Music on Friday at a quarter to six pm', ['Music Fri 17:45']],
    ['Music Friday quarter to 12 pm', ['Music Fri 11:45']], ['Music Friday quarter to 1 pm', ['Music Fri 12:45']], ['Music Friday half past five in the evening', ['Music Fri 17:30']], ['Music Friday half past 4 to half past 5 pm', ['Music Fri 16:30']],
    ['Music Friday 20 minutes past 5 pm', ['Music Fri 17:20']], ['Music Friday 10 minutes to 6 pm', ['Music Fri 17:50']], ['Class 5 10 am Monday', ['Class 5 Mon 10:00']], ['Dance at noon on Monday', ['Dance Mon 12:00']], ['Dance Monday 12 noon', ['Dance Mon 12:00']], ['Music Friday five thirty pm', ['Music Fri 17:30']], ['Music Friday 5 30 pm', ['Music Fri 17:30']], ['Music Friday shaam 5:30', ['Music Fri 17:30']],
    ['Friday shaam saadhe paanch baje music', ['Music Fri 17:30']], ['Friday shaam sava paanch baje music', ['Music Fri 17:15']], ['Friday shaam paune chhe baje music', ['Music Fri 17:45']], ['Friday dopahar dedh baje music', ['Music Fri 13:30']], ['Friday dopahar dhai baje music', ['Music Fri 14:30']],
    ['शुक्रवार शाम साढ़े पाँच बजे संगीत', ['संगीत Fri 17:30']], ['शुक्रवार शाम सवा पाँच बजे संगीत', ['संगीत Fri 17:15']], ['शुक्रवार शाम पौने छह बजे संगीत', ['संगीत Fri 17:45']], ['शुक्रवार शाम साढ़े 5 से 7 बजे संगीत', ['संगीत Fri 17:30']],
    ['Friday 4 pm till 5 pm music', ['Music Fri 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([['Mon 4 pm to half past 5 art', '16:00', '17:30'], ['Mon 4 pm to 5:30 art', '16:00', '17:30'], ['Mon 11 am to 1 art', '11:00', '13:00'], ['ten to six pm Monday art', '10:00', '18:00']])('%s', (text, start, end) => { expect(parseWeek(text)).toEqual([{ day: 'Mon', start, end, name: 'Art' }]); expect(notRead(text)).toEqual([]); });
  test('the end of the hour is right too', () => { expect(parseWeek('Music Friday half past 4 to quarter past 5 pm')[0]).toMatchObject({ start: '16:30', end: '17:15' }); expect(parseWeek('Friday 4 pm till 5:30 pm music')[0]).toMatchObject({ start: '16:00', end: '17:30' }); });
});
describe('a time or day word that is not known is asked about, never dropped', () => {
  test.each([
    ['Music Friday half 5', ['? Music “half 5”']], ['Friday saadhe paanch baje music', ['? Music “5:30 baje”']], ['शुक्रवार साढ़े पाँच बजे संगीत', ['? संगीत “5:30 बजे”']],
    ['Art alternate Mondays 4 pm', ['Art alternate Mon 16:00', '? Art alternate “alternate”']], ['Art every second Monday 4 pm', ['Art every second Mon 16:00', '? Art every second “every second”']], ['Art first Monday of the month 4 pm', ['Art first of the month Mon 16:00', '? Art first of the month “first”']],
    ['Art Monday and Wedensday 4 pm', ['Art and Wedensday Mon 16:00', '? Art and Wedensday “Wedensday”']], ['Dance at midnight on Monday', ['? Dance “midnight”']], ['Dance fortnightly Monday 4 pm', ['Dance fortnightly Mon 16:00', '? Dance fortnightly “fortnightly”']],
    // "Every day" with one day named, joined by a word that is not known: which of the two is meant is asked, and no class is made on the wrong one.
    ['Dance every day 6 pm bar Sunday', ['? Dance bar “Sunday”']], ['Dance Monday to Friday 6 pm unless Wednesday', ['? Dance unless “Wednesday”']], ['Dance daily at 6 pm Sunday excluded', ['? Dance excluded “Sunday”']],
    ['Mon 4 pm art till June', ['Art till June Mon 16:00', '? Art till June “till”']], ['Mon 4 pm Pune batch', ['Pune batch Mon 16:00']], ['Mon 4 pm week 1 basics', ['Week 1 basics Mon 16:00']], ['Half marathon Sat 6 am', ['Half marathon Sat 06:00']], ['Monkey dance Mon 4 pm', ['Monkey dance Mon 16:00']],
    ['Mon 4 pm Birthday club', ['Birthday club Mon 16:00']], ['Mon 4 pm Class 5', ['Class 5 Mon 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test('it is asked until that class is taken off or, where none was made, one of that name is there', () => {
    const one = notRead('Art alternate Mondays 4 pm'), week = parseWeek('Art alternate Mondays 4 pm'); expect(stillMissing(one, week)).toEqual(one); expect(stillMissing(one, [])).toEqual([]);
    const none = notRead('Music Friday half 5'); expect(stillMissing(none, [])).toEqual(none); expect(stillMissing(none, parseWeek('Fri 5:30 pm Music'))).toEqual([]);
  });
});
describe('a school class in Hindi letters stays as written (QA-DEF-14470)', () => {
  test.each([['कक्षा 5 सोमवार शाम 4 बजे', ['कक्षा 5 Mon 16:00']], ['कक्षा ५ सोमवार शाम ४ बजे', ['कक्षा ५ Mon 16:00']], ['सोमवार शाम 4 बजे डांस क्लास', ['डांस Mon 16:00']]])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('a name that begins with "Every" (P304)', () => {
  test.each([
    ['Every Child Can Draw Monday 4 pm', ['Every Child Can Draw Mon 16:00']], ['Mon 4 pm Every Child Can Draw and Tue 5 pm Clay', ['Every Child Can Draw Mon 16:00', 'Clay Tue 17:00']], ['Every Child Can Draw every Monday at 4 pm', ['Every Child Can Draw Mon 16:00']],
    ['every Monday 4 pm art', ['Art Mon 16:00']], ['every week Monday 4 pm art', ['Art Mon 16:00']], ['every Monday evening 4 pm art', ['Art Mon 16:00']], ['every day 4 pm Every Child Can Draw', [`Every Child Can Draw ${ALL} 16:00`]],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('one Sunday of the month, about an hour, how long, from then on (QA-DEF-14472)', () => {
  test.each([
    ['Art the first Sunday 10 am', ['Art the first Sun 10:00', '? Art the first “first”']], ['Art every 2nd Saturday 10 am', ['Art every 2nd Sat 10:00', '? Art every 2nd “2nd”']], ['Art last Friday at 5 pm', ['Art last Fri 17:00', '? Art last “last”']],
    ['Art Monday around 5 pm', ['Art around Mon 17:00', '? Art around “around”']], ['Art Monday at about 5 pm', ['Art at about Mon 17:00', '? Art at about “about”']], ['Art Monday 5 pm onwards', ['Art onwards Mon 17:00', '? Art onwards “onwards”']], ['Art Monday after 5 pm', ['Art after Mon 17:00', '? Art after “after”']],
    ['Art Monday 5 pm for 90 minutes', ['Art Mon 17:00']], ['Art 2 hours Monday 5 pm', ['Art 2 hours Mon 17:00', '? Art 2 hours “2 hours”']], ['Art Friday quarter to 12 noon', ['Art Fri 11:45']], ['Art Friday half past 12 noon', ['Art Fri 12:30']],
    ['After school art Mon 4 pm', ['After school art Mon 16:00']], ['First steps Mon 4 pm', ['First steps Mon 16:00']], ['Mon 4 pm All about me', ['All about me Mon 16:00']], ['Last batch Monday 7 pm', ['Last batch Mon 19:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([['Art Monday 5 pm for 90 minutes', '18:30'], ['Art Monday 5 pm for an hour', '18:00'], ['Art Monday 5:30 pm for 2 hours', '19:30'], ['Art Monday 5 pm for 1.5 hours', '18:30'], ['Art Monday 11 am for one and a half hours', '12:30'], ['Art Monday 5 pm for half an hour', '17:30']])('%s ends at %s', (text, end) => { expect(parseWeek(text)[0].end).toBe(end); expect(notRead(text)).toEqual([]); });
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
    ['beginners Monday 4 baje aur advanced Saturday 10 am', ['Advanced Sat 10:00', '? Beginners “4 baje”']],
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
describe('the last small sentences (QA-DEF-14473, P308)', () => {
  /** With the end of the class: "Yoga Mon 17:00-18:30". */
  const long = (t: string) => classRows(parseWeek(t)).map(r => `${r.name} ${r.days.join(' ')} ${r.start}-${r.end}`);
  const asked = (t: string) => notRead(t).map(m => m.unclear);
  test.each([
    ['Mahine ke pehle Ravivar shaam 5 baje kathak', 'Mahine ke pehle'], ['महीने के पहले रविवार शाम 5 बजे कथक', 'महीने के पहले'], ['Kathak har mahine ke doosre Shanivar ko shaam 5 baje', 'har mahine ke doosre'],
    ['Kathak aakhri Shanivar ko shaam 5 baje', 'aakhri'], ['कथक आखिरी शनिवार को शाम 5 बजे', 'आखिरी'], ['Kathak Monday shaam 5 baje mahine mein do baar', 'mahine'],
    ['Yoga Monday 5 pm from January', 'from January'], ['Yoga from January Monday 5 pm', 'from January'], ['Yoga Monday 5 pm starting 5 January', 'starting 5 January'], ['Yoga Monday 5 pm from 5th of March', 'from 5th of March'], ['Yoga Monday 5 pm January se', 'January se'], ['योग सोमवार शाम 5 बजे जनवरी से', 'जनवरी से'],
  ])('%s: asked about', (text, words) => { expect(asked(text)).toEqual([words]); expect(parseWeek(text)).toHaveLength(1); });
  test.each([
    ['Every weekday 7 am yoga', ['Yoga Mon Tue Wed Thu Fri 07:00-08:00']], ['Yoga on every weekday at 7 am', ['Yoga Mon Tue Wed Thu Fri 07:00-08:00']], ['Yoga every weekend at 7 am', ['Yoga Sat Sun 07:00-08:00']], ['Yoga every weekday 7 am except Friday', ['Yoga Mon Tue Wed Thu 07:00-08:00']],
    ['Weekday batch 4 pm Monday', ['Weekday batch Mon 16:00-17:00']], ['Weekday yoga 7 am', ['Weekday yoga Mon Tue Wed Thu Fri 07:00-08:00']],
    ['Yoga Monday 5 pm for an hour and a half', ['Yoga Mon 17:00-18:30']], ['Yoga Monday 5 pm for 2 hours and a half', ['Yoga Mon 17:00-19:30']], ['Yoga Monday 5 pm for one hour and a half and art Tuesday 6 pm', ['Yoga Mon 17:00-18:30', 'Art Tue 18:00-19:00']], ['Yoga Monday 5 pm for one and a half hours', ['Yoga Mon 17:00-18:30']],
    ['Yoga Monday shaam saade 5 baje', ['Yoga Mon 17:30-18:30']], ['Monday shaam ko saade paanch baje yoga', ['Yoga Mon 17:30-18:30']],
    ['Sunday School on Sunday 10 am', ['Sunday School Sun 10:00-11:00']], ['Sunday School on Sundays at 10 am', ['Sunday School Sun 10:00-11:00']], ['Sunday School at 10 am on Sunday', ['Sunday School Sun 10:00-11:00']], ['Sunday School 10 am', ['Sunday School Sun 10:00-11:00']], ['Sunday school on Sunday and Monday 10 am', ['Sunday school Mon Sun 10:00-11:00']],
    ['Sunday School every Sunday at 10 am and art Monday 4 pm', ['Sunday School Sun 10:00-11:00', 'Art Mon 16:00-17:00']], ['Sunday School 10 am and art Monday 4 pm', ['Sunday School Sun 10:00-11:00', 'Art Mon 16:00-17:00']], ['Friday Dance on Friday 5 pm', ['Friday Dance Fri 17:00-18:00']],
    ['Sunday art 10 am and Sunday music 11 am', ['Art Sun 10:00-11:00', 'Music Sun 11:00-12:00']], ['Monday art 4 pm, on Monday music 5 pm', ['Art Mon 16:00-17:00', 'Music Mon 17:00-18:00']],
    ['March Past Monday 5 pm', ['March Past Mon 17:00-18:00']], ['Pehla Kadam Monday 5 pm', ['Pehla Kadam Mon 17:00-18:00']], ['May Flowers Monday 5 pm', ['May Flowers Mon 17:00-18:00']],
  ])('%s: read', (text, want) => { expect(long(text)).toEqual(want); expect(notRead(text)).toEqual([]); });
  test.each([['Happy Hours Monday 5 pm', 'Happy Hours'], ['Power Hour Monday 5 pm', 'Power Hour'], ['Five Minutes Yoga Monday 5 pm', 'Five Minutes Yoga'], ['Story Hour on Friday at 4 pm', 'Story Hour']])('%s: the words are a name, nothing is asked', (text, name) => { expect(classRows(parseWeek(text)).map(r => r.name)).toEqual([name]); expect(notRead(text)).toEqual([]); });
  test.each([['Art 2 hours Monday 5 pm', '2 hours'], ['Art Monday 5 pm 90 minutes', '90 minutes'], ['Art for two hours Monday 5 pm', 'for two hours'], ['Art Monday 5 pm for half an hour more', 'for half an hour']])('%s: how long is still asked about', (text, words) => { const m = notRead(text); expect(m.length ? m[0].unclear : `end ${parseWeek(text)[0].end}`).toBe(text.includes('half an') ? 'end 17:30' : words); });
  test('"Sunday School" without an hour is asked about by its name', () => { expect(read('Sunday School on Sunday')).toEqual(['? Sunday School']); });
});
describe('days, a place and "same days" (QA-DEF-14985, 14986)', () => {
  test.each([
    ['Chess on Monday and Thursday 4 pm at City Club', ['Chess Mon Thu 16:00 @ City Club']],
    ['Chess on Monday, Wednesday and Thursday 4 pm at City Club', ['Chess Mon Wed Thu 16:00 @ City Club']],
    ['Chess on Monday and Thursday at City Club 4 pm', ['Chess Mon Thu 16:00 @ City Club']],
    ['Chess on Monday and Thursday 4 pm at Kothrud', ['Chess Mon Thu 16:00 @ Kothrud']],
    ['Clay on Monday and Chess on Thursday 4 pm at City Club', ['Chess Thu 16:00 @ City Club', '? Clay']],
    ['Beginners Monday and Wednesday 5 pm, Teens football same days 6 pm', ['Beginners Mon Wed 17:00', 'Teens football Mon Wed 18:00']],
    ['Beginners Monday and Wednesday 5 pm. Teens football on the same days at 6 pm', ['Beginners Mon Wed 17:00', 'Teens football Mon Wed 18:00']],
    ['Beginners Monday and Wednesday 5 pm and Teens football on the same days at 6 pm', ['Beginners Mon Wed 17:00', 'Teens football Mon Wed 18:00']],
    ['Beginners Monday to Friday 5 pm. Teens football same days 6 pm', ['Beginners Mon Tue Wed Thu Fri 17:00', 'Teens football Mon Tue Wed Thu Fri 18:00']],
    ['Junior batch somvaar aur budhvaar shaam 5 baje, Senior batch same days shaam 6 baje', ['Junior batch Mon Wed 17:00', 'Senior batch Mon Wed 18:00']],
    ['Teens football same days 6 pm', ['? Teens football (day)']],
    ['Senior batch same days ko 6 pm', ['? Senior batch (day)']],
    ['Beginners Monday and Wednesday 5 pm, Teens football same days', ['Beginners Mon Wed 17:00', '? Teens football']],
    ['Chess Monday 5 pm. Clay daily 6 pm. Dance same days 7 pm', ['Chess Mon 17:00', 'Clay Mon Tue Wed Thu Fri Sat Sun 18:00', '? Dance (day)']], // which days is not looked up further back
    ['Same Days Club Mon 4 pm', ['Same Days Club Mon 16:00']],
    ['Craft on Monday, no sorry, Tuesday at 4 pm', ['Craft Tue 16:00']],
    ['Craft on Monday, sorry, Tuesday at 4 pm', ['Craft Tue 16:00']],
    ['Craft Monday, no, I mean Tuesday 4 pm', ['Craft Tue 16:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test('a correction after "not Wednesday" takes no other day out', () => { expect(read('Karate is Monday and Wednesday 5 pm, sorry, not Wednesday, I mean Monday and Thursday').join()).toContain('Mon'); });
  test('"same days" said many times is the same days, and takes no time worth naming', () => {
    expect(read('Art Monday 4 pm. Clay same days 5 pm. Dance same days 6 pm')).toEqual(['Art Mon 16:00', 'Clay Mon 17:00', 'Dance Mon 18:00']);
    const from = performance.now(); parseWeek(`Art Monday 4 pm${', same days'.repeat(25)}`); expect(performance.now() - from).toBeLessThan(1000);
  });
});
describe('a place is no class, and a corrected hour is no class (QA-DEF-14985, 14993, 14998)', () => {
  test.each([
    ['Handwriting Monday, Tuesday, Thursday 3 pm to 5 pm at the community hall', ['Handwriting Mon Tue Thu 15:00 @ Community hall']],
    ['Chess Monday, Thursday 4 pm at City Club', ['Chess Mon Thu 16:00 @ City Club']],
    ['Chess on Monday and Thursday 4 pm in the community hall', ['Chess Mon Thu 16:00 @ Community hall']],
    ['Chess Monday 4 pm in the community hall', ['Chess Mon 16:00 @ Community hall']],
    ['Chess Monday 4 pm and Thursday 5 pm at City Club', ['Chess Mon 16:00', 'Chess Thu 17:00 @ City Club']],
    ['Chess Monday 4 pm and Thursday 5 pm in the community hall', ['Chess Mon 16:00', 'Chess Thu 17:00 @ Community hall']],
    ['Chess Monday 4 pm and Thursday 5 pm at Meera’s home', ['Chess Mon 16:00', 'Chess Thu 17:00 @ Home']], // never a child's name
    ['Chess Monday 4 pm at Home and Tuesday at City Club 5 pm', ['Chess Mon 16:00 @ Home', 'Chess Tue 17:00 @ City Club']],
    ['Chess Monday 4 pm and 6 pm at City Club', ['Chess Mon 16:00', 'Chess Mon 18:00 @ City Club']],
    ['Chess Monday 4 pm, Thursday 5 pm at City Club', ['Chess Mon 16:00', 'Chess Thu 17:00 @ City Club']], // W4 of P316: as with "and"
    ['Art Monday 4 pm in the evening', ['Art Mon 16:00']], ['Art Monday and Thursday 4 pm in the evening', ['Art Mon Thu 16:00']],
    ['Art Monday 4 pm sorry 5 pm', ['Art Mon 17:00']], ['Art Monday 4 pm, no, sorry, 5 pm', ['Art Mon 17:00']], ['Art Monday at 4 pm, I mean at 5 pm', ['Art Mon 17:00']], ['Art Monday 4 to 5 pm sorry 5 to 6 pm', ['Art Mon 17:00']], ['Art Monday 4 pm sorry Tuesday 5 pm', ['Art Tue 17:00']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([
    ['Art in the Park Monday 4 pm', ['Art in the Park Mon 16:00']], ['Monday 4 pm Art in the Park', ['Art in the Park Mon 16:00']], ['Monday 4 pm at Kothrud Beginners', ['Kothrud Beginners Mon 16:00']],
    ['Chess Monday 4 pm and Clay Thursday 5 pm at City Club', ['Chess Mon 16:00', 'Clay Thu 17:00 @ City Club']], ['Sorry Batch Monday 4 pm', ['Sorry Batch Mon 16:00']],
    ['Art Monday and Wednesday 4 pm and Clay Tuesday 5 pm', ['Art Mon Wed 16:00', 'Clay Tue 17:00']],
  ])('%s: as before', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('W4 of P316: a comma between two days of one class, and whose home it is', () => {
  test.each([
    ['Beginners Monday 4 pm, Thursday 5 pm at City Club', ['Beginners Mon 16:00', 'Beginners Thu 17:00 @ City Club']],
    ['Beginners Monday 4 pm, Thursday 5 pm', ['Beginners Mon 16:00', 'Beginners Thu 17:00']],
    ['Beginners at 4 pm on Monday, 5 pm on Thursday', ['Beginners Mon 16:00', 'Beginners Thu 17:00']],
    ['Beginners Monday 4 pm, Thursday 5 pm, Saturday 6 pm', ['Beginners Mon 16:00', 'Beginners Thu 17:00', 'Beginners Sat 18:00']],
    ['Beginners Monday 4 pm, Thursday 5 pm, Advanced Friday 6 pm', ['Beginners Mon 16:00', 'Beginners Thu 17:00', 'Advanced Fri 18:00']],
    ['Beginners Monday 4 pm, Advanced Thursday 5 pm, Friday 6 pm at City Club', ['Beginners Mon 16:00', 'Advanced Thu 17:00', 'Advanced Fri 18:00 @ City Club']],
    ['Beginners Monday 4 pm at Riya home', ['Beginners Mon 16:00 @ Home']], ['Beginners at Riya home on Monday at 4 pm', ['Beginners Mon 16:00 @ Home']],
    ['Beginners Monday 4 pm at Riya Sharma home', ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at Riya Sharma’s home', ['Beginners Mon 16:00 @ Home']],
    ['Monday 4 pm at Riya home', ['My class Mon 16:00 @ Home']], ['Monday 4 pm at Riya’s home', ['My class Mon 16:00 @ Home']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([
    ['Beginners Monday 4 pm, Thursday 5 pm Advanced', ['Beginners Mon 16:00', 'Advanced Thu 17:00']],
    ['Mon 4 pm Beginners, Wed 5 pm, Fri 6 pm Advanced', ['Beginners Mon 16:00', 'My class Wed 17:00', 'Advanced Fri 18:00']], // names said last: whose the middle one is, nobody said
    ['Clay Sun 4 pm, 5 pm Collage', ['Clay Sun 16:00', 'Collage Sun 17:00']], ['Beginners Monday 4 pm. Thursday 5 pm', ['Beginners Mon 16:00', 'My class Thu 17:00']],
    ['Beginners Monday 4 pm at my home', ['Beginners Mon 16:00 @ My home']], ['Beginners Monday 4 pm at old age home', ['Beginners Mon 16:00 @ Old age home']], ['Beginners Monday 4 pm at Market place', ['Beginners Mon 16:00 @ Market place']], ['Beginners Monday 4 pm at City Club house', ['Beginners Mon 16:00 @ City Club house']],
  ])('%s: as before', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('whose home it is, also with words before and after it (QA-DEF-15017)', () => {
  test.each([
    // P331, H1 to H3: the rest of the sentence never becomes a class unless it says a class; a name with its apostrophe at the end; other words for a home.
    ['Monday 4 pm at Flat 3, Riya home', ['My class Mon 16:00 @ Home']], ['Monday 4 pm at Happy Home School', ['My class Mon 16:00 @ Home']], ['Monday 4 pm at Riya’s home, Kothrud', ['My class Mon 16:00 @ Home']], ['Monday 4 pm at Riya home Mira', ['My class Mon 16:00 @ Home']],
    ['Monday 4 pm at Flat 3, Riya home Beginners', ['Beginners Mon 16:00 @ Home']], ['Monday 4 pm at Riya’s home drawing beginners', ['Drawing beginners Mon 16:00 @ Home']],
    ['Beginners Monday 4 pm at Riya’s grandparents’ house in Baner', ['Beginners Mon 16:00 @ Home']], ["Beginners Monday 4 pm at my students' home", ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at Riya’s apartment', ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at Riya’s residence in Baner', ['Beginners Mon 16:00 @ Home']],
    ['Beginners Monday 4 pm at Riya’s home in Kothrud', ['Beginners Mon 16:00 @ Home']], ["Beginners Monday 4 pm at Riya's home in Kothrud", ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at my student Riya home', ['Beginners Mon 16:00 @ Home']],
    ['Beginners Monday 4 pm at my student Riya’s home near the park', ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at Riya home in Kothrud', ['Beginners Mon 16:00 @ Home']], ['Beginners at my student Riya Sharma home in Baner on Monday at 4 pm', ['Beginners Mon 16:00 @ Home']],
    ['Beginners Monday 4 pm at the home of Riya', ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at Riya’s flat in Kothrud', ['Beginners Mon 16:00 @ Home']], ['Beginners Monday 4 pm at our new student Riya home', ['Beginners Mon 16:00 @ Home']],
    ['Monday 4 pm at Riya’s home in Kothrud', ['My class Mon 16:00 @ Home']], ['Monday 4 pm at my student Riya home', ['My class Mon 16:00 @ Home']], ['Monday 4 pm at Riya’s home Beginners', ['Beginners Mon 16:00 @ Home']],
    ...['Théa home', 'Théa’s home in Baner', 'my student Zoë home', 'the home of Réa', 'André home', 'Noé A home'].map(p => [`Beginners Monday 4 pm at ${p}`, ['Beginners Mon 16:00 @ Home']]), // QA-DEF-15018
    [`Beginners Monday 4 pm at ${'Théa'.normalize('NFD')} home`, ['Beginners Mon 16:00 @ Home']], // the accent as a sign of its own
    ['Beginners Monday 4 pm, Thursday 5 pm at Riya’s home in Kothrud', ['Beginners Mon 16:00', 'Beginners Thu 17:00 @ Home']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([
    ['Beginners Monday 4 pm at my home in Kothrud', ['Beginners Mon 16:00 @ My home in Kothrud']], ['Beginners Monday 4 pm at home in Kothrud', ['Beginners Mon 16:00 @ Home in Kothrud']], ['Beginners Monday 4 pm at our new home', ['Beginners Mon 16:00 @ Our new home']],
    ['Beginners Monday 4 pm at Asha old age home in Baner', ['Beginners Mon 16:00 @ Asha old age home in Baner']], ['Beginners Monday 4 pm at Market place in Baner', ['Beginners Mon 16:00 @ Market place in Baner']], ['Beginners Monday 4 pm at House of Dance', ['Beginners Mon 16:00 @ House of Dance']], ['Beginners Monday 4 pm at Homestead Hall', ['Beginners Mon 16:00 @ Homestead Hall']],
  ])('%s: as before', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('whose home it is, with "of" and for two children (W5 of P333)', () => {
  test.each([
    ...['the house of Riya', 'house of Riya', 'the house of Riya in Kothrud', 'the house of my student Riya', 'the place of Riya', 'the villa of Riya', 'the houses of Riya and Om', 'the house of Riya and Om', 'the home of Riya and Om', 'the home of Riya, Om and Dev', 'the home of Riya Shah and Om Rao in Baner',
      'Riya and Om’s home', "Riya and Om's home", 'Riya and Om’s home in Baner', 'Riya and Om home', 'Riya & Om’s home', 'Riya, Om and Dev’s home', 'Riya’s and Om’s home', 'Riya or Om’s home', 'Riya with Om’s home', 'Riya Shah and Om Rao’s house', 'Sunita and Monika’s home', 'Théa and Zoë’s home', 'my student Riya and her brother Om’s home']
      .flatMap(p => [[`Beginners Monday 4 pm at ${p}`, ['Beginners Mon 16:00 @ Home']], [`Beginners at ${p} on Monday at 4 pm`, ['Beginners Mon 16:00 @ Home']], [`Monday 4 pm at ${p}`, ['My class Mon 16:00 @ Home']],
        [`Beginners Monday 4 pm at ${p} and Advanced Saturday 10 am at Kothrud`, ['Beginners Mon 16:00 @ Home', 'Advanced Sat 10:00 @ Kothrud']]]),
    ['Beginners at Riya and Om’s home Monday and Thursday 5 pm', ['Beginners Mon Thu 17:00 @ Home']], ['Beginners Monday 4 pm at Riya and Om’s home. Advanced Friday 6 pm at City Club', ['Beginners Mon 16:00 @ Home', 'Advanced Fri 18:00 @ City Club']],
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([
    ['Beginners Monday 4 pm at House of Dance', ['Beginners Mon 16:00 @ House of Dance']], ['Beginners Monday 4 pm at the House of Music in Baner', ['Beginners Mon 16:00 @ House of Music in Baner']],
    ['Beginners Monday 4 pm at the home of Riya and Sketching Tuesday 5 pm', ['Beginners Mon 16:00 @ Home', 'Sketching Tue 17:00']], ['Beginners Monday 4 pm at the home of Riya and Happy Hands on Tuesday 5 pm', ['Beginners Mon 16:00 @ Home', 'Happy Hands Tue 17:00']],
    ['Beginners Monday 4 pm at Kothrud and Advanced Tuesday 5 pm at Riya’s home', ['Beginners Mon 16:00 @ Kothrud', 'Advanced Tue 17:00 @ Home']], ['Beginners Monday 4 pm at Kothrud, Advanced Tuesday 5 pm at Baner', ['Beginners Mon 16:00 @ Kothrud', 'Advanced Tue 17:00 @ Baner']],
    ['Beginners Monday 4 pm at Community hall and my home', ['Beginners and my home Mon 16:00 @ Community hall']],
  ])('%s: as before', (text, want) => { expect(read(text as string)).toEqual(want); });
});
describe('a place with "and" in its name is one place (QA-DEF-15023)', () => {
  test.each([
    ...['Rose and Lily Hall', 'Lotus and Tulip Hall', 'Little Stars and Big Dreams Hall', 'Rose and Lily School', 'Rose and Lily Hall in Baner'].flatMap(p => [[`Beginners Monday 4 pm at ${p}`, [`Beginners Mon 16:00 @ ${p}`]], [`Beginners at ${p} on Monday at 4 pm`, [`Beginners Mon 16:00 @ ${p}`]], [`Beginners Monday 4 pm at the ${p}. Advanced Friday 6 pm at Kothrud`, [`Beginners Mon 16:00 @ ${p}`, 'Advanced Fri 18:00 @ Kothrud']]]),
  ])('%s', (text, want) => { expect(read(text as string)).toEqual(want); });
  test.each([
    ['Beginners Monday 4 pm at Kothrud and Happy Hands Studio Tuesday 5 pm', ['Beginners Mon 16:00 @ Kothrud', 'Happy Hands Studio Tue 17:00']], ['Beginners Monday 4 pm at Kothrud and Advanced Tuesday 5 pm at Lily Hall', ['Beginners Mon 16:00 @ Kothrud', 'Advanced Tue 17:00 @ Lily Hall']],
    ['Beginners Monday 4 pm at Riya and Om’s home', ['Beginners Mon 16:00 @ Home']],
  ])('%s: as before', (text, want) => { expect(read(text as string)).toEqual(want); });
});
