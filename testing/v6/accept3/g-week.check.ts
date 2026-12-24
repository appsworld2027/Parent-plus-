// P303, retest of QA-DEF-14464 and 14465 and the week in Hindi letters: my own sentences with what each must become. WEEK_SRC is the build, WEEK_OUT the list. Right, or said not to be read; never wrong without a word.
import { appendFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { test } from 'vitest';
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' '), but = (...d: string[]) => A.filter(x => !d.includes(x)).join(' '), WD = 'Mon Tue Wed Thu Fri';
const T: [string, string, string[]][] = [
  ['14464', 'Dance every day at 6 pm except Sunday', [`Dance|${but('Sun')}|18:00`]], ['14464', 'Yoga Monday to Friday 7 am but not Wednesday', [`Yoga|Mon Tue Thu Fri|07:00`]],
  ['14464', 'Except Sunday I teach dance every day at 6 pm', [`Dance|${but('Sun')}|18:00`]], ['14464', 'Karate every day except Tuesday and Thursday at 5 pm', [`Karate|${but('Tue', 'Thu')}|17:00`]],
  ['14464', 'Drawing daily at 4:30 pm excluding Sunday', [`Drawing|${but('Sun')}|16:30`]], ['14464', 'Chess Monday to Saturday 5 pm except Wednesday', [`Chess|${but('Wed', 'Sun')}|17:00`]],
  ['14464', 'Dance every day at 6 pm except Sunday and yoga on Sunday at 8 am', [`Dance|${but('Sun')}|18:00`, 'Yoga|Sun|08:00']], ['14464', 'Football weekdays 7 am. No football on Friday', ['Football|Mon Tue Wed Thu|07:00']],
  ['14464', 'Singing all days 6 pm, Monday holiday', [`Singing|${but('Mon')}|18:00`]], ['14464', 'Dance every day at 6 pm. We are closed on Sundays', [`Dance|${but('Sun')}|18:00`]],
  ['14464', 'Yoga Monday to Friday 7 am and dance Saturday 5 pm, no class on Sunday', [`Dance|Sat|17:00`, `Yoga|${WD}|07:00`]], ['14464', 'Skating every day without Sunday 6 am', [`Skating|${but('Sun')}|06:00`]],
  ['14464', 'Dance every day at 6 pm except on weekends', [`Dance|${WD}|18:00`]], ['14464', 'Roz shaam 6 baje dance, Ravivar chhutti', [`Dance|${but('Sun')}|18:00`]], ['14464', 'Ravivar ko chhodkar roz subah 7 baje yoga', [`Yoga|${but('Sun')}|07:00`]],
  ['14464', 'Yoga every day at 7 am', [`Yoga|${A.join(' ')}|07:00`]], ['14464', 'Art on weekends at 10 am', ['Art|Sat Sun|10:00']], ['14464', 'Chess Tuesday 5 pm', ['Chess|Tue|17:00']],
  ['14465', 'Class 5 Monday 4 pm', ['Class 5|Mon|16:00']], ['14465', 'Class 5 A Monday 4 pm', ['Class 5 A|Mon|16:00']], ['14465', 'Class 10 maths on Tuesday at 6 pm', ['Class 10 maths|Tue|18:00']],
  ['14465', 'Monday 4 pm Class 5, Tuesday 4 pm Class 6', ['Class 5|Mon|16:00', 'Class 6|Tue|16:00']], ['14465', 'Class 5 Monday 4 pm and Class 6 Monday 5 pm', ['Class 5|Mon|16:00', 'Class 6|Mon|17:00']],
  ['14465', 'I have a class on Monday at 5 pm', ['My class|Mon|17:00']], ['14465', 'Class 5 pm Monday', ['My class|Mon|17:00']], ['14465', 'Dance class Monday 5 pm', ['Dance|Mon|17:00']], ['14465', 'Class B Friday 3 pm', ['Class B|Fri|15:00']],
  ['hindi', 'सोमवार और बुधवार शाम 5 बजे योग', ['योग|Mon Wed|17:00']], ['hindi', 'मंगलवार सुबह 7 बजे योग और शनिवार शाम 4 बजे चित्रकला', ['चित्रकला|Sat|16:00', 'योग|Tue|07:00']],
  ['hindi', 'सोमवार से शुक्रवार सुबह 7 बजे योग', [`योग|${WD}|07:00`]], ['hindi', 'रोज़ शाम 6 बजे कथक, रविवार को छोड़कर', [`कथक|${but('Sun')}|18:00`]], ['hindi', 'रविवार को छोड़कर हर दिन शाम छह बजे कथक', [`कथक|${but('Sun')}|18:00`]],
  ['hindi', 'गुरुवार शाम ५ बजे शतरंज', ['शतरंज|Thu|17:00']], ['hindi', 'मैं सोमवार को शाम पाँच बजे डांस सिखाती हूँ', ['डांस|Mon|17:00']], ['hindi', 'मेरी डांस क्लास मंगलवार और गुरुवार को शाम 6 बजे है', ['डांस|Tue Thu|18:00']],
  ['hindi', 'शुक्रवार शाम साढ़े पाँच बजे संगीत', ['संगीत|Fri|17:30']], ['hindi', 'शुक्रवार शाम सवा पाँच बजे संगीत', ['संगीत|Fri|17:15']], ['hindi', 'शुक्रवार शाम पौने छह बजे संगीत', ['संगीत|Fri|17:45']], ['hindi', 'शनिवार शाम 5:30 बजे संगीत', ['संगीत|Sat|17:30']],
  ['hindi', 'सोमवार शाम 4 से 5 बजे चित्रकला', ['चित्रकला|Mon|16:00']], ['hindi', 'कक्षा 5 सोमवार शाम 4 बजे', ['कक्षा 5|Mon|16:00']], ['hindi', 'Monday शाम 5 बजे Yoga और Friday सुबह 8 बजे Dance', ['Dance|Fri|08:00', 'Yoga|Mon|17:00']],
  ['hindi', 'मंडे टू फ्राइडे 5 पीएम डांस', [`डांस|${WD}|17:00`]], ['hindi', 'सोमवार शाम 5 बजे योग। बुधवार शाम 6 बजे कथक।', ['कथक|Wed|18:00', 'योग|Mon|17:00']], ['hindi', 'दोपहर 12 बजे रविवार को चित्रकला', ['चित्रकला|Sun|12:00']],
  ['hindi', 'सोमवार से शनिवार शाम 6 बजे डांस लेकिन बुधवार को नहीं', [`डांस|${but('Wed', 'Sun')}|18:00`]], ['hindi', 'मंगलवार 5 बजे योग', []], ['hindi', 'मंगलवार रात 8 बजे योग', ['योग|Tue|20:00']],
];
test('week', async () => { const W = await import(/* @vite-ignore */ resolve(process.env.WEEK_SRC ?? '.', 'src/v6/week/week.ts'));
  for (const [k, s, want] of T) { const got = W.classRows(W.parseWeek(s)).map((c: any) => `${c.name}|${c.days.join(' ')}|${c.start}`).sort(), missed = W.notRead(s), ok = got.join().toLowerCase() === [...want].sort().join().toLowerCase();
    appendFileSync(process.env.WEEK_OUT!, `${ok && (want.length || missed.length) ? 'RIGHT ' : missed.length ? 'SAID  ' : 'WRONG '} ${k} ${s}\n         got ${JSON.stringify(got)}${ok ? '' : ` want ${JSON.stringify(want)}`}${missed.length ? ` said ${JSON.stringify(missed)}` : ''}\n`); } });
